// ------------------------------------------------------------
// Guía de uso: recorrido, pantallas con puntos, etiquetas y preguntas
// ------------------------------------------------------------
const $ = id => document.getElementById(id);

// Ruta rápida del encabezado
$('rutaRapida').innerHTML = [
  ['buscar', 'Busca', '#recorrido'], ['ruta', 'Sigue el paso a paso', '#pantallas'], ['ok', 'Resuelve o escala', '#etiquetas']
].map(([ic, t, h], i) => `<a href="${h}" class="rr-item"><span class="rr-ico">${icono(ic)}</span><span><small>Paso ${i + 1}</small>${t}</span></a>`)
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
    [12.3, 52.7, 'Buscador', 'Escribe el error, el aplicativo o lo que dice el usuario. No importan tildes ni mayúsculas.'],
    [8.4, 62.8, 'Búsquedas sugeridas', 'Atajos a los casos más consultados. Un clic y ves los resultados.'],
    [8.4, 77.2, 'Resumen de la información', 'Cuántos registros hay por fuente: ServiceNow, Teams y Outlook.']] },
  { id: 'resultados', tab: 'Resultados', url: '/?q=vpn', img: 'img/guia/resultados.jpg', puntos: [
    [9.3, 18.7, 'Pestañas por fuente', 'Muestra solo artículos de ServiceNow, comunicados de Teams o correos.'],
    [9.3, 27.4, 'Filtros', 'Afina por categoría o por empresa cuando hay muchos resultados.'],
    [81.6, 39.3, 'Tiempo de búsqueda', 'Cuántos resultados hay y en cuántos milisegundos se encontraron.'],
    [8.4, 49.7, 'Tarjeta del resultado', 'Título, resumen y palabras resaltadas. Haz clic para abrir la guía.'],
    [28.7, 50.3, 'Etiquetas', 'Indican si se resuelve en primer contacto, el nivel y si tiene PDF.']] },
  { id: 'detalle', tab: 'Guía del registro', url: '/registro.html', img: 'img/guia/detalle.jpg', puntos: [
    [8.4, 20.8, 'Datos clave', 'Nivel, minutos de atención, categoría, número de pasos y capturas.'],
    [10.6, 37.4, 'Diagnóstico rápido', 'Cómo lo reporta el usuario, qué preguntarle y las causas frecuentes.'],
    [62.3, 34.5, 'Documento PDF', 'La guía completa para leer, abrir en otra pestaña o descargar.'],
    [10.6, 70, 'Barra de avance', 'Muestra cuántos pasos llevas. Se completa al marcar todos.'],
    [51.7, 74.4, 'Casillas', 'Marca cada paso que realizas con el usuario para no perder el hilo.'],
    [14.8, 78.3, 'Capturas de referencia', 'Muestran dónde hacer clic. Haz clic sobre la imagen para ampliarla.']] },
  { id: 'subir', tab: 'Subir registro', url: '/subir.html', img: 'img/guia/subir.jpg', puntos: [
    [21.8, 28.2, 'Archivo PDF', 'Arrastra el documento o haz clic para elegirlo (máximo 10 MB).'],
    [21.8, 43.4, 'Título', 'Escríbelo como una pregunta o como el error que verá el usuario.'],
    [21.8, 60.7, 'Palabras clave', 'Las palabras que un compañero escribiría al buscar, separadas por comas.'],
    [21.8, 95.7, 'Guardar', 'SIGECON guarda el PDF, lee su texto y lo deja disponible para todos.']] }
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
