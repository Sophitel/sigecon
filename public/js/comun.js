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
  rayo: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  inicio: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  subir: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  ojo: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  telefono: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.8 2z"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  calendario: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>'
};
function icono(nombre, clase = 'ic') {
  return `<svg class="${clase}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre] || TRAZOS.archivo}</svg>`;
}

// Colores e íconos por fuente de información
const FUENTES = {
  ServiceNow: { color: '#3f6df0', icono: 'libro', nombre: 'ServiceNow', texto: 'Artículos de ServiceNow' },
  Teams: { color: '#7b4ff0', icono: 'mensaje', nombre: 'Teams', texto: 'Comunicados de Teams' },
  Outlook: { color: '#129fc4', icono: 'correo', nombre: 'Outlook', texto: 'Correos de Outlook' },
  Otra: { color: '#64748b', icono: 'archivo', nombre: 'Otra', texto: 'Otros documentos' }
};
const colorFuente = f => (FUENTES[f] || FUENTES.Otra).color;
const iconoFuente = f => icono((FUENTES[f] || FUENTES.Otra).icono);

// Íconos y colores por categoría
const CATEGORIAS = {
  'Aplicaciones de Negocio': ['maletin', '#5b4fe9'],
  'Aplicaciones de Ofimática y Colaboración': ['usuarios', '#3f8ef0'],
  'Ofimática': ['grafico', '#129fc4'],
  'Procesos de Mesa de Ayuda': ['diadema', '#a855f7'],
  'Accesos y Seguridad': ['escudo', '#d0457f'],
  'Hardware': ['monitor', '#e0802c'],
  'Red': ['red', '#14a37f'],
  'Software': ['paquete', '#6d4cf5'],
  'Sistema Operativo': ['portatil', '#2b9be0'],
  'Mobiles': ['celular', '#9d4edd']
};
const infoCategoria = c => { const [i, col] = CATEGORIAS[c] || ['carpeta', '#475569']; return [icono(i), col]; };

const ICONO_BUSCAR = icono('buscar');

// ------------------------------------------------------------
// Logo de SIGECON: celda hexagonal con una ruta en forma de S
// que conecta dos nodos de conocimiento
// ------------------------------------------------------------
let contadorLogo = 0;
function logoSIGECON(tam = 40) {
  const g = 'lg' + (++contadorLogo);
  return `<svg viewBox="0 0 40 40" width="${tam}" height="${tam}" aria-hidden="true">
    <defs><linearGradient id="${g}" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#6fd6ff"/><stop offset=".45" stop-color="#6c56f5"/><stop offset="1" stop-color="#2a1c86"/></linearGradient></defs>
    <path d="M20 2.6 35.2 11.3v17.4L20 37.4 4.8 28.7V11.3z" fill="url(#${g})" stroke="url(#${g})" stroke-width="3" stroke-linejoin="round"/>
    <path d="M20 2.6 35.2 11.3 20 20 4.8 11.3z" fill="#fff" opacity=".12"/>
    <path d="M25.6 13.4h-7.9a3.65 3.65 0 0 0 0 7.3h4.6a3.65 3.65 0 0 1 0 7.3h-7.9" fill="none" stroke="#fff" stroke-width="2.7" stroke-linecap="round"/>
    <circle cx="26.3" cy="13.4" r="2.5" fill="#fff"/><circle cx="13.7" cy="28" r="2.5" fill="#fff"/>
    <circle cx="20" cy="20.7" r="1.3" fill="#bdf0ff"/>
  </svg>`;
}

// Monta el menú lateral y la barra superior en todas las páginas
function montarMarco() {
  const pagina = document.body.dataset.pagina || '';
  const titulos = { inicio: 'Inicio', registro: 'Registro', subir: 'Subir registro', guia: 'Guía de uso' };
  const item = (href, ic, texto, clave) => `<a class="nav-item${clave === pagina ? ' activo' : ''}" href="${href}">${icono(ic)}<span>${texto}</span></a>`;
  const fuente = (f) => `<a class="nav-item nav-fuente" href="index.html?fuente=${f}"><span class="pt" style="background:${colorFuente(f)}"></span><span>${FUENTES[f].nombre}</span><span class="n" data-fuente-n="${f}"></span></a>`;
  const lateral = document.getElementById('lateral');
  if (lateral) lateral.innerHTML = `
    <a class="marca" href="index.html">${logoSIGECON(40)}<div><strong>SIGECON</strong><small>Gestión del conocimiento</small></div></a>
    <div class="nav-titulo">Menú</div>
    ${item('index.html', 'inicio', 'Inicio', 'inicio')}
    ${item('subir.html', 'subir', 'Subir registro', 'subir')}
    ${item('guia.html', 'libro', 'Guía de uso', 'guia')}
    <div class="nav-titulo">Fuentes</div>
    ${fuente('ServiceNow')}${fuente('Teams')}${fuente('Outlook')}
    <div class="lateral-pie"><div class="mini-reloj">
      <svg class="anillo" viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="4"/>
      <circle cx="22" cy="22" r="18" fill="none" stroke="url(#gAnillo)" stroke-width="4" stroke-linecap="round" stroke-dasharray="113" stroke-dashoffset="28" transform="rotate(-90 22 22)"/>
      <defs><linearGradient id="gAnillo"><stop offset="0" stop-color="#6fd6ff"/><stop offset="1" stop-color="#a98bff"/></linearGradient></defs>
      <text x="22" y="26" text-anchor="middle" fill="#fff" font-size="11" font-weight="700" font-family="Sora">2:00</text></svg>
      <div><strong>Dos minutos</strong><p>Tiempo de espera en línea para consultar.</p></div></div></div>`;
  const superior = document.getElementById('superior');
  if (superior) {
    const hoy = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
    superior.innerHTML = `
      <div class="ruta-pag">SIGECON /<b>${titulos[pagina] || ''}</b></div>
      ${pagina === 'inicio' ? '<div style="margin-left:auto"></div>' : `<form class="busqueda-sup" action="index.html">${icono('buscar')}<input type="search" name="q" placeholder="Buscar en SIGECON" aria-label="Buscar en SIGECON"><kbd>Enter</kbd></form>`}
      <span class="fecha-sup">${icono('calendario')} ${hoy.charAt(0).toUpperCase() + hoy.slice(1)}</span>
      <div class="perfil"><div class="avatar">MA</div><div><strong>Mesa de Ayuda</strong><small>Analista</small></div></div>`;
  }
  // Cantidad de registros por fuente en el menú
  if (lateral) api('/api/filtros').then(f => f.fuentes.forEach(x => {
    const el = lateral.querySelector(`[data-fuente-n="${x.valor}"]`); if (el) el.textContent = x.total;
  })).catch(() => {});
}
montarMarco();
