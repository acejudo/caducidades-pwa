// Constantes de dominio sin datos sensibles. Los módulos puros (productos.js, storage.js)
// importan de aquí y nunca de config.js, que arrastra config.local.js.

// Días restantes máximos de cada nivel; por encima de naranjaMaxDias es verde.
export const URGENCIA = Object.freeze({ rojoMaxDias: 2, naranjaMaxDias: 7 });

export const CATEGORIAS = Object.freeze(['Nevera', 'Congelador', 'Despensa', 'Otros']);

// Unidades del desplegable del formulario ("ud" por defecto, como en el modelo).
export const UNIDADES = Object.freeze(['ud', 'pack', 'kg', 'g', 'l', 'ml']);

// Google Drive (SPEC §4.2 y §6.1). El scope completo permite usar una carpeta
// "Caducidades" compartida por otra cuenta (drive-sync, design.md §1).
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';
export const DRIVE_CARPETA = 'Caducidades';
export const DRIVE_ARCHIVO = 'caducidades.json';
export const DRIVE_CARPETA_FOTOS = 'fotos';

// Tamaño máximo de una foto descargada de Drive (las de la app rondan los 100–200 KB).
export const FOTO_MAX_BYTES = 5 * 1024 * 1024;
export const TIPOS_FOTO_REAL = Object.freeze(['image/webp', 'image/jpeg']);

// Límites de datos (endurecimiento-seguridad, design.md §4). Lo que llega de Drive se
// acota con ellos antes de guardarlo.
export const NOTAS_MAX = 1000;
export const UNIDAD_MAX = 20;
// Productos guardados como máximo, contando las bajas aún no purgadas.
export const PRODUCTOS_MAX = 2000;
export const ARCHIVO_MAX_BYTES = 5 * 1024 * 1024;
// Un `actualizado` remoto posterior a ahora + este margen se recorta a ahora.
export const MARGEN_FUTURO_MS = 86_400_000;

// Cantidad máxima de un producto (product-model, "Validación de un producto").
export const CANTIDAD_MAX = 9999;
// Archivos que se leen como máximo de la carpeta de fotos de Drive en cada sincronización.
export const FOTOS_LISTADO_MAX = PRODUCTOS_MAX;

// Plazos rápidos de la fecha de caducidad (product-form, "Plazos rápidos de caducidad").
export const PLAZOS = Object.freeze([
  Object.freeze({ texto: '+3 días', dias: 3 }),
  Object.freeze({ texto: '+1 semana', dias: 7 }),
  Object.freeze({ texto: '+2 semanas', dias: 14 }),
  Object.freeze({ texto: '+1 mes', meses: 1 }),
]);
