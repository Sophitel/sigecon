// ------------------------------------------------------------
// Guía de uso: recorrido, pantallas con puntos, etiquetas y preguntas
// ------------------------------------------------------------
const $ = id => document.getElementById(id);

// Ruta rápida del encabezado
$('rutaRapida').innerHTML = [
  ['buscar', 'Busca', '#recorrido'], ['ruta', 'Sigue el paso a paso', '#pantallas'], ['ok', 'Resuelve o escala', '#etiquetas'], ['telefono', 'Simula una llamada', '#simulador']
].map(([ic, t, h], i) => `<a href="${h}" class="rr-item"><span class="rr-ico">${icono(ic)}</span><span><small>${i < 3 ? 'Paso ' + (i + 1) : 'Ponte a prueba'}</small>${t}</span></a>`)
  .join('<span class="rr-sep">›</span>');

// 1. Recorrido de una atención
const FLUJO = [
  ['diadema', 'El usuario reporta', 'Escucha cómo describe el error: esas palabras son tu búsqueda.'],
  ['reloj', 'Pide 2 minutos en línea', '“¿Me permite dos minutos en línea mientras valido la información?”'],
  ['buscar', 'Busca en SIGECON', 'Escribe el error o el aplicativo. Los resultados aparecen mientras escribes.'],
  ['lista', 'Sigue el paso a paso', 'Marca cada paso, revisa las capturas y usa el guion sugerido.'],
  ['ok', 'Resuelve o escala', 'Si se resuelve, documenta. Si no, escala al grupo que indica la guía.']
];
$('flujo').innerHTML = FLUJO.map(([ic, t, d], i) => `
  <div class="estacion" style="--d:${i * 90}ms">
    <div class="est-ico">${icono(ic)}<span>${i + 1}</span></div>
    <h3>${t}</h3><p>${d}</p>
  </div>`).join('');

// Reloj de dos minutos (demostración acelerada)
const arco = $('arco'), largo = 2 * Math.PI * 52;
arco.style.strokeDasharray = largo; arco.style.strokeDashoffset = 0;
let temporizador = null;
$('probarReloj').addEventListener('click', () => {
  clearInterval(temporizador);
  let s = 120;
  const pintar = () => {
    $('relojTxt').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    arco.style.strokeDashoffset = largo * (1 - s / 120);
    arco.classList.toggle('alerta', s <= 30);
  };
  pintar();
  temporizador = setInterval(() => { s -= 2; if (s <= 0) { s = 0; clearInterval(temporizador); } pintar(); }, 60);
});

// 2. Pantallas con puntos explicativos (posiciones en % de la imagen)
const PANTALLAS = [
  { id: 'buscar', tab: 'Buscar', url: '/', img: 'img/guia/buscar.jpg', puntos: [
    [31.64, 45.58, 'Buscador', 'Escribe el error, el aplicativo o lo que dice el usuario. No importan tildes ni mayúsculas.'],
    [27.81, 53.66, 'Búsquedas sugeridas', 'Atajos a los casos más consultados. Un clic y ves los resultados.'],
    [24.69, 71.51, 'Indicadores', 'Registros disponibles, solución en primer contacto, niveles y tiempo promedio de atención.']] },
  { id: 'resultados', tab: 'Resultados', url: '/?q=vpn', img: 'img/guia/resultados.jpg', puntos: [
    [26.33, 23.26, 'Pestañas por fuente', 'Muestra solo artículos de ServiceNow, comunicados de Teams o correos.'],
    [26.33, 33.57, 'Filtros', 'Afina por categoría o por empresa cuando hay muchos resultados.'],
    [59.28, 45.54, 'Tiempo de búsqueda', 'Cuántos resultados hay y en cuántos milisegundos se encontraron.'],
    [25.55, 56.24, 'Tarjeta del resultado', 'Título, resumen y palabras resaltadas. Haz clic para abrir la guía.'],
    [44.73, 74.3, 'Etiquetas', 'Indican si se resuelve en primer contacto, el nivel y si tiene PDF.']] },
  { id: 'detalle', tab: 'Guía del registro', url: '/registro.html', img: 'img/guia/detalle.jpg', puntos: [
    [27.5, 20.27, 'Datos clave', 'Nivel, minutos de atención, categoría, número de pasos y capturas.'],
    [26.8, 38.24, 'Diagnóstico rápido', 'Cómo lo reporta el usuario, qué preguntarle y las causas frecuentes.'],
    [72.98, 35.77, 'Documento PDF', 'La guía completa para leer, abrir en otra pestaña o descargar.'],
    [26.8, 72.38, 'Barra de avance', 'Muestra cuántos pasos llevas. Se completa al marcar todos.'],
    [62.51, 76.18, 'Casillas', 'Marca cada paso que realizas con el usuario para no perder el hilo.'],
    [31.09, 81.05, 'Capturas de referencia', 'Muestran dónde hacer clic. Haz clic sobre la imagen para ampliarla.']] },
  { id: 'subir', tab: 'Subir registro', url: '/subir.html', img: 'img/guia/subir.jpg', puntos: [
    [27.27, 29.16, 'Archivo PDF', 'Arrastra el documento o haz clic para elegirlo (máximo 10 MB).'],
    [27.27, 43.41, 'Título', 'Escríbelo como una pregunta o como el error que verá el usuario.'],
    [27.27, 60.11, 'Palabras clave', 'Las palabras que un compañero escribiría al buscar, separadas por comas.'],
    [27.27, 94.0, 'Guardar', 'SIGECON guarda el PDF, lee su texto y lo deja disponible para todos.']] }
];

