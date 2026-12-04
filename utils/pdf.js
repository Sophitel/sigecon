// ------------------------------------------------------------
// Extracción del texto de un archivo PDF con la librería PDF.js
// El texto extraído se guarda en la base de datos para que el
// buscador pueda encontrar palabras que están DENTRO del PDF.
// ------------------------------------------------------------
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export async function extraerTextoPDF(buffer) {
  const documento = await getDocument({
    data: new Uint8Array(buffer),
    verbosity: 0,          // sin mensajes de advertencia en la consola
    isEvalSupported: false // opción de seguridad recomendada
  }).promise;

  let texto = '';
  // Recorre cada página y une el texto que encuentre
  for (let numero = 1; numero <= documento.numPages; numero++) {
    const pagina = await documento.getPage(numero);
    const contenido = await pagina.getTextContent();
    texto += contenido.items.map(item => item.str).join(' ') + '\n';
  }
  await documento.destroy();
  return texto.trim();
}

// Verifica que el archivo realmente sea un PDF (todo PDF empieza con "%PDF")
export function esPDF(buffer) {
  return buffer && buffer.length > 4 && buffer.subarray(0, 4).toString() === '%PDF';
}
