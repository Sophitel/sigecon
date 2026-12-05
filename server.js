// ============================================================
//  SIGECON - Sistema Inteligente para la Gestión del Conocimiento
//  Servidor principal (backend)
//
//  - Entrega las páginas de la carpeta /public (frontend)
//  - Ofrece una API para buscar, consultar y subir registros
//  - Guarda los PDF en la carpeta /uploads
//  - Guarda la información de los registros en SQLite (db.js)
// ============================================================
import express from 'express';
import multer from 'multer';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import db, { insertarRegistro, cargarRegistrosIniciales, CARPETA_DATOS } from './db.js';
import { normalizar } from './utils/normalizar.js';
import { extraerTextoPDF, esPDF } from './utils/pdf.js';

const PUERTO = process.env.PORT || 3000;   // En el hosting el puerto lo asigna el servicio
const CARPETA_UPLOADS = path.join(CARPETA_DATOS, 'uploads') + path.sep;
const CARPETA_PUBLIC = fileURLToPath(new URL('./public/', import.meta.url));
const TAMANO_MAXIMO_MB = 10;
const FUENTES = { ServiceNow: 'SN', Teams: 'TM', Outlook: 'OL', Otra: 'DOC' };

mkdirSync(CARPETA_UPLOADS, { recursive: true });
const app = express();
app.use(express.json());

// ---------- Carga automática (solo en el hosting) ----------
// Si la variable CARGA_AUTOMATICA vale "si", al iniciar se agregan los
// registros de la matriz que todavía no estén en la base de datos.
if (process.env.CARGA_AUTOMATICA === 'si') {
  const { agregados, actualizados, conPDF } = await cargarRegistrosIniciales(CARPETA_UPLOADS);
  console.log(`Carga inicial: ${agregados} registros agregados, ${actualizados} actualizados, ${conPDF} documentos PDF adjuntados.`);
}

// ---------- Acceso con usuario y contraseña ----------
// Si se definen las variables SIGECON_USUARIO y SIGECON_CLAVE, la plataforma
// pide usuario y contraseña antes de mostrar cualquier página.
const USUARIO = process.env.SIGECON_USUARIO;
const CLAVE = process.env.SIGECON_CLAVE;
if (USUARIO && CLAVE) {
  app.use((req, res, next) => {
    const [tipo, datos] = (req.headers.authorization || '').split(' ');
    if (tipo === 'Basic' && datos) {
      const [u, ...resto] = Buffer.from(datos, 'base64').toString().split(':');
      if (u === USUARIO && resto.join(':') === CLAVE) return next();
    }
    res.set('WWW-Authenticate', 'Basic realm="SIGECON", charset="UTF-8"');
    res.status(401).send('Acceso restringido. Ingresa el usuario y la contraseña de SIGECON.');
  });
}

// ---------- Archivos estáticos ----------
app.use(express.static(CARPETA_PUBLIC));
app.use('/uploads', express.static(CARPETA_UPLOADS, {
  setHeaders: res => res.setHeader('Content-Type', 'application/pdf')
}));

// ---------- Configuración de la subida de archivos (multer) ----------
// El archivo se recibe en memoria para validarlo antes de guardarlo.
const subida = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TAMANO_MAXIMO_MB * 1024 * 1024 },
  fileFilter: (req, archivo, cb) => {
    if (archivo.mimetype !== 'application/pdf') {
      return cb(new Error('El archivo debe estar en formato PDF.'));
    }
    cb(null, true);
  }
});

// Campos que se envían al navegador (sin el texto completo del PDF)
const CAMPOS_LISTA = `id, codigo, fuente, tipo, titulo, categoria, subcategoria, empresa,
  descripcion, palabras_clave, autor, fecha, archivo_pdf, creado_en, nivel, tiempo_estimado, primer_contacto, visualizaciones`;

// ============================================================
//  API
// ============================================================

// ---------- 1. Buscar registros ----------
// GET /api/registros?q=vpn&fuente=ServiceNow&categoria=...&empresa=...
app.get('/api/registros', (req, res) => {
  const inicio = performance.now();
  const { q = '', fuente = '', categoria = '', empresa = '' } = req.query;

  const condiciones = [];
  const parametros = [];

  // Cada palabra escrita debe aparecer en el registro
  const terminos = normalizar(q).split(' ').filter(t => t.length > 0);
  for (const termino of terminos) {
    condiciones.push('texto_busqueda LIKE ?');
    parametros.push(`%${termino}%`);
  }
  if (fuente)    { condiciones.push('fuente = ?');    parametros.push(fuente); }
  if (categoria) { condiciones.push('categoria = ?'); parametros.push(categoria); }
  if (empresa)   { condiciones.push('empresa = ?');   parametros.push(empresa); }

  const where = condiciones.length ? 'WHERE ' + condiciones.join(' AND ') : '';
  const filas = db.prepare(`SELECT ${CAMPOS_LISTA}, texto_pdf FROM registros ${where}`).all(...parametros);

  // Ordena por relevancia: pesa más si la palabra está en el título o en las palabras clave
  const resultados = filas.map(fila => {
    let puntaje = 0;
    let enPDF = false;
    const titulo = normalizar(fila.titulo);
    const claves = normalizar(fila.palabras_clave);
    const textoPDF = normalizar(fila.texto_pdf);
    for (const t of terminos) {
      if (titulo.includes(t)) puntaje += 3;
      if (claves.includes(t)) puntaje += 2;
      if (textoPDF.includes(t)) { puntaje += 1; enPDF = true; }
    }
    const { texto_pdf, ...resto } = fila;
    return { ...resto, puntaje, coincide_en_pdf: enPDF };
  }).sort((a, b) => b.puntaje - a.puntaje || a.id - b.id);

  res.json({
    total: resultados.length,
    tiempo_ms: Math.round((performance.now() - inicio) * 100) / 100,
    resultados
  });
});

