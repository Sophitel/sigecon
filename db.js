// ------------------------------------------------------------
// Conexión a la base de datos SQLite
// SQLite guarda toda la base de datos en un solo archivo
// (sigecon.db). Si el archivo no existe, se crea automáticamente.
// Se usa el módulo "node:sqlite", que ya viene incluido en Node.js.
// ------------------------------------------------------------
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizar } from './utils/normalizar.js';

// 1. Conexión: abre (o crea) el archivo de la base de datos
// Carpeta donde se guardan la base de datos y los PDF.
// En el computador es la carpeta del proyecto; en el hosting (Railway)
// se indica con la variable DATA_DIR para que los datos no se borren.
export const CARPETA_DATOS = process.env.DATA_DIR || fileURLToPath(new URL('./', import.meta.url));
mkdirSync(CARPETA_DATOS, { recursive: true });
const db = new DatabaseSync(path.join(CARPETA_DATOS, 'sigecon.db'));

// 2. Creación de la tabla "registros" (solo si todavía no existe)
db.exec(`
  CREATE TABLE IF NOT EXISTS registros (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo            TEXT UNIQUE,          -- Ej: SN-001, TM-004, OL-010
    fuente            TEXT NOT NULL,        -- ServiceNow, Teams u Outlook
    tipo              TEXT,                 -- Artículo de conocimiento, Comunicado, Correo
    titulo            TEXT NOT NULL,
    categoria         TEXT NOT NULL,
    subcategoria      TEXT,
    empresa           TEXT,                 -- Empresa o audiencia
    descripcion       TEXT,                 -- Síntoma o resumen
    solucion          TEXT,                 -- Qué debe hacer el analista
    precauciones      TEXT,
    escalamiento      TEXT,                 -- Grupo de escalamiento
    autor             TEXT,                 -- Revisado por / publicado por / remitente
    fecha             TEXT,
    palabras_clave    TEXT,
    base_conocimiento TEXT,                 -- Solo para ServiceNow
    visualizaciones   INTEGER,              -- Solo para ServiceNow
    archivo_pdf       TEXT,                 -- Nombre del PDF guardado en /uploads
    nombre_original   TEXT,                 -- Nombre con el que se subió el PDF
    texto_pdf         TEXT,                 -- Texto extraído del PDF
    texto_busqueda    TEXT,                 -- Todo el texto normalizado para buscar
    pasos             TEXT,                 -- Paso a paso de la guía (lista en formato JSON)
    importante        TEXT,                 -- Nota importante de la guía
    tiempo_estimado   INTEGER,              -- Minutos aproximados de atención
    nivel             TEXT,                 -- Básico, Intermedio o Avanzado
    primer_contacto   INTEGER,              -- 1 = se resuelve en primer contacto, 0 = requiere escalamiento
    detalle           TEXT,                 -- Síntomas, preguntas, causas, guion y capturas (JSON)
    creado_en         TEXT DEFAULT (datetime('now','localtime'))
  );
`);
// Si la base de datos se creó con una versión anterior, agrega las columnas nuevas
for (const [col, tipo] of [['pasos','TEXT'],['importante','TEXT'],['tiempo_estimado','INTEGER'],['nivel','TEXT'],['primer_contacto','INTEGER'],['detalle','TEXT']]) {
  try { db.exec(`ALTER TABLE registros ADD COLUMN ${col} ${tipo}`); } catch { /* ya existe */ }
}

// Convierte el contenido ampliado (síntomas, preguntas, causas...) en texto para buscar
function textoDetalle(d) {
  if (!d) return '';
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return ''; } }
  return [d.sintomas, d.preguntas, d.causas, d.registrar, d.guion, d.verificacion,
    (d.capturas || []).map(c => c.pie)].flat().filter(Boolean).join(' ');
}

// Une todos los campos de un registro en un solo texto normalizado.
// Sobre este campo se hacen las búsquedas.
export function construirTextoBusqueda(r) {
  return normalizar([
    r.codigo, r.titulo, r.categoria, r.subcategoria, r.empresa, r.descripcion,
    r.solucion, r.precauciones, r.escalamiento, r.palabras_clave, r.autor, r.texto_pdf,
    Array.isArray(r.pasos) ? r.pasos.join(' ') : r.pasos, r.importante,
    textoDetalle(r.detalle)
  ].filter(Boolean).join(' '));
}

