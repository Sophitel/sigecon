// ------------------------------------------------------------
// Funciones compartidas por todas las páginas de SIGECON
// ------------------------------------------------------------

// Escapa el texto antes de mostrarlo en pantalla, para que ningún
// contenido subido por un usuario pueda inyectar código en la página.
function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// Quita tildes y pasa a minúsculas (igual que en el servidor)
function normalizar(texto) {
  return String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Resalta en amarillo las palabras buscadas dentro de un texto
function resaltar(texto, consulta) {
  const html = esc(texto);
  const terminos = normalizar(consulta).split(/\s+/).filter(t => t.length > 1);
  if (!terminos.length) return html;
  const base = normalizar(html);
  const marcas = [];
  for (const t of terminos) {
    let i = base.indexOf(t);
    while (i !== -1) { marcas.push([i, i + t.length]); i = base.indexOf(t, i + t.length); }
  }
  if (!marcas.length) return html;
  marcas.sort((a, b) => a[0] - b[0]);
  let salida = '', pos = 0;
  for (const [ini, fin] of marcas) {
    if (ini < pos) continue;
    salida += html.slice(pos, ini) + '<mark>' + html.slice(ini, fin) + '</mark>';
    pos = fin;
  }
  return salida + html.slice(pos);
}

// Llama a la API del servidor y devuelve la respuesta en JSON
async function api(ruta, opciones) {
  const respuesta = await fetch(ruta, opciones);
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new Error(datos.error || 'Error en la solicitud');
  return datos;
}

// Colores e íconos por fuente de información
const FUENTES = {
  ServiceNow: { color: '#1f5fae', icono: '📚', nombre: 'ServiceNow', texto: 'Artículos de ServiceNow' },
  Teams: { color: '#5b5fc7', icono: '💬', nombre: 'Teams', texto: 'Comunicados de Teams' },
  Outlook: { color: '#0b7a8a', icono: '✉️', nombre: 'Outlook', texto: 'Correos de Outlook' },
  Otra: { color: '#64748b', icono: '📄', nombre: 'Otra', texto: 'Otros documentos' }
};
const colorFuente = f => (FUENTES[f] || FUENTES.Otra).color;

// Íconos y colores por categoría
const CATEGORIAS = {
  'Aplicaciones de Negocio': ['💼', '#2563eb'],
  'Aplicaciones de Ofimática y Colaboración': ['🤝', '#7c3aed'],
  'Ofimática': ['📊', '#0891b2'],
  'Procesos de Mesa de Ayuda': ['🎧', '#db2777'],
  'Accesos y Seguridad': ['🔐', '#dc2626'],
  'Hardware': ['🖥️', '#ea580c'],
  'Red': ['🌐', '#059669'],
  'Software': ['🧩', '#4f46e5'],
  'Sistema Operativo': ['🪟', '#0284c7'],
  'Mobiles': ['📱', '#9333ea']
};
const infoCategoria = c => CATEGORIAS[c] || ['🗂️', '#475569'];

// Ícono SVG de búsqueda
const ICONO_BUSCAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
