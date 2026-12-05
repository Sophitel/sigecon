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

// Íconos de línea (SVG) usados en la plataforma
const TRAZOS = {
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  capas: '<path d="m12 3 9 4.5-9 4.5-9-4.5z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
  libro: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>',
  mensaje: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  correo: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  archivo: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
  maletin: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
  usuarios: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14a6 6 0 0 1 3.5 6"/>',
  grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  diadema: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2" y="14" width="5" height="6" rx="1.5"/><rect x="17" y="14" width="5" height="6" rx="1.5"/>',
  escudo: '<path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5z"/>',
  monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  red: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  paquete: '<path d="m12 2 9 5v10l-9 5-9-5V7z"/><path d="m3 7 9 5 9-5M12 12v10"/>',
  portatil: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  celular: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  carpeta: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  nivel: '<path d="M4 20V14M10 20V9M16 20V4"/>',
  lista: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  escalar: '<path d="M7 17 17 7M8 7h9v9"/>',
  alerta: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.01"/>',
  apoyo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m5.6 5.6 3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  ruta: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  etiqueta: '<path d="M20 12 12 20 3 11V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  bandeja: '<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
  rayo: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'
};
function icono(nombre, clase = 'ic') {
  return `<svg class="${clase}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre] || TRAZOS.archivo}</svg>`;
}

// Colores e íconos por fuente de información
const FUENTES = {
  ServiceNow: { color: '#1f5fae', icono: 'libro', nombre: 'ServiceNow', texto: 'Artículos de ServiceNow' },
  Teams: { color: '#5b5fc7', icono: 'mensaje', nombre: 'Teams', texto: 'Comunicados de Teams' },
  Outlook: { color: '#0b7a8a', icono: 'correo', nombre: 'Outlook', texto: 'Correos de Outlook' },
  Otra: { color: '#64748b', icono: 'archivo', nombre: 'Otra', texto: 'Otros documentos' }
};
const colorFuente = f => (FUENTES[f] || FUENTES.Otra).color;
const iconoFuente = f => icono((FUENTES[f] || FUENTES.Otra).icono);

// Íconos y colores por categoría
const CATEGORIAS = {
  'Aplicaciones de Negocio': ['maletin', '#1f5fae'],
  'Aplicaciones de Ofimática y Colaboración': ['usuarios', '#4f5bbd'],
  'Ofimática': ['grafico', '#0b7a8a'],
  'Procesos de Mesa de Ayuda': ['diadema', '#9a3d6b'],
  'Accesos y Seguridad': ['escudo', '#b42318'],
  'Hardware': ['monitor', '#b45309'],
  'Red': ['red', '#15803d'],
  'Software': ['paquete', '#4338ca'],
  'Sistema Operativo': ['portatil', '#0369a1'],
  'Mobiles': ['celular', '#7e22ce']
};
const infoCategoria = c => { const [i, col] = CATEGORIAS[c] || ['carpeta', '#475569']; return [icono(i), col]; };

const ICONO_BUSCAR = icono('buscar');
