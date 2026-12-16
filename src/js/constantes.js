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

// Tiendas del desplegable del formulario y longitud máxima (product-model, "Tienda de un
// producto"). Un producto puede tener una tienda que no esté en la lista.
export const TIENDAS = Object.freeze(['Mercadona', 'Lidl', 'Carrefour', 'Dia', 'Alcampo', 'Otra']);
export const TIENDA_MAX = 40;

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

// Sitio habitual y días que dura en cada sitio desde la compra, por id de la foto
// predeterminada (shelf-life, "Sitio habitual y plazos").
const plazoProducto = (sitio, dias) => Object.freeze({ sitio, dias: Object.freeze(dias) });
export const PLAZOS_PRODUCTO = Object.freeze({
  yogur: plazoProducto('Nevera', { Nevera: 21 }),
  leche: plazoProducto('Nevera', { Nevera: 7, Despensa: 90 }),
  queso: plazoProducto('Nevera', { Nevera: 21 }),
  huevos: plazoProducto('Nevera', { Nevera: 28 }),
  mantequilla: plazoProducto('Nevera', { Nevera: 60, Congelador: 180 }),
  pollo: plazoProducto('Nevera', { Nevera: 2, Congelador: 180 }),
  carne: plazoProducto('Nevera', { Nevera: 3, Congelador: 180 }),
  salmon: plazoProducto('Nevera', { Nevera: 2, Congelador: 90 }),
  embutido: plazoProducto('Nevera', { Nevera: 14 }),
  manzana: plazoProducto('Nevera', { Nevera: 30, Despensa: 14 }),
  platano: plazoProducto('Despensa', { Despensa: 5 }),
  tomate: plazoProducto('Nevera', { Nevera: 7, Despensa: 5 }),
  lechuga: plazoProducto('Nevera', { Nevera: 5 }),
  zanahoria: plazoProducto('Nevera', { Nevera: 21 }),
  pan: plazoProducto('Despensa', { Despensa: 3, Congelador: 90 }),
  arroz: plazoProducto('Despensa', { Despensa: 365 }),
  pasta: plazoProducto('Despensa', { Despensa: 365 }),
  conserva: plazoProducto('Despensa', { Despensa: 730 }),
  zumo: plazoProducto('Nevera', { Nevera: 5, Despensa: 180 }),
});

// Palabras, en singular y masculino, con las que un nombre no propone sitio ni fecha: el
// alimento dura algo muy distinto (shelf-life, "Nombres que no proponen nada").
export const SIN_PLAZO = Object.freeze([
  'ahumado', 'asado', 'caldo', 'concentrado', 'condensado', 'crema', 'croqueta', 'diente', 'fresco', 'frito', 'helado',
  'molde', 'pizza', 'polvo', 'rallado', 'salsa', 'seco', 'sopa', 'tostado', 'triturado', 'con leche',
]);

// Plazos aprendidos (learned-shelf-life): máximo guardado (bajas incluidas), días y tamaño
// del archivo de Drive.
export const PLAZOS_MAX = 500;
export const PLAZO_DIAS_MAX = 1095;
export const PLAZOS_MAX_BYTES = 512 * 1024;
export const DRIVE_PLAZOS = 'plazos.json';

// Lista de la compra (shopping-list): máximo guardado (bajas incluidas), tamaño del archivo
// de Drive y longitudes.
export const COMPRA_MAX = 500;
export const COMPRA_MAX_BYTES = 256 * 1024;
export const COMPRA_NOMBRE_MAX = 100;
export const COMPRA_CANTIDAD_MAX = 20;
export const DRIVE_COMPRA = 'compra.json';

// API de Claude (claude-client). La única dirección a la que se envía la clave.
export const CLAUDE_URL = 'https://api.anthropic.com/v1/messages';
export const CLAUDE_VERSION = '2026-10-21';
export const CLAUDE_MODELO = 'claude-haiku-5-5';
export const CLAUDE_TIEMPO_MS = 60_000;
export const CLAUDE_RESPUESTA_MAX_BYTES = 256 * 1024;