let actual = 0;
function mostrarPantalla(i) {
  actual = i;
  const p = PANTALLAS[i];
  document.querySelectorAll('.g-tab').forEach((t, j) => { t.classList.toggle('activo', j === i); t.setAttribute('aria-selected', j === i); });
  $('navUrl').textContent = 'sigecon-production.up.railway.app' + p.url;
  $('lienzo').innerHTML = `<img src="${p.img}" alt="Pantalla ${esc(p.tab)} de SIGECON">` +
    p.puntos.map(([x, y], j) => `<button class="punto" data-j="${j}" style="left:${x}%;top:${y}%" aria-label="Punto ${j + 1}">${j + 1}</button>`).join('');
  $('leyenda').innerHTML = p.puntos.map(([, , t, d], j) => `<li data-j="${j}"><span class="ley-num">${j + 1}</span><div><strong>${t}</strong><p>${d}</p></div></li>`).join('');
  $('vista').scrollTop = 0;
  document.querySelectorAll('.punto, .leyenda li').forEach(el => {
    el.addEventListener('click', () => enfocar(Number(el.dataset.j), el.classList.contains('punto') ? 'leyenda' : 'punto'));
    el.addEventListener('mouseenter', () => marcar(Number(el.dataset.j)));
  });
  marcar(0);
}
function marcar(j) {
  document.querySelectorAll('.punto').forEach(b => b.classList.toggle('activo', Number(b.dataset.j) === j));
  document.querySelectorAll('.leyenda li').forEach(l => l.classList.toggle('activo', Number(l.dataset.j) === j));
}
function enfocar(j, hacia) {
  marcar(j);
  const punto = document.querySelector(`.punto[data-j="${j}"]`), vista = $('vista');
  if (hacia === 'punto') vista.scrollTo({ top: punto.offsetTop - vista.clientHeight / 2, behavior: 'smooth' });
  punto.classList.remove('pulso'); void punto.offsetWidth; punto.classList.add('pulso');
}
$('tabs').innerHTML = PANTALLAS.map((p, i) => `<button class="g-tab" role="tab" data-i="${i}">${p.tab}</button>`).join('');
document.querySelectorAll('.g-tab').forEach(t => t.addEventListener('click', () => mostrarPantalla(Number(t.dataset.i))));
mostrarPantalla(0);

// 3. Etiquetas
const ETIQUETAS = [
  ['<span class="insignia ServiceNow">ServiceNow</span>', 'Artículo de conocimiento', 'Procedimiento oficial publicado en la base de conocimiento.'],
  ['<span class="insignia Teams">Teams</span>', 'Comunicado', 'Lineamiento o novedad compartida por la coordinación.'],
  ['<span class="insignia Outlook">Outlook</span>', 'Correo', 'Comunicado por correo, en especial de la plataforma comercial.'],
  ['<span class="insignia pc">Primer contacto</span>', 'Lo resuelves tú', 'Sigue los pasos con el usuario y documenta la solución.'],
  ['<span class="insignia esc">Escalamiento</span>', 'Se escala', 'Registra el caso con evidencias y escálalo al grupo indicado.'],
  ['<span class="insignia nivel-Básico">Básico</span> <span class="insignia nivel-Intermedio">Intermedio</span> <span class="insignia nivel-Avanzado">Avanzado</span>', 'Nivel', 'Qué tan técnico es el procedimiento.'],
  ['<span class="insignia pdf">PDF</span>', 'Documento adjunto', 'El registro tiene la guía completa en PDF.'],
  ['<span class="insignia suave">Coincide en el PDF</span>', 'Encontrado dentro del documento', 'La palabra que buscaste aparece en el texto del PDF.']
];
$('etiquetasGrid').innerHTML = ETIQUETAS.map(([b, t, d]) => `<div class="etq-card"><div class="etq-muestra">${b}</div><strong>${t}</strong><p>${d}</p></div>`).join('');