const CAMPOS = ['codigo', 'fuente', 'tipo', 'titulo', 'categoria', 'subcategoria', 'empresa',
  'descripcion', 'solucion', 'precauciones', 'escalamiento', 'autor', 'fecha', 'palabras_clave',
  'base_conocimiento', 'visualizaciones', 'archivo_pdf', 'nombre_original', 'texto_pdf',
  'pasos', 'importante', 'tiempo_estimado', 'nivel', 'primer_contacto', 'detalle'];

const insertar = db.prepare(`
  INSERT INTO registros (${CAMPOS.join(', ')}, texto_busqueda)
  VALUES (${CAMPOS.map(c => ':' + c).join(', ')}, :texto_busqueda)
`);

// Actualiza un registro existente con nuevos datos
function actualizarRegistro(id, r) {
  const datos = {};
  for (const c of CAMPOS) datos[c] = r[c] ?? null;
  if (Array.isArray(datos.pasos)) datos.pasos = JSON.stringify(datos.pasos);
  if (datos.detalle && typeof datos.detalle === 'object') datos.detalle = JSON.stringify(datos.detalle);
  if (typeof datos.primer_contacto === 'boolean') datos.primer_contacto = datos.primer_contacto ? 1 : 0;
  datos.texto_busqueda = construirTextoBusqueda(r);
  datos.id = id;
  db.prepare(`UPDATE registros SET ${CAMPOS.map(c => `${c} = :${c}`).join(', ')}, texto_busqueda = :texto_busqueda WHERE id = :id`).run(datos);
}

// Inserta un registro nuevo y devuelve su id
export function insertarRegistro(r) {
  const datos = {};
  for (const c of CAMPOS) datos[c] = r[c] ?? null;
  if (Array.isArray(datos.pasos)) datos.pasos = JSON.stringify(datos.pasos);
  if (datos.detalle && typeof datos.detalle === 'object') datos.detalle = JSON.stringify(datos.detalle);
  if (typeof datos.primer_contacto === 'boolean') datos.primer_contacto = datos.primer_contacto ? 1 : 0;
  datos.texto_busqueda = construirTextoBusqueda(r);
  return Number(insertar.run(datos).lastInsertRowid);
}

// 3. Carga inicial de los registros de la matriz
//    Agrega los registros de data/registros_iniciales.json junto con su
//    documento PDF (data/pdfs/CODIGO.pdf). Se ejecuta con "npm run cargar"
//    o automáticamente en el hosting. Nunca duplica registros.
export async function cargarRegistrosIniciales(carpetaUploads) {
  const { extraerTextoPDF } = await import('./utils/pdf.js');
  const iniciales = JSON.parse(readFileSync(new URL('./data/registros_iniciales.json', import.meta.url), 'utf-8'));
  const buscar = db.prepare('SELECT id, archivo_pdf FROM registros WHERE codigo = ?');
  mkdirSync(carpetaUploads, { recursive: true });
  let agregados = 0, actualizados = 0, conPDF = 0;
  for (const r of iniciales) {
    // Documento PDF del registro (si existe)
    const origen = fileURLToPath(new URL(`./data/pdfs/${r.codigo}.pdf`, import.meta.url));
    let pdf = null;
    if (existsSync(origen)) {
      const buffer = readFileSync(origen);
      const nombre = `${r.codigo}.pdf`;
      copyFileSync(origen, path.join(carpetaUploads, nombre));
      let texto = '';
      try { texto = await extraerTextoPDF(buffer); } catch { texto = ''; }
      pdf = { archivo_pdf: nombre, nombre_original: nombre, texto_pdf: texto };
    }
    const existente = buscar.get(r.codigo);
    if (!existente) {
      insertarRegistro({ ...r, ...(pdf || {}) });
      agregados++; if (pdf) conPDF++;
    } else {
      // Registro inicial que ya existe: se actualiza con la versión más reciente de la matriz
      actualizarRegistro(existente.id, { ...r, ...(pdf || {}) });
      actualizados++; if (pdf) conPDF++;
    }
  }
  return { agregados, actualizados, conPDF };
}

export default db;
