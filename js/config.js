// Conexión con Supabase. Estos dos valores son públicos por diseño: los datos los protege
// Row Level Security (ver supabase/schema.sql). NUNCA pongas aquí la clave "secret" o "service_role".
// Mientras estén vacíos, la app funciona solo en el móvil y no muestra la sección de la nube.
export const SUPABASE_URL = '';
export const SUPABASE_KEY = '';
