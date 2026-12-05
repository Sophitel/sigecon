// ------------------------------------------------------------
// Carga inicial de información
// Agrega a la base de datos los 50 registros de la matriz de
// clasificación (data/registros_iniciales.json) con su documento PDF.
// Uso:  npm run cargar
// Si un registro ya existe (mismo código), no se duplica.
// ------------------------------------------------------------
import path from 'node:path';
import { cargarRegistrosIniciales, CARPETA_DATOS } from './db.js';

const { agregados, actualizados, conPDF } = await cargarRegistrosIniciales(path.join(CARPETA_DATOS, 'uploads'));
console.log(`Carga inicial terminada: ${agregados} registros agregados, ${actualizados} actualizados, ${conPDF} documentos PDF adjuntados.`);
