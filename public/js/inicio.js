// ------------------------------------------------------------
// Página de inicio: bienvenida, indicadores, registros y ranking
// ------------------------------------------------------------
const $ = id => document.getElementById(id);
const consulta = $('consulta');
const filtroCategoria = $('filtroCategoria');
const filtroEmpresa = $('filtroEmpresa');
let fuenteActiva = '';
let totalRegistros = 0;
const POR_PAGINA = 12;
let ultimos = [], mostrados = POR_PAGINA;

$('iconoBuscar').outerHTML = ICONO_BUSCAR;

// Saludo según la hora del día
const hora = new Date().getHours();
$('saludo').textContent = hora < 12 ? 'Buenos días, equipo' : hora < 19 ? 'Buenas tardes, equipo' : 'Buenas noches, equipo';

// Órbita decorativa con las tres fuentes alrededor del logo
$('orbita').innerHTML = `
  <div class="anillo" style="--i:18px;--t:38s"><span class="nodo" style="--c:${colorFuente('ServiceNow')}">${iconoFuente('ServiceNow')}</span></div>
  <div class="anillo" style="--i:52px;--t:28s;transform:rotate(120deg)"><span class="nodo" style="--c:${colorFuente('Teams')}">${iconoFuente('Teams')}</span></div>
  <div class="anillo" style="--i:80px;--t:22s;transform:rotate(240deg)"><span class="nodo" style="--c:${colorFuente('Outlook')}">${iconoFuente('Outlook')}</span></div>
  <div class="nucleo">${logoSIGECON(64)}</div>
  <div class="dato d1"><b id="datoTotal">0</b>registros</div>
  <div class="dato d2"><b id="datoPC">0 %</b>en primer contacto</div>`;