// 4. Consejos de búsqueda
const CONSEJOS = [
  ['rayo', 'Usa las palabras del usuario', 'Si dice “se queda en 48 %”, búscalo así.', ['vpn 48', 'buzón lleno', 'sesión expirada']],
  ['monitor', 'Nombra el aplicativo', 'El nombre del sistema reduce los resultados al instante.', ['starbranch', 'monitor plus', 'adminfo']],
  ['alerta', 'Busca el código del error', 'Los códigos y números también se encuentran, incluso dentro del PDF.', ['-455', 'error certificado', 'biometría']]
];
$('consejosGrid').innerHTML = CONSEJOS.map(([ic, t, d, ej]) => `
  <div class="consejo"><div class="consejo-ico">${icono(ic)}</div><h3>${t}</h3><p>${d}</p>
    <div class="ejemplos">${ej.map(e => `<a href="index.html?q=${encodeURIComponent(e)}">${icono('buscar')} ${esc(e)}</a>`).join('')}</div></div>`).join('') +
  `<div class="consejo nota"><div class="consejo-ico">${icono('apoyo')}</div><h3>¿Sin resultados?</h3><p>Usa menos palabras, prueba un sinónimo o quita los filtros con “Limpiar búsqueda”.</p></div>`;

// 5. Subir en 4 pasos
const SUBIR = [
  ['buscar', 'Verifica que no exista', 'Búscalo primero para no duplicarlo.'],
  ['archivo', 'Adjunta el PDF', 'Arrástralo al recuadro. Máximo 10 MB.'],
  ['etiqueta', 'Completa los datos', 'Título, fuente, categoría y palabras clave.'],
  ['ok', 'Guarda', 'Queda disponible para todo el equipo al instante.']
];
$('pasosSubir').innerHTML = SUBIR.map(([ic, t, d], i) => `<div class="ps"><div class="ps-ico">${icono(ic)}</div><span class="ps-n">Paso ${i + 1}</span><h3>${t}</h3><p>${d}</p></div>`).join('') +
  `<a class="boton ps-boton" href="subir.html">Subir un registro →</a>`;

// 6. Preguntas frecuentes
const FAQ = [
  ['¿Se puede buscar dentro de los PDF?', 'Sí. Al subir un documento, SIGECON lee su texto. Si la palabra aparece dentro del PDF, el resultado muestra la etiqueta “Coincide en el PDF”.'],
  ['¿Las casillas del paso a paso se guardan?', 'Se guardan solo en tu navegador, para que no pierdas el avance si recargas la página. Con el botón “Reiniciar” vuelves a empezar con el siguiente usuario.'],
  ['¿Cuándo debo escalar un caso?', 'Cuando la guía indica “Requiere escalamiento” o cuando seguiste todos los pasos y el caso persiste. Escala al grupo que aparece en el recuadro azul, con las evidencias de “Qué registrar en el caso”.'],
  ['¿Qué pasa si se cumplen los dos minutos y no encontré la solución?', 'Retoma al usuario, infórmale que continúas validando y, si es necesario, escala el caso con la información que ya recogiste.'],
  ['¿Qué hago si el PDF es una imagen escaneada?', 'SIGECON no puede leer el texto de una imagen. En ese caso escribe buenas palabras clave y una descripción completa para que el registro se encuentre.'],
  ['¿Las capturas son de la plataforma real?', 'Son capturas de referencia: muestran dónde está cada opción. Los datos que aparecen son de prueba.']
];
$('faq').innerHTML = FAQ.map(([p, r]) => `<details><summary>${p}<span class="faq-mas">+</span></summary><p>${r}</p></details>`).join('');

