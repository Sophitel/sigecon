// ------------------------------------------------------------
// Normalización de texto para la búsqueda
// Convierte a minúsculas y quita las tildes, para que buscar
// "busqueda" encuentre "Búsqueda" y "OUTLOOK" encuentre "outlook".
// ------------------------------------------------------------
export function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')                 // separa las letras de sus tildes
    .replace(/[̀-ͯ]/g, '')  // elimina las tildes
    .replace(/\s+/g, ' ')             // deja un solo espacio entre palabras
    .trim();
}
