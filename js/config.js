// Conexión con Supabase. Estos dos valores son públicos por diseño: los datos los protege
// Row Level Security (ver supabase/schema.sql). NUNCA pongas aquí la clave "secret" o "service_role".
// Si se dejan vacíos, la app funciona solo en el móvil y no muestra la sección de la nube.
export const SUPABASE_URL = 'https://vgatcfsqavmhyrkdwloc.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_lj2Vs5NO3oJVTqmr4E5lNw_EqsVXJik';
// Clave pública con la que el móvil acepta los avisos de este servidor.
export const CLAVE_AVISOS = 'BCBvlOaVYsrE_75--8G4GxfQXsxA4CSGfHN1D8FEJbgK3sZKconRKMELSf62wGB7__VoL31lWJ51L2OJ_B-HhI4';
