// ------------------------------------------------------------
// Detalle de un registro: guía interactiva paso a paso y visor del PDF
// ------------------------------------------------------------
const parametros = new URLSearchParams(location.search);
const id = parametros.get('id');
const q = parametros.get('q') || '';

const bloque = (titulo, texto) => texto
  ? `<div class="bloque"><h3>${titulo}</h3><p>${resaltar(texto, q)}</p></div>` : '';
const dato = (etiqueta, valor) => valor || valor === 0
  ? `<div><dt>${etiqueta}</dt><dd>${esc(valor)}</dd></div>` : '';

(async () => {
  const contenido = document.getElementById('contenido');
  try {
    const r = await api('/api/registros/' + encodeURIComponent(id));
    document.title = `SIGECON | ${r.codigo}`;
    const color = colorFuente(r.fuente);
    const fuente = FUENTES[r.fuente] || FUENTES.Otra;
    const [iconoCat] = infoCategoria(r.categoria);
    const pasos = Array.isArray(r.pasos) ? r.pasos : [];
    const volver = q ? 'index.html?q=' + encodeURIComponent(q) : 'index.html';

    const titulos = {
      ServiceNow: ['¿Cuándo aplica?', 'Solución'],
      Teams: ['¿Cuándo aplica?', 'Qué deben hacer'],
      Outlook: ['¿Cuándo aplica?', 'Qué deben hacer']
    }[r.fuente] || ['Descripción', 'Qué deben hacer'];

    contenido.innerHTML = `
      <section class="detalle-hero" style="--c:${color}">
        <div class="burbuja b1"></div>
        <div class="contenedor">
          <a class="volver" id="volver" href="${volver}">← Volver a los resultados</a>
          <div class="fila-insignias">
            <span class="insignia ${esc(r.fuente)}" style="background:rgba(255,255,255,.18)">${fuente.icono} ${esc(r.fuente)}</span>
            <span class="codigo" style="color:#dbe5f7">${esc(r.codigo)} · ${esc(r.tipo || '')}</span>
          </div>
          <h1>${resaltar(r.titulo, q)}</h1>
          <div class="chips">
            ${r.nivel ? `<span class="chip">🎯 Nivel ${esc(r.nivel)}</span>` : ''}
            ${r.tiempo_estimado ? `<span class="chip">⏱ ${r.tiempo_estimado} min de atención</span>` : ''}
            <span class="chip">${iconoCat} ${esc(r.categoria)}${r.subcategoria ? ' › ' + esc(r.subcategoria) : ''}</span>
            ${pasos.length ? `<span class="chip">📋 ${pasos.length} pasos</span>` : ''}
            ${r.primer_contacto === 1 ? '<span class="chip" style="background:rgba(34,197,94,.25)">✅ Solución en primer contacto</span>' : r.primer_contacto === 0 ? '<span class="chip" style="background:rgba(245,158,11,.28)">↗ Requiere escalamiento</span>' : ''}
          </div>
        </div>
      </section>

      <main class="contenedor detalle">
        <div>
          <div class="tarjeta">
            <h2><span class="ico">🧭</span> ${pasos.length ? 'Guía paso a paso' : 'Información del registro'}</h2>
            ${bloque(titulos[0], r.descripcion)}
            ${pasos.length ? `
              <p class="texto-suave" style="margin-top:14px">Marca cada paso a medida que lo realizas con el usuario.</p>
              <div class="progreso"><div class="pista"><div class="llenado" id="llenado"></div></div><span id="textoProgreso">0 de ${pasos.length}</span></div>
              <ol class="pasos" style="--c:${color}">
                ${pasos.map((p, i) => `<li class="paso-item" data-i="${i}"><div class="num">${i + 1}</div><div class="txt">${resaltar(p, q)}</div><div class="check">✓</div></li>`).join('')}
              </ol>
              <div class="completado" id="completado"><span class="grande">🎉</span><div>¡Guía completada! Recuerda documentar en el caso la solución aplicada.</div></div>
              <button class="reiniciar" id="reiniciar" type="button">Reiniciar pasos</button>`
              : bloque(titulos[1], r.solucion)}
            ${r.importante ? `<div class="aviso"><div class="ico">⚠️</div><div><strong>IMPORTANTE</strong>${resaltar(r.importante, q)}</div></div>` : ''}
            ${bloque('Precauciones y condiciones', r.precauciones)}
            ${r.primer_contacto === 1 ? `<div class="primer"><div class="ico">✅</div><div><small>SOLUCIÓN EN PRIMER CONTACTO</small>Este caso se puede resolver directamente con el usuario siguiendo los pasos. Documenta la solución aplicada antes de cerrar.</div></div>` : ''}
            <div class="escalar"><div class="ico">${r.primer_contacto === 0 ? '🚀' : '🛟'}</div><div><small>${r.primer_contacto === 0 ? 'ESTE CASO REQUIERE ESCALAMIENTO' : 'SOLO SI EL CASO PERSISTE'}</small>
              ${r.escalamiento ? 'Escala a: <strong>' + esc(r.escalamiento) + '</strong>' : 'Escala el caso al grupo resolutor correspondiente, adjuntando las evidencias.'}</div></div>
          </div>
        </div>

        <aside>
          <div class="tarjeta">
            <h2><span class="ico">📄</span> Documento</h2>
            ${r.archivo_pdf
              ? `<p class="texto-suave">Versión en PDF de esta guía.</p>
                 <iframe class="visor" src="/uploads/${encodeURIComponent(r.archivo_pdf)}#view=FitH" title="Documento PDF"></iframe>
                 <div class="acciones-pdf">
                   <a class="boton" href="/uploads/${encodeURIComponent(r.archivo_pdf)}" target="_blank" rel="noopener">Abrir en otra pestaña</a>
                   <a class="boton secundario" href="/uploads/${encodeURIComponent(r.archivo_pdf)}" download>Descargar</a>
                 </div>`
              : `<div class="sin-pdf">📭<br>Este registro no tiene un PDF adjunto.</div>`}
          </div>
          <div class="tarjeta">
            <h2><span class="ico">🏷️</span> Ficha del registro</h2>
            <dl class="datos" style="margin-top:14px">
              ${dato('Código', r.codigo)}
              ${dato('Fuente', r.fuente)}
              ${dato('Base de conocimiento', r.base_conocimiento)}
              ${dato('Empresa / audiencia', r.empresa)}
              ${dato(r.fuente === 'ServiceNow' ? 'Revisado por' : r.fuente === 'Outlook' ? 'Remitente' : 'Publicado por', r.autor)}
              ${dato(r.fuente === 'ServiceNow' ? 'Última actualización' : 'Fecha', r.fecha)}
              ${dato('Visualizaciones en ServiceNow', r.visualizaciones)}
              ${dato('Registrado en SIGECON', r.creado_en)}
            </dl>
            ${r.palabras_clave ? `<div class="bloque"><h3>Palabras clave</h3><div class="etiquetas">${r.palabras_clave.split(',')
              .map(p => p.trim()).filter(Boolean).map(p => `<span class="etiqueta">#${esc(p)}</span>`).join('')}</div></div>` : ''}
          </div>
        </aside>
      </main>`;

    // Volver con los mismos filtros si se llegó desde los resultados
    document.getElementById('volver').addEventListener('click', e => {
      if (document.referrer.includes(location.host) && !document.referrer.includes('registro.html')) { e.preventDefault(); history.back(); }
    });

    // Pasos interactivos con barra de progreso (se recuerdan en este navegador)
    if (pasos.length) {
      const clave = 'sigecon-pasos-' + r.codigo;
      let hechos = [];
      try { hechos = JSON.parse(localStorage.getItem(clave) || '[]'); } catch { hechos = []; }
      const items = [...document.querySelectorAll('.paso-item')];
      const actualizar = () => {
        items.forEach((el, i) => el.classList.toggle('hecho', hechos.includes(i)));
        const n = hechos.length;
        document.getElementById('llenado').style.width = (n / pasos.length * 100) + '%';
        document.getElementById('textoProgreso').textContent = `${n} de ${pasos.length}`;
        document.getElementById('completado').classList.toggle('visible', n === pasos.length);
        try { localStorage.setItem(clave, JSON.stringify(hechos)); } catch { /* sin almacenamiento */ }
      };
      items.forEach((el, i) => el.addEventListener('click', () => {
        hechos = hechos.includes(i) ? hechos.filter(x => x !== i) : [...hechos, i];
        actualizar();
      }));
      document.getElementById('reiniciar').addEventListener('click', () => { hechos = []; actualizar(); });
      actualizar();
    }
  } catch (error) {
    contenido.innerHTML = `<main class="contenedor"><div class="vacio" style="margin:40px 0"><div class="grande">🔎</div><strong>No se encontró el registro</strong>${esc(error.message)}</div></main>`;
  }
})();
