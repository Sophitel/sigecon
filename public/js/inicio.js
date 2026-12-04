// ------------------------------------------------------------
// Página de inicio: buscador, estadísticas, categorías y resultados
// ------------------------------------------------------------
const $ = id => document.getElementById(id);
const consulta = $('consulta');
const filtroCategoria = $('filtroCategoria');
const filtroEmpresa = $('filtroEmpresa');
let fuenteActiva = '';
let totalRegistros = 0;

$('iconoBuscar').outerHTML = ICONO_BUSCAR;

// Anima un número de 0 hasta su valor final
function contar(el, valor) {
  const inicio = performance.now(), duracion = 900;
  const paso = ahora => {
    const p = Math.min(1, (ahora - inicio) / duracion);
    el.textContent = Math.round(valor * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

// 1. Carga estadísticas, pestañas, categorías y filtros
async function cargarFiltros() {
  const f = await api('/api/filtros');
  totalRegistros = f.total;
  const porFuente = Object.fromEntries(f.fuentes.map(x => [x.valor, x.total]));

  // Tarjetas de estadísticas
  const tarjetas = [
    { n: f.total, t: 'Registros disponibles', i: '🗂️', c: 'linear-gradient(135deg,#2563eb,#6d5ce8)' },
    { n: porFuente.ServiceNow || 0, t: FUENTES.ServiceNow.texto, i: FUENTES.ServiceNow.icono, c: FUENTES.ServiceNow.color },
    { n: porFuente.Teams || 0, t: FUENTES.Teams.texto, i: FUENTES.Teams.icono, c: FUENTES.Teams.color },
    { n: porFuente.Outlook || 0, t: FUENTES.Outlook.texto, i: FUENTES.Outlook.icono, c: FUENTES.Outlook.color }
  ];
  $('estadisticas').innerHTML = tarjetas.map(x => `
    <div class="estadistica"><div class="ico" style="background:${x.c}">${x.i}</div>
      <div><div class="numero" data-valor="${x.n}">0</div><div class="leyenda">${x.t}</div></div></div>`).join('');
  document.querySelectorAll('.estadistica .numero').forEach(el => contar(el, Number(el.dataset.valor)));

  // Pestañas por fuente
  const pestanas = [{ valor: '', nombre: 'Todas', total: f.total, color: '#0f1f3d' },
    ...f.fuentes.map(x => ({ valor: x.valor, nombre: (FUENTES[x.valor] || FUENTES.Otra).nombre, total: x.total, color: colorFuente(x.valor) }))];
  $('pestanas').innerHTML = pestanas.map(p => `
    <button class="pestana" data-fuente="${esc(p.valor)}"><span class="punto" style="background:${p.color}"></span>${esc(p.nombre)}<span class="cuenta">${p.total}</span></button>`).join('');
  document.querySelectorAll('.pestana').forEach(b => b.addEventListener('click', () => { fuenteActiva = b.dataset.fuente; buscar(); }));

  // Tarjetas de categorías
  const maximo = Math.max(1, ...f.categorias.map(c => c.total));
  $('categorias').innerHTML = f.categorias.map(c => {
    const [icono, color] = infoCategoria(c.valor);
    return `<button class="cat" data-categoria="${esc(c.valor)}">
      <div class="ico" style="background:${color}18;color:${color}">${icono}</div>
      <strong>${esc(c.valor)}</strong><small>${c.total} ${c.total === 1 ? 'registro' : 'registros'}</small>
      <div class="barra" style="background:${color};width:${Math.round(c.total / maximo * 100)}%"></div></button>`;
  }).join('');
  document.querySelectorAll('.cat').forEach(b => b.addEventListener('click', () => {
    filtroCategoria.value = filtroCategoria.value === b.dataset.categoria ? '' : b.dataset.categoria;
    buscar();
    $('ancla-resultados').scrollIntoView({ behavior: 'smooth' });
  }));

  // Listas desplegables
  const llenar = (select, lista) => lista.forEach(item =>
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
  document.querySelectorAll('.cat').forEach(b => b.classList.toggle('activo', b.dataset.categoria === filtroCategoria.value));

  const hayFiltro = parametros.get('q') || fuenteActiva || filtroCategoria.value || filtroEmpresa.value;
  $('tituloResultados').textContent = hayFiltro ? `${datos.total} resultado${datos.total === 1 ? '' : 's'}` : 'Todos los registros';
  $('tiempo').innerHTML = `⚡ Búsqueda realizada en <strong>${ms} ms</strong>`;

  if (!totalRegistros) {
    $('resultados').innerHTML = `<div class="vacio"><div class="grande">📭</div><strong>Aún no hay registros en SIGECON</strong>
      Cuando se carguen los artículos, comunicados y correos, aparecerán aquí.<br><br><a class="boton" href="subir.html">Subir el primer registro</a></div>`;
    return;
  }
  if (!datos.total) {
    $('resultados').innerHTML = `<div class="vacio"><div class="grande">🔎</div><strong>No se encontraron resultados</strong>
      Intenta con otras palabras clave o quita algunos filtros.</div>`;
    return;
  }

  const q = consulta.value;
  $('resultados').innerHTML = datos.resultados.map((r, i) => `
    <a class="resultado" style="--c:${colorFuente(r.fuente)};animation-delay:${Math.min(i, 12) * 35}ms" href="registro.html?id=${r.id}&q=${encodeURIComponent(q)}">
      <div class="fila-insignias">
        <span class="insignia ${esc(r.fuente)}">${(FUENTES[r.fuente] || FUENTES.Otra).icono} ${esc(r.fuente)}</span>
        <span class="codigo">${esc(r.codigo)}</span>
        ${r.nivel ? `<span class="insignia nivel-${esc(r.nivel)}">${esc(r.nivel)}</span>` : ''}
        ${r.primer_contacto === 1 ? '<span class="insignia pc">✅ Primer contacto</span>' : r.primer_contacto === 0 ? '<span class="insignia esc">↗ Escalamiento</span>' : ''}
        ${r.archivo_pdf ? '<span class="insignia pdf">PDF</span>' : ''}
        ${r.coincide_en_pdf ? '<span class="insignia suave">🔍 En el PDF</span>' : ''}
      </div>
      <h3>${resaltar(r.titulo, q)}</h3>
      <div class="ruta">${infoCategoria(r.categoria)[0]} ${esc(r.categoria)}${r.subcategoria ? ' › ' + esc(r.subcategoria) : ''}</div>
      ${r.descripcion ? `<p>${resaltar(r.descripcion, q)}</p>` : ''}
      <div class="pie-card">
        <div class="etiquetas">${(r.palabras_clave || '').split(',').map(p => p.trim()).filter(Boolean).slice(0, 4)
          .map(p => `<span class="etiqueta">${resaltar(p, q)}</span>`).join('')}</div>
        <span class="ver">${r.tiempo_estimado ? `⏱ ${r.tiempo_estimado} min · ` : ''}Ver guía →</span>
      </div>
    </a>`).join('');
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
  await cargarFiltros();
  const p = new URLSearchParams(location.search);
  consulta.value = p.get('q') || '';
  fuenteActiva = p.get('fuente') || '';
  filtroCategoria.value = p.get('categoria') || '';
  filtroEmpresa.value = p.get('empresa') || '';
  buscar();
})();
