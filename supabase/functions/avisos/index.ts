// Envía los recordatorios. La llaman la base de datos (con un secreto) y la app, para la prueba.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { mensaje } from './mensaje.js';

const CORS = {
  'Access-Control-Allow-Origin': 'https://adaysanz-dev.github.io',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const responder = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

function claveServidor() {
  const vieja = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (vieja) return vieja;
  const nuevas = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
  return nuevas.default ?? Object.values(nuevas)[0];
}
const db = createClient(Deno.env.get('SUPABASE_URL')!, claveServidor(), { auth: { persistSession: false } });

async function config() {
  let { data, error } = await db.rpc('avisos_config');
  if (error) throw error;
  if (!data.publica) {
    // La primera vez se crean las claves de envío y se guardan en la base de datos.
    const k = webpush.generateVAPIDKeys();
    await db.rpc('avisos_guardar_claves', { publica: k.publicKey, privada: k.privateKey });
    ({ data } = await db.rpc('avisos_config'));
  }
  return data as { secreto: string; publica: string; privada: string };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return responder({ error: 'Solo POST' }, 405);
  try {
    const c = await config();
    const cuerpo = await req.json().catch(() => ({}));
    if (cuerpo.clave) return responder({ publica: c.publica });

    let consulta = db.from('avisos').select('*');
    const prueba = Boolean(cuerpo.prueba);
    if (prueba) {
      const token = (req.headers.get('authorization') ?? '').replace('Bearer ', '');
      const { data } = await db.auth.getUser(token);
      if (!data?.user) return responder({ error: 'Hay que iniciar sesión' }, 401);
      consulta = consulta.eq('user_id', data.user.id).eq('endpoint', String(cuerpo.endpoint));
    } else {
      if (req.headers.get('x-secreto') !== c.secreto) return responder({ error: 'No autorizado' }, 401);
      consulta = consulta.in('endpoint', cuerpo.endpoints ?? []);
    }
    const { data: avisos, error } = await consulta;
    if (error) throw error;

    const resultado = await Promise.all((avisos ?? []).map(async (a) => {
      const { data: fila } = await db.from('app_data').select('data').eq('user_id', a.user_id).eq('app', a.app).maybeSingle();
      let m = fila && mensaje(a.app, fila.data, a.tz, new Date());
      if (!m && prueba) m = { titulo: 'Los avisos funcionan', texto: 'Ahora mismo no tienes nada pendiente.' };
      if (!m) return 'nada';
      try {
        const r = await webpush.sendNotification(
          { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, JSON.stringify(m),
          { TTL: 3600, vapidDetails: { subject: 'https://adaysanz-dev.github.io/', publicKey: c.publica, privateKey: c.privada } });
        return r.statusCode;
      } catch (e) {
        const estado = (e as { statusCode?: number }).statusCode ?? 0;
        // 404 y 410: ese móvil ya no acepta avisos.
        if (estado === 404 || estado === 410) await db.from('avisos').delete().eq('endpoint', a.endpoint);
        console.error('Envío fallido', estado, String(e).slice(0, 200));
        return estado || 'error';
      }
    }));
    return responder({ resultado });
  } catch (e) {
    console.error(e);
    return responder({ error: 'Error del servidor' }, 500);
  }
});
