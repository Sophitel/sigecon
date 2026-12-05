// ------------------------------------------------------------
// Formulario para subir un registro con su PDF
// ------------------------------------------------------------
const $ = id => document.getElementById(id);
const TAMANO_MAXIMO = 10 * 1024 * 1024; // 10 MB
const inputPDF = $('pdf');
const zona = $('zona');
let archivo = null;

// 1. Sugerencias para categoría, subcategoría y empresa (datos que ya existen)
api('/api/filtros').then(f => {
  const llenar = (lista, valores) => $(lista).innerHTML = valores.map(v => `<option value="${esc(v.valor)}">`).join('');
  llenar('listaCategorias', f.categorias);
  llenar('listaSubcategorias', f.subcategorias);
  llenar('listaEmpresas', f.empresas);
});

// 2. Selección del archivo (clic o arrastrar y soltar)
function elegirArchivo(a) {
  ocultarMensaje();
  if (!a) return;
  if (a.type !== 'application/pdf' && !a.name.toLowerCase().endsWith('.pdf')) {
    return mostrarError('El archivo debe estar en formato PDF.');
  }
  if (a.size > TAMANO_MAXIMO) {
    return mostrarError('El PDF supera el tamaño máximo de 10 MB.');
  }
  archivo = a;
  $('nombreArchivo').textContent = `Archivo seleccionado: ${a.name} (${(a.size / 1024 / 1024).toFixed(2)} MB)`;
  // Si el título está vacío, propone el nombre del archivo
  if (!$('titulo').value) $('titulo').value = a.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
}
zona.addEventListener('click', () => inputPDF.click());
inputPDF.addEventListener('change', () => elegirArchivo(inputPDF.files[0]));
zona.addEventListener('dragover', e => { e.preventDefault(); zona.classList.add('encima'); });
zona.addEventListener('dragleave', () => zona.classList.remove('encima'));
zona.addEventListener('drop', e => {
  e.preventDefault(); zona.classList.remove('encima');
  elegirArchivo(e.dataTransfer.files[0]);
});

// 3. Mensajes
function mostrarError(texto) { const m = $('mensaje'); m.className = 'mensaje error'; m.textContent = texto; }
function ocultarMensaje() { $('mensaje').className = 'mensaje'; }

// 4. Envío del formulario
$('formulario').addEventListener('submit', async e => {
  e.preventDefault();
  ocultarMensaje();

  // Validación de campos obligatorios
  const faltantes = [];
  if (!archivo) faltantes.push('archivo PDF');
  if (!$('titulo').value.trim()) faltantes.push('título');
  if (!$('fuente').value) faltantes.push('fuente');
  if (!$('categoria').value.trim()) faltantes.push('categoría');
  if (!$('palabras_clave').value.trim()) faltantes.push('palabras clave');
  if (faltantes.length) return mostrarError('Completa los campos obligatorios: ' + faltantes.join(', ') + '.');

  const datos = new FormData($('formulario'));
  datos.set('pdf', archivo);

  const boton = $('botonGuardar');
  boton.disabled = true; boton.textContent = 'Guardando...';
  try {
    const r = await api('/api/registros', { method: 'POST', body: datos });
    $('formulario').hidden = true;
    $('confirmacion').hidden = false;
    $('textoConfirmacion').textContent =
      `El registro ${r.codigo} quedó guardado y ya está disponible para todos los usuarios en el buscador.`
      + (r.paginas_con_texto ? '' : ' Nota: no se pudo leer texto dentro del PDF (puede ser una imagen escaneada); se buscará por título y palabras clave.');
    $('verRegistro').href = 'registro.html?id=' + r.id;
  } catch (error) {
    mostrarError(error.message);
  } finally {
    boton.disabled = false; boton.textContent = 'Guardar registro';
  }
});