// Anima un número de 0 hasta su valor final
function contar(el, valor, sufijo = '') {
  const inicio = performance.now(), duracion = 1100;
  const paso = ahora => {
    const p = Math.min(1, (ahora - inicio) / duracion);
    el.textContent = Math.round(valor * (1 - Math.pow(1 - p, 3))) + sufijo;
    if (p < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

// Mini gráficas en SVG
const gradiente = id => `<defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#45b8f5"/></linearGradient></defs>`;
function barras(valores) {
  const max = Math.max(1, ...valores), w = 96 / valores.length;
  return `<svg class="grafica" viewBox="0 0 96 40">${gradiente('gb')}${valores.map((v, i) =>
    `<rect x="${i * w + 2}" y="${40 - Math.max(3, v / max * 38)}" width="${w - 4}" height="${Math.max(3, v / max * 38)}" rx="2.5" fill="url(#gb)" opacity="${.45 + .55 * v / max}"/>`).join('')}</svg>`;
}
function anillo(pct) {
  const L = 2 * Math.PI * 16;
  return `<svg class="grafica" viewBox="0 0 96 40">${gradiente('ga')}<g transform="translate(76 20)"><circle r="16" fill="none" stroke="#efecfa" stroke-width="6"/>
    <circle r="16" fill="none" stroke="url(#ga)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - pct)}" transform="rotate(-90)"/></g></svg>`;
}
function onda(valores) {
  const max = Math.max(1, ...valores), n = valores.length - 1;
  const pts = valores.map((v, i) => [i / n * 96, 36 - v / max * 30]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return `<svg class="grafica" viewBox="0 0 96 40">${gradiente('go')}<path d="${d} L96 40 L0 40Z" fill="url(#go)" opacity=".14"/><path d="${d}" fill="none" stroke="url(#go)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// 1. Indicadores, pestañas, ranking y filtros
async function cargarTablero() {
  const [f, todos] = await Promise.all([api('/api/filtros'), api('/api/registros')]);
  totalRegistros = f.total;
  const lista = todos.resultados;
  const pc = lista.filter(r => r.primer_contacto === 1).length;
  const pctPC = lista.length ? pc / lista.length : 0;
  const niveles = ['Básico', 'Intermedio', 'Avanzado'].map(n => lista.filter(r => r.nivel === n).length);
  const tiempos = lista.map(r => Number(r.tiempo_estimado) || 0).filter(Boolean);
  const promedio = tiempos.length ? tiempos.reduce((a, b) => a + b, 0) / tiempos.length : 0;
  const porFuente = Object.fromEntries(f.fuentes.map(x => [x.valor, x.total]));
  const histTiempo = [2, 3, 4, 5, 6, 7, 8, 10].map(m => tiempos.filter(t => t === m).length);

  $('kpis').innerHTML = [
    { ic: 'capas', t: 'Registros disponibles', n: f.total, suf: '', sub: `${porFuente.ServiceNow || 0} ServiceNow · ${porFuente.Teams || 0} Teams · ${porFuente.Outlook || 0} Outlook`, g: barras([porFuente.ServiceNow || 0, porFuente.Teams || 0, porFuente.Outlook || 0]) },
    { ic: 'ok', t: 'Solución en primer contacto', n: Math.round(pctPC * 100), suf: '%', sub: `<b>${pc}</b> de ${lista.length} casos sin escalar`, g: anillo(pctPC) },
    { ic: 'nivel', t: 'Procedimientos de nivel básico', n: niveles[0], suf: '', sub: `${niveles[1]} intermedios · ${niveles[2]} avanzados`, g: barras(niveles) },
    { ic: 'reloj', t: 'Atención promedio', n: Math.round(promedio * 10) / 10, suf: ' min', sub: 'Tiempo estimado por caso', g: onda(histTiempo) }
  ].map(k => `<div class="kpi"><div class="kpi-cab"><span class="ico">${icono(k.ic)}</span>${k.t}</div>
      <div class="kpi-cuerpo"><div class="numero" data-n="${k.n}" data-suf="${k.suf}">0</div>${k.g}</div><div class="sub">${k.sub}</div></div>`).join('');
  document.querySelectorAll('.kpi .numero').forEach(el => {
    const n = Number(el.dataset.n);
    if (Number.isInteger(n)) contar(el, n, el.dataset.suf); else el.textContent = String(n).replace('.', ',') + el.dataset.suf;
  });
  contar($('datoTotal'), f.total);
  contar($('datoPC'), Math.round(pctPC * 100), ' %');

  // Pestañas por fuente
  const pestanas = [{ valor: '', nombre: 'Todas', total: f.total, color: '#17113f' },
    ...f.fuentes.map(x => ({ valor: x.valor, nombre: (FUENTES[x.valor] || FUENTES.Otra).nombre, total: x.total, color: colorFuente(x.valor) }))];
  $('pestanas').innerHTML = pestanas.map(p => `
    <button class="pestana" data-fuente="${esc(p.valor)}"><span class="pt-f" style="background:${p.color}"></span>${esc(p.nombre)}<span class="cuenta">${p.total}</span></button>`).join('');
  document.querySelectorAll('.pestana').forEach(b => b.addEventListener('click', () => { fuenteActiva = b.dataset.fuente; buscar(); }));

  // Ranking de categorías
  const maximo = Math.max(1, ...f.categorias.map(c => c.total));
  $('ranking').innerHTML = f.categorias.slice(0, 7).map((c, i) => {
    const [ic, color] = infoCategoria(c.valor);
    return `<li data-categoria="${esc(c.valor)}" style="--c:${color}"><span class="pos">${i + 1}</span><span class="tile">${ic}</span>
      <div><div class="nom">${esc(c.valor)}</div><div class="barra"><i data-w="${Math.round(c.total / maximo * 100)}"></i></div></div>
      <span class="pill">${c.total}</span></li>`;
  }).join('');
  setTimeout(() => document.querySelectorAll('.ranking .barra i').forEach(b => b.style.width = b.dataset.w + '%'), 150);
  document.querySelectorAll('.ranking li').forEach(li => li.addEventListener('click', () => {
    filtroCategoria.value = filtroCategoria.value === li.dataset.categoria ? '' : li.dataset.categoria;
    buscar();
    $('ancla-resultados').scrollIntoView({ behavior: 'smooth' });
  }));

  // Más consultados (visitas registradas en ServiceNow)
  const top = lista.filter(r => Number(r.visualizaciones) > 0).sort((a, b) => b.visualizaciones - a.visualizaciones).slice(0, 5);
  $('consultados').innerHTML = top.length ? top.map((r, i) => `
    <li><a href="registro.html?id=${r.id}"><span class="num">${i + 1}</span><span class="nombre">${esc(r.titulo)}</span>
      <span class="vistas">${icono('ojo')} ${Number(r.visualizaciones).toLocaleString('es-CO')}</span></a></li>`).join('')
    : '<li class="vacio" style="padding:20px">Aún no hay datos de visitas.</li>';

  // Listas desplegables
  const llenar = (select, items) => items.forEach(item =>
    select.insertAdjacentHTML('beforeend', `<option value="${esc(item.valor)}">${esc(item.valor)} (${item.total})</option>`));
  llenar(filtroCategoria, f.categorias);
  llenar(filtroEmpresa, f.empresas);
}

// 2. Busca en la API y muestra los resultados
async function buscar() {
  const parametros = new URLSearchParams({
    q: consulta.value.trim(), fuente: fuenteActiva, categoria: filtroCategoria.value, empresa: filtroEmpresa.value
  });
  history.replaceState(null, '', '?' + parametros.toString());

  const inicio = performance.now();
  const datos = await api('/api/registros?' + parametros);
  const ms = Math.max(1, Math.round(performance.now() - inicio));

  document.querySelectorAll('.pestana').forEach(b => b.classList.toggle('activo', b.dataset.fuente === fuenteActiva));
  document.querySelectorAll('.ranking li').forEach(li => li.classList.toggle('activo', li.dataset.categoria === filtroCategoria.value));

  const hayFiltro = parametros.get('q') || fuenteActiva || filtroCategoria.value || filtroEmpresa.value;
  $('tituloResultados').textContent = hayFiltro ? 'Resultados de la búsqueda' : 'Todos los registros';
  $('cuentaResultados').textContent = `${datos.total} ${datos.total === 1 ? 'registro' : 'registros'}`;
  $('tiempo').innerHTML = `${icono('rayo')} Encontrados en <strong>${ms} ms</strong>`;

  if (!totalRegistros) {
    $('resultados').innerHTML = `<div class="vacio"><div class="grande">${icono('bandeja')}</div><strong>Aún no hay registros en SIGECON</strong>
      Cuando se carguen los artículos, comunicados y correos, aparecerán aquí.<br><br><a class="boton" href="subir.html">Subir el primer registro</a></div>`;
    return;
  }
  if (!datos.total) {
    $('resultados').innerHTML = `<div class="vacio"><div class="grande">${icono('buscar')}</div><strong>No se encontraron resultados</strong>
      Intenta con otras palabras, un sinónimo o quita algunos filtros.</div>`;
    return;
  }

  ultimos = datos.resultados; mostrados = POR_PAGINA;
  pintarResultados();
}

function pintarResultados() {
  const q = consulta.value;
  const visibles = ultimos.slice(0, mostrados);
  $('resultados').innerHTML = visibles.map((r, i) => `
    <a class="resultado" style="--c:${colorFuente(r.fuente)};animation-delay:${Math.min(i % POR_PAGINA, 12) * 30}ms" href="registro.html?id=${r.id}&q=${encodeURIComponent(q)}">
      <span class="tile">${iconoFuente(r.fuente)}</span>
      <div>
        <h3>${resaltar(r.titulo, q)}</h3>
        <div class="ruta"><span class="codigo">${esc(r.codigo)}</span> · ${esc(r.categoria)}${r.subcategoria ? ' › ' + esc(r.subcategoria) : ''}</div>
        ${q && r.descripcion ? `<p>${resaltar(r.descripcion, q)}</p>` : ''}
        <div class="fila-insignias">
          <span class="insignia ${esc(r.fuente)}">${esc(r.fuente)}</span>
          ${r.nivel ? `<span class="insignia nivel-${esc(r.nivel)}">${esc(r.nivel)}</span>` : ''}
          ${r.primer_contacto === 1 ? '<span class="insignia pc">Primer contacto</span>' : r.primer_contacto === 0 ? '<span class="insignia esc">Escalamiento</span>' : ''}
          ${r.archivo_pdf ? '<span class="insignia pdf">PDF</span>' : ''}
          ${r.coincide_en_pdf ? '<span class="insignia suave">Coincide en el PDF</span>' : ''}
        </div>
      </div>
      <div class="meta">${r.tiempo_estimado ? `${icono('reloj')} ${r.tiempo_estimado} min` : ''}<span class="flecha">${icono('flecha')}</span></div>
    </a>`).join('') + (ultimos.length > mostrados
      ? `<button class="ver-mas" id="verMas">Ver ${Math.min(POR_PAGINA, ultimos.length - mostrados)} registros más <span>${mostrados} de ${ultimos.length}</span></button>` : '');
  const vm = $('verMas');
  if (vm) vm.addEventListener('click', () => { mostrados += POR_PAGINA; pintarResultados(); });
}

// 3. Eventos
let pausa;
consulta.addEventListener('input', () => { clearTimeout(pausa); pausa = setTimeout(buscar, 250); });
$('formBuscar').addEventListener('submit', e => { e.preventDefault(); buscar(); $('ancla-resultados').scrollIntoView({ behavior: 'smooth' }); });
[filtroCategoria, filtroEmpresa].forEach(s => s.addEventListener('change', buscar));
$('limpiar').addEventListener('click', () => {
  consulta.value = ''; fuenteActiva = ''; filtroCategoria.value = ''; filtroEmpresa.value = ''; buscar();
});
document.querySelectorAll('#sugerencias button').forEach(b => b.addEventListener('click', () => {
  consulta.value = b.textContent; buscar(); $('ancla-resultados').scrollIntoView({ behavior: 'smooth' });
}));

// 4. Al abrir la página: recupera la búsqueda anterior (si la hay) y busca
(async () => {
  await cargarTablero();
  const p = new URLSearchParams(location.search);
  consulta.value = p.get('q') || '';
  fuenteActiva = p.get('fuente') || '';
  filtroCategoria.value = p.get('categoria') || '';
  filtroEmpresa.value = p.get('empresa') || '';
  await buscar();
  if (p.get('q') || p.get('fuente') || p.get('categoria')) $('ancla-resultados').scrollIntoView();
})();
