# Gimnasio

Registro de entrenamientos: series, pesos, descansos y evolución. Funciona en el móvil como una app: se abre desde la pantalla de inicio y también sin internet.

<p><img src="docs/captura-hoy.png" width="260" alt="Pantalla Hoy"> <img src="docs/captura-historial.png" width="260" alt="Pantalla Historial"></p>

Las capturas usan datos inventados.

## Instalarla en el iPhone

1. Abre https://adaysanz-dev.github.io/registro-gimnasio/ en Safari.
2. Pulsa Compartir y después «Añadir a pantalla de inicio».

Los datos se guardan en el propio móvil. **Si borras el icono puedes perderlos**: exporta antes una copia desde Ajustes.

## Qué hay en cada carpeta

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | La página, casi vacía: carga lo demás |
| `js/app.js` | Las pantallas y lo que hace cada botón |
| `js/datos.js` | Los datos y los cálculos |
| `js/plantillas.js`, `js/sugerencias.js` | Rutinas de partida y ejercicios habituales |
| `js/ajustes.js`, `js/almacen.js`, `js/nube.js`, `js/avisos.js` | Ajustes, guardado en el móvil, copia en la nube y recordatorios |
| `js/ui.js`, `js/fechas.js`, `js/cuenta-atras.js`, `js/tema.js` | Piezas comunes |
| `css/base.css` | Estilo común de Hábitos y Gimnasio |
| `css/app.css` | Estilo propio de esta app |
| `service-worker.js` | Permite abrirla sin internet |
| `supabase/` | La base de datos de la nube y el servidor de recordatorios |
| `privacidad.html` | Política de privacidad |
| `icons/arranque/` | Pantallas de arranque del iPhone |
| `tests/` | Pruebas de los cálculos |

Los archivos comunes son iguales en [Hábitos](https://github.com/adaysanz-dev/daily-habit-tracker). Si cambias uno, cópialo en el otro repositorio.

## Hacer cambios

No hay que instalar ni compilar nada. Para probarla en el ordenador: `python -m http.server` y abre http://localhost:8000.

Las pruebas de los cálculos se ejecutan con `node --test tests/*.mjs`.

Al publicar, **sube el número de `VERSION` en `service-worker.js` y en `js/version.js`**. Si no, los móviles seguirán con la versión anterior.

## Copia en la nube

Las dos apps usan el mismo proyecto de [Supabase](https://supabase.com). La conexión está en `js/config.js` y la estructura de la base de datos, en `supabase/schema.sql`.

La clave de `config.js` es pública (*publishable*): lo que protege los datos es Row Level Security, que solo deja a cada usuario ver los suyos. La clave *secret* o *service_role* no debe subirse nunca aquí.

La base de datos guarda cómo estaban los datos al empezar cada día, durante 30 días (Ajustes, Versiones anteriores).

Cada minuto, la base de datos mira si a alguien le toca un recordatorio y, si es así, llama a `supabase/functions/avisos`, que solo avisa cuando queda algo pendiente. Las claves de envío se crean y se quedan en el servidor.

En el plan gratuito, Supabase puede pausar el proyecto tras una semana con poco uso. Los datos siguen en el móvil; para reactivarlo se pulsa «Resume project» en su panel.

## Versión anterior

El código original se puede ver y descargar [aquí](https://github.com/adaysanz-dev/registro-gimnasio/tree/5a0033c04717941f88038a589401ce417061d63e).