// ---------- 2. Consultar un registro ----------
// GET /api/registros/15
app.get('/api/registros/:id', (req, res) => {
  const registro = db.prepare('SELECT * FROM registros WHERE id = ?').get(Number(req.params.id));
  if (!registro) return res.status(404).json({ error: 'El registro no existe.' });
  delete registro.texto_busqueda;
  try { registro.pasos = registro.pasos ? JSON.parse(registro.pasos) : []; } catch { registro.pasos = []; }
  try { registro.detalle = registro.detalle ? JSON.parse(registro.detalle) : null; } catch { registro.detalle = null; }
  delete registro.texto_pdf;
  res.json(registro);
});

// ---------- 3. Opciones para los filtros y estadísticas ----------
app.get('/api/filtros', (req, res) => {
  const agrupar = campo => db.prepare(
    `SELECT ${campo} AS valor, COUNT(*) AS total FROM registros
     WHERE ${campo} IS NOT NULL AND ${campo} <> '' GROUP BY ${campo} ORDER BY total DESC`
  ).all();
  res.json({
    total: db.prepare('SELECT COUNT(*) AS total FROM registros').get().total,
    fuentes: agrupar('fuente'),
    categorias: agrupar('categoria'),
    empresas: agrupar('empresa'),
    subcategorias: agrupar('subcategoria')
  });
});

// ---------- 4. Subir un registro nuevo con su PDF ----------
// POST /api/registros  (formulario con el archivo "pdf")
app.post('/api/registros', subida.single('pdf'), async (req, res) => {
  const d = req.body;

  // Validación de campos obligatorios
  const faltantes = [];
  if (!d.titulo?.trim()) faltantes.push('título');
  if (!FUENTES[d.fuente]) faltantes.push('fuente');
  if (!d.categoria?.trim()) faltantes.push('categoría');
  if (!d.palabras_clave?.trim()) faltantes.push('palabras clave');
  if (!req.file) faltantes.push('archivo PDF');
  if (faltantes.length) {
    return res.status(400).json({ error: 'Faltan campos obligatorios: ' + faltantes.join(', ') + '.' });
  }
  if (!esPDF(req.file.buffer)) {
    return res.status(400).json({ error: 'El archivo no es un PDF válido.' });
  }

  // Extrae el texto del PDF para que se pueda buscar dentro de él
  let textoPDF = '';
  try {
    textoPDF = await extraerTextoPDF(req.file.buffer);
  } catch (error) {
    console.warn('No se pudo extraer el texto del PDF:', error.message);
  }

  // Genera el código del registro según la fuente (Ej: SN-019)
  const prefijo = FUENTES[d.fuente];
  const ultimo = db.prepare(
    `SELECT MAX(CAST(SUBSTR(codigo, ?) AS INTEGER)) AS n FROM registros WHERE codigo LIKE ?`
  ).get(prefijo.length + 2, `${prefijo}-%`);
  const codigo = `${prefijo}-${String((ultimo.n || 0) + 1).padStart(3, '0')}`;

  // Guarda el PDF en la carpeta /uploads
  const nombreArchivo = `${codigo}-${Date.now()}.pdf`;
  writeFileSync(CARPETA_UPLOADS + nombreArchivo, req.file.buffer);

  // Guarda la información en la base de datos
  const tipos = { ServiceNow: 'Artículo de conocimiento', Teams: 'Comunicado', Outlook: 'Correo', Otra: 'Documento' };
  const id = insertarRegistro({
    codigo,
    fuente: d.fuente,
    tipo: tipos[d.fuente],
    titulo: d.titulo.trim(),
    categoria: d.categoria.trim(),
    subcategoria: d.subcategoria?.trim(),
    empresa: d.empresa?.trim(),
    descripcion: d.descripcion?.trim(),
    solucion: d.solucion?.trim(),
    escalamiento: d.escalamiento?.trim(),
    autor: d.autor?.trim(),
    fecha: d.fecha?.trim(),
    palabras_clave: d.palabras_clave.trim(),
    archivo_pdf: nombreArchivo,
    nombre_original: req.file.originalname,
    texto_pdf: textoPDF
  });

  res.status(201).json({ id, codigo, paginas_con_texto: textoPDF.length > 0 });
});

// ---------- Manejo de errores de la subida ----------
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: `El PDF supera el tamaño máximo de ${TAMANO_MAXIMO_MB} MB.` });
  }
  res.status(400).json({ error: error.message || 'Ocurrió un error al procesar la solicitud.' });
});

app.listen(PUERTO, () => {
  console.log('==============================================');
  console.log('  SIGECON está funcionando');
  console.log(`  Abre en el navegador: http://localhost:${PUERTO}`);
  console.log('  Para detenerlo presiona Ctrl + C');
  console.log('==============================================');
});
