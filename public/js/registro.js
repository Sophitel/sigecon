// ------------------------------------------------------------
// Detalle de un registro: diagnóstico, paso a paso con avance,
// capturas de referencia y visor del PDF
// ------------------------------------------------------------
const parametros = new URLSearchParams(location.search);
const id = parametros.get('id');
const q = parametros.get('q') || '';

const bloque = (titulo, texto) => texto
  ? `<div class="bloque"><h3>${titulo}</h3><p>${resaltar(texto, q)}</p></div>` : '';
const dato = (etiqueta, valor) => valor || valor === 0
  ? `<div><dt>${etiqueta}</dt><dd>${esc(valor)}</dd></div>` : '';
const lista = items => `<ul>${items.map(t => `<li>${resaltar(t, q)}</li>`).join('')}</ul>`;

// El avance de cada guía se guarda solo en este navegador
const guardado = {
  leer(c) { try { return JSON.parse(localStorage.getItem('sigecon-avance-' + c)) || []; } catch { return []; } },
  escribir(c, v) { try { localStorage.setItem('sigecon-avance-' + c, JSON.stringify(v)); } catch { /* sin almacenamiento */ } }
};

(async () => {
  const contenido = document.getElementById('contenido');
  try {
    const r = await api('/api/registros/' + encodeURIComponent(id));
    document.title = `SIGECON | ${r.codigo}`;
    const color = colorFuente(r.fuente);
    const [iconoCat] = infoCategoria(r.categoria);
    const pasos = Array.isArray(r.pasos) ? r.pasos : [];
    const d = r.detalle || {};
    const capturas = Array.isArray(d.capturas) ? d.capturas : [];
    const capturaDe = n => capturas.filter(c => c.paso === n);
    const volver = q ? 'index.html?q=' + encodeURIComponent(q) : 'index.html';

    const diagnostico = [
      d.sintomas?.length ? `<div class="diag"><div class="diag-cab">${icono('mensaje')} Cómo lo reporta el usuario</div>${lista(d.sintomas)}</div>` : '',
      d.preguntas?.length ? `<div class="diag"><div class="diag-cab">${icono('buscar')} Preguntas para diagnosticar</div>${lista(d.preguntas)}</div>` : '',
      d.causas?.length ? `<div class="diag"><div class="diag-cab">${icono('alerta')} Causas frecuentes</div>${lista(d.causas)}</div>` : ''
    ].join('');

    contenido.innerHTML = `
      <section class="detalle-hero" style="--c:${color}">
        <div class="contenedor">
          <a class="volver" id="volver" href="${volver}">← Volver a los resultados</a>
          <div class="fila-insignias">
            <span class="insignia ${esc(r.fuente)}" style="background:rgba(255,255,255,.16)">${esc(r.fuente)}</span>
            <span class="codigo" style="color:#dbe5f7">${esc(r.codigo)} · ${esc(r.tipo || '')}</span>
          </div>
          <h1>${resaltar(r.titulo, q)}</h1>
          <div class="chips">
            ${r.nivel ? `<span class="chip">${icono('nivel')} Nivel ${esc(r.nivel)}</span>` : ''}
            ${r.tiempo_estimado ? `<span class="chip">${icono('reloj')} ${r.tiempo_estimado} min de atención</span>` : ''}
            <span class="chip">${iconoCat} ${esc(r.categoria)}${r.subcategoria ? ' › ' + esc(r.subcategoria) : ''}</span>
            ${pasos.length ? `<span class="chip">${icono('lista')} ${pasos.length} pasos</span>` : ''}
            ${capturas.length ? `<span class="chip">${icono('monitor')} ${capturas.length} ${capturas.length === 1 ? 'captura' : 'capturas'}</span>` : ''}
            ${r.primer_contacto === 1 ? `<span class="chip" style="background:rgba(34,197,94,.22)">${icono('ok')} Solución en primer contacto</span>` : r.primer_contacto === 0 ? `<span class="chip" style="background:rgba(245,158,11,.25)">${icono('escalar')} Requiere escalamiento</span>` : ''}
          </div>
        </div>
      </section>

      <main class="contenedor detalle">
        <div>
          ${diagnostico || r.descripcion ? `
          <div class="tarjeta">
            <h2><span class="ico">${icono('buscar')}</span> Diagnóstico rápido</h2>
            ${bloque('¿Cuándo aplica?', r.descripcion)}
            ${diagnostico ? `<div class="diag-grid">${diagnostico}</div>` : ''}
          </div>` : ''}

          <div class="tarjeta">
            <h2><span class="ico">${icono('ruta')}</span> ${pasos.length ? 'Paso a paso' : 'Información del registro'}</h2>
            ${pasos.length ? `
              <p class="texto-suave">Marca cada paso a medida que lo realizas con el usuario.</p>
              <div class="progreso"><div class="pista"><div class="llenado" id="llenado"></div></div><span id="textoProgreso">0 de ${pasos.length}</span></div>
              <ol class="pasos" style="--c:${color}">
                ${pasos.map((p, i) => `
                  <li class="paso-item" data-i="${i}" tabindex="0" role="checkbox" aria-checked="false">
                    <div class="num">${i + 1}</div>
                    <div class="txt">${resaltar(p, q)}
                      ${capturaDe(i + 1).map(c => `
                        <figure class="captura" data-src="${esc(c.imagen)}" data-pie="${esc(c.pie)}">
                          <img src="${esc(c.imagen)}" alt="${esc(c.pie)}" loading="lazy">
                          <figcaption>${icono('monitor')} ${esc(c.pie)} <span>Clic para ampliar</span></figcaption>
                        </figure>`).join('')}
                    </div>
                    <div class="check" aria-hidden="true">✓</div>
                  </li>`).join('')}
              </ol>
              <div class="completado" id="completado"><div class="grande">${icono('ok')}</div><div>¡Completaste todos los pasos! ${d.verificacion ? 'Ahora confirma con el usuario que quedó resuelto.' : 'Documenta la solución en el caso.'}</div>
                <button class="reiniciar" id="reiniciar">Reiniciar</button></div>`
              : bloque('Qué se debe hacer', r.solucion)}
            ${r.importante ? `<div class="aviso"><div class="ico">${icono('alerta')}</div><div><strong>IMPORTANTE</strong>${resaltar(r.importante, q)}</div></div>` : ''}
            ${bloque('Precauciones y condiciones', r.precauciones)}
          </div>

          ${d.guion || d.verificacion ? `
          <div class="tarjeta">
            <h2><span class="ico">${icono('diadema')}</span> Durante la atención</h2>
            ${d.guion ? `<div class="guion"><small>QUÉ DECIRLE AL USUARIO</small><p>“${resaltar(d.guion, q)}”</p></div>` : ''}
            ${d.verificacion ? `<div class="verificar"><div class="ico">${icono('ok')}</div><div><small>CÓMO CONFIRMAR QUE QUEDÓ RESUELTO</small>${resaltar(d.verificacion, q)}</div></div>` : ''}
          </div>` : ''}

          <div class="tarjeta">
            <h2><span class="ico">${icono('archivo')}</span> Cierre del caso</h2>
            ${d.registrar?.length ? `<div class="bloque"><h3>Qué registrar en el caso</h3><div class="registrar">${d.registrar.map(t => `<span>${icono('lista')} ${esc(t)}</span>`).join('')}</div></div>` : ''}
            ${r.primer_contacto === 1 ? `<div class="primer"><div class="ico">${icono('ok')}</div><div><small>SOLUCIÓN EN PRIMER CONTACTO</small>Este caso se puede resolver directamente con el usuario siguiendo los pasos. Documenta la solución aplicada antes de cerrar.</div></div>` : ''}
            <div class="escalar"><div class="ico">${r.primer_contacto === 0 ? icono('escalar') : icono('apoyo')}</div><div><small>${r.primer_contacto === 0 ? 'ESTE CASO REQUIERE ESCALAMIENTO' : 'SOLO SI EL CASO PERSISTE'}</small>
              ${r.escalamiento ? 'Escala a: <strong>' + esc(r.escalamiento) + '</strong>' : 'Escala el caso al grupo resolutor correspondiente, adjuntando las evidencias.'}</div></div>
          </div>
        </div>

        <aside>
          <div class="tarjeta">
            <h2><span class="ico">${icono('archivo')}</span> Documento</h2>
            ${r.archivo_pdf
              ? `<p class="texto-suave">Versión en PDF de esta guía.</p>
                 <iframe class="visor" src="/uploads/${encodeURIComponent(r.archivo_pdf)}#view=FitH" title="Documento PDF"></iframe>
                 <div class="acciones-pdf">
                   <a class="boton" href="/uploads/${encodeURIComponent(r.archivo_pdf)}" target="_blank" rel="noopener">Abrir en otra pestaña</a>
                   <a class="boton secundario" href="/uploads/${encodeURIComponent(r.archivo_pdf)}" download>Descargar</a>
                 </div>`
              : `<div class="sin-pdf">${icono('bandeja')}<br>Este registro no tiene un PDF adjunto.</div>`}
          </div>
          <div class="tarjeta">
            <h2><span class="ico">${icono('etiqueta')}</span> Ficha del registro</h2>
            <dl class="datos" style="margin-top:14px">
              ${dato('Código', r.codigo)}
              ${dato('Fuente', r.fuente)}
              ${dato('Base de conocimiento', r.base_conocimiento)}
              ${dato('Empresa / audiencia', r.empresa)}
              ${dato(r.fuente === 'ServiceNow' ? 'Verificado por' : r.fuente === 'Outlook' ? 'Remitente' : 'Publicado por', r.autor)}
              ${dato(r.fuente === 'ServiceNow' ? 'Última actualización' : 'Fecha', r.fecha)}
              ${dato('Visualizaciones en ServiceNow', r.visualizaciones)}
              ${dato('Registrado en SIGECON', r.creado_en)}
            </dl>
            ${r.palabras_clave ? `<div class="bloque"><h3>Palabras clave</h3><div class="etiquetas">${r.palabras_clave.split(',')
              .map(p => p.trim()).filter(Boolean).map(p => `<span class="etiqueta">#${esc(p)}</span>`).join('')}</div></div>` : ''}
          </div>
        </aside>
      </main>
      <div class="visor-imagen" id="visorImagen" role="dialog" aria-modal="true"><figure><img alt=""><figcaption></figcaption></figure><button aria-label="Cerrar">✕</button></div>`;

    // ----- Avance del paso a paso -----
    if (pasos.length) {
      const items = [...document.querySelectorAll('.paso-item')];
      let hechos = guardado.leer(r.codigo);
      const pintar = () => {
        items.forEach((li, i) => { const h = hechos.includes(i); li.classList.toggle('hecho', h); li.setAttribute('aria-checked', h); });
        document.getElementById('llenado').style.width = (hechos.length / pasos.length * 100) + '%';
        document.getElementById('textoProgreso').textContent = `${hechos.length} de ${pasos.length}`;
        document.getElementById('completado').classList.toggle('visible', hechos.length === pasos.length);
      };
      const alternar = i => {
        hechos = hechos.includes(i) ? hechos.filter(x => x !== i) : [...hechos, i];
        guardado.escribir(r.codigo, hechos); pintar();
      };
      items.forEach((li, i) => {
        li.addEventListener('click', e => { if (!e.target.closest('.captura')) alternar(i); });
        li.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); alternar(i); } });
      });
      document.getElementById('reiniciar').addEventListener('click', () => { hechos = []; guardado.escribir(r.codigo, hechos); pintar(); });
      pintar();
    }

    // ----- Ampliar capturas -----
    const visor = document.getElementById('visorImagen');
    const cerrar = () => visor.classList.remove('abierto');
    document.querySelectorAll('.captura').forEach(f => f.addEventListener('click', () => {
      visor.querySelector('img').src = f.dataset.src;
      visor.querySelector('figcaption').textContent = f.dataset.pie;
      visor.classList.add('abierto');
    }));
    visor.addEventListener('click', e => { if (e.target === visor || e.target.tagName === 'BUTTON') cerrar(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });

    // Volver con los mismos filtros si se llegó desde los resultados
    document.getElementById('volver').addEventListener('click', e => {
      if (document.referrer.includes(location.host) && !document.referrer.includes('registro.html')) { e.preventDefault(); history.back(); }
    });

  } catch (error) {
    contenido.innerHTML = `<main class="contenedor"><div class="vacio" style="margin:40px 0"><div class="grande">${icono('buscar')}</div><strong>No se encontró el registro</strong>${esc(error.message)}</div></main>`;
  }
})();