// ------------------------------------------------------------
// Simulador de llamada: encontrar el registro en dos minutos
// ------------------------------------------------------------
const CASOS = [
  { quien: 'Asesora · Oficina 0457', texto: 'Hola, estoy por fuera y la VPN se me queda en 48 % y después sale un error -455.', codigos: ['SN-017'], pista: 'Prueba con el número del error.' },
  { quien: 'Subgerente · Oficina 0212', texto: 'Tengo varios correos en la Bandeja de salida y abajo en Outlook dice “Trabajando sin conexión”.', codigos: ['SN-010', 'SN-001'], pista: 'Busca “sin conexión”.' },
  { quien: 'Asesor comercial · Oficina 0388', texto: 'Estaba registrando un depósito y StarBranch me sacó, dice que la sesión expiró.', codigos: ['OL-002'], pista: 'Busca “sesión expirada”.' },
  { quien: 'Directora · Oficina 0130', texto: 'Me salió un aviso de que el buzón está lleno y ya no puedo enviar correos.', codigos: ['SN-011'], pista: 'Busca “buzón lleno”.' },
  { quien: 'Analista · Sede administrativa', texto: 'Abro Teams y se queda en blanco, no carga nada.', codigos: ['TM-014'], pista: 'Busca “teams blanco”.' },
  { quien: 'Asesora · Oficina 0521', texto: 'Voy a validar a un cliente en la biometría y me dice que no detecta la cámara.', codigos: ['OL-007'], pista: 'Busca “biometría cámara”.' },
  { quien: 'Gerente · Oficina 0074', texto: 'Desde la semana pasada ya no me llegan las alertas de fraude al WhatsApp.', codigos: ['SN-014', 'OL-010'], pista: 'El aplicativo es Monitor Plus.' },
  { quien: 'Cajero principal · Oficina 0305', texto: 'Voy a hacer el cierre del día y no me deja generar el reporte, sale un error.', codigos: ['OL-014'], pista: 'Busca “reporte cierre”.' },
  { quien: 'Asesor · Oficina 0619', texto: 'Necesito imprimir un certificado bancario para un cliente y no sale por la impresora.', codigos: ['OL-013'], pista: 'Busca “certificado imprimir”.' },
  { quien: 'Asesora nueva · Oficina 0457', texto: 'Me piden un código de token para la VPN y no sé cómo instalar la aplicación en el celular.', codigos: ['SN-016'], pista: 'Busca “token”.' }
];
const sim = {
  el: $('simulador'), arco: $('simArco'), L: 2 * Math.PI * 54, reloj: null, restante: 120, caso: null, inicio: 0,
  atendidas: 0, mejor: null, usados: []
};
$('simIconoTel').innerHTML = icono('telefono');
$('simLupa').innerHTML = icono('buscar');
sim.arco.style.strokeDasharray = sim.L;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function simEstado(e) { sim.el.dataset.estado = e; }
function simPintarReloj() {
  $('simTiempo').textContent = mmss(sim.restante);
  sim.arco.style.strokeDashoffset = sim.L * (1 - sim.restante / 120);
  sim.arco.classList.toggle('alerta', sim.restante <= 30);
}
function simNuevoCaso() {
  if (sim.usados.length === CASOS.length) sim.usados = [];
  const libres = CASOS.filter(c => !sim.usados.includes(c));
  sim.caso = libres[Math.floor(Math.random() * libres.length)];
  sim.usados.push(sim.caso);
  $('simQuien').textContent = sim.caso.quien;
}
function simContestar() {
  if (sim.el.dataset.estado === 'activa') return simColgar();
  clearInterval(sim.reloj);
  if (!sim.caso || sim.el.dataset.estado !== 'espera') simNuevoCaso();
  simEstado('activa');
  $('simEstado').textContent = 'En llamada';
  $('simContestar').textContent = 'Colgar';
  $('simCaso').innerHTML = `<small>El usuario dice</small>“${esc(sim.caso.texto)}”`;
  $('simFinal').className = 'sim-final';
  $('simAviso').textContent = '';
  $('simResultados').innerHTML = '';
  const input = $('simConsulta');
  input.disabled = false; input.value = ''; input.focus();
  sim.restante = 120; sim.inicio = Date.now(); simPintarReloj();
  sim.reloj = setInterval(() => {
    sim.restante = Math.max(0, 120 - Math.floor((Date.now() - sim.inicio) / 1000));
    simPintarReloj();
    if (sim.restante === 90 || sim.restante === 45) { $('simAviso').className = 'sim-aviso pista'; $('simAviso').textContent = 'Pista: ' + sim.caso.pista; }
    if (sim.restante === 0) simTerminar(false);
  }, 250);
}
function simColgar() {
  clearInterval(sim.reloj);
  simEstado('espera'); simNuevoCaso();
  $('simEstado').textContent = 'Llamada entrante';
  $('simContestar').textContent = 'Contestar llamada';
  $('simConsulta').disabled = true;
  $('simCaso').textContent = 'Presiona “Contestar llamada” para escuchar el caso del usuario.';
  $('simResultados').innerHTML = ''; $('simAviso').textContent = '';
  sim.restante = 120; simPintarReloj();
}
let simPausa;
$('simConsulta').addEventListener('input', () => {
  clearTimeout(simPausa);
  simPausa = setTimeout(async () => {
    const q = $('simConsulta').value.trim();
    if (!q) { $('simResultados').innerHTML = ''; return; }
    const datos = await api('/api/registros?q=' + encodeURIComponent(q));
    $('simResultados').innerHTML = datos.resultados.slice(0, 5).map(r =>
      `<button class="sim-res" data-codigo="${esc(r.codigo)}" data-id="${r.id}"><span class="codigo">${esc(r.codigo)}</span><span>${resaltar(r.titulo, q)}</span></button>`).join('')
      || '<div class="sim-aviso">Sin resultados. Prueba con otras palabras.</div>';
    document.querySelectorAll('.sim-res').forEach(b => b.addEventListener('click', () => simElegir(b)));
  }, 220);
});
function simElegir(b) {
  if (sim.el.dataset.estado !== 'activa') return;
  if (sim.caso.codigos.includes(b.dataset.codigo)) return simTerminar(true, b.dataset.id);
  b.classList.remove('mal'); void b.offsetWidth; b.classList.add('mal');
  $('simAviso').className = 'sim-aviso';
  $('simAviso').textContent = 'Ese registro no corresponde a este caso. Lee de nuevo lo que dice el usuario.';
}
const estrella = (llena, i) => `<svg viewBox="0 0 24 24" style="animation-delay:${.15 + i * .12}s"><path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2 6.4 20.2l1.1-6.3-4.6-4.4 6.3-.9z" fill="${llena ? 'url(#gEst)' : 'rgba(255,255,255,.12)'}"/></svg>`;
function simTerminar(exito, id) {
  clearInterval(sim.reloj);
  simEstado('fin');
  $('simConsulta').disabled = true;
  $('simEstado').textContent = exito ? 'Caso resuelto' : 'Tiempo cumplido';
  $('simContestar').textContent = 'Siguiente llamada';
  const usado = 120 - sim.restante;
  const final = $('simFinal');
  if (exito) {
    sim.atendidas++;
    if (sim.mejor === null || usado < sim.mejor) sim.mejor = usado;
    $('simAtendidas').textContent = sim.atendidas;
    $('simMejor').textContent = mmss(sim.mejor);
    const n = usado <= 30 ? 3 : usado <= 75 ? 2 : 1;
    const confeti = Array.from({ length: 36 }, (_, i) => `<i class="confeti" style="left:${Math.random() * 100}%;background:${['#7fd8ff', '#a98bff', '#5b4fe9', '#5ef0b2', '#ffffff'][i % 5]};--d:${1.4 + Math.random() * 1.4}s;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * .4}s"></i>`).join('');
    final.innerHTML = `${confeti}<div class="sello">${icono('ok')}</div><h3>¡Lo encontraste en ${mmss(usado)}!</h3>
      <svg width="0" height="0"><defs><linearGradient id="gEst" x1="0" x2="1"><stop offset="0" stop-color="#7fd8ff"/><stop offset="1" stop-color="#c3a8ff"/></linearGradient></defs></svg>
      <div class="estrellas">${[0, 1, 2].map(i => estrella(i < n, i)).join('')}</div>
      <p>${n === 3 ? 'Excelente: te sobró tiempo para seguir el paso a paso con el usuario.' : n === 2 ? 'Muy bien: encontraste la solución dentro de los dos minutos.' : 'Lo lograste. Con palabras más precisas lo encontrarás aún más rápido.'}</p>
      <div class="acciones"><a class="boton" href="registro.html?id=${id}">Abrir la guía del registro</a><button class="boton secundario" id="simOtra">Siguiente llamada</button></div>`;
  } else {
    final.innerHTML = `<div class="sello tarde">${icono('reloj')}</div><h3>Se cumplieron los dos minutos</h3>
      <p>Retoma al usuario y cuéntale que sigues validando. El registro correcto era <strong>${esc(sim.caso.codigos[0])}</strong>. ${esc(sim.caso.pista)}</p>
      <div class="acciones"><button class="boton" id="simOtra">Intentar otra llamada</button></div>`;
  }
  final.classList.add('visible');
  $('simOtra').addEventListener('click', simColgar);
}
$('simContestar').addEventListener('click', () => sim.el.dataset.estado === 'fin' ? simColgar() : simContestar());
simNuevoCaso(); simPintarReloj();
