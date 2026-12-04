/* PescaDicas — camadas do mapa: vento agora, maré e cor da água (satélite) */
(function () {
  const map = window.PD_MAP, P = window.PD_PONTOS || [];
  if (window.PD_REGISTRAR) { const r = document.getElementById('mcReg'); if (r) r.hidden = false; }
  if (!map || !window.L) return;
  const TZ = 'America/Sao_Paulo';
  const tf = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
  const dia = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  let ls = {}; try { ls = JSON.parse(localStorage.getItem('pd_camadas') || '{}'); } catch (e) {}
  const st = Object.assign({ vento: true, agua: false }, ls);
  const salva = () => { try { localStorage.setItem('pd_camadas', JSON.stringify(st)); } catch (e) {} };

  // ----- Maré (sempre visível, canto inferior esquerdo) -----
  const Mare = L.control({ position: 'topright' });
  Mare.onAdd = () => { const d = L.DomUtil.create('div', 'mc-mare'); d.id = 'mcMare'; return d; };
  Mare.addTo(map);
  function mare() {
    const M = window.PDMare, el = document.getElementById('mcMare'); if (!M || !el) return;
    const n = Date.now(), sobe = M.tideRate(n) > 0;
    const prox = M.tideExtremes(n, n + 30 * 36e5)[0];
    el.innerHTML = `<b>Maré ${sobe ? 'enchendo ↑' : 'vazando ↓'}</b><span>${prox ? prox.type + ' às ' + tf.format(prox.d) : ''} · Porto de Itajaí</span>`;
  }
  mare(); setInterval(mare, 5 * 6e4);

  // ----- Vento agora (setas nos pontos) -----
  const ventoLy = L.layerGroup();
  async function vento() {
    const pts = P.filter(p => p.situacao === 'publicado' || document.getElementById('mcRasc')?.checked);
    const lista = pts.length ? pts : P;
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${lista.map(p => p.lat).join(',')}&longitude=${lista.map(p => p.lon).join(',')}&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kn&timezone=${encodeURIComponent(TZ)}`;
      const r = await fetch(u); if (!r.ok) throw new Error(r.status);
      let j = await r.json(); if (!Array.isArray(j)) j = [j];
      ventoLy.clearLayers();
      j.forEach((x, i) => {
        const c = x.current, p = lista[i]; if (!c || !p) return;
        const k = Math.round(c.wind_speed_10m), d = c.wind_direction_10m;
        const cor = k >= 20 ? '#e4572e' : k >= 12 ? '#f2a516' : '#ffffff';
        const html = `<div class="mc-vento" title="Vento ${k} nós, rajada ${Math.round(c.wind_gusts_10m)} nós"><svg width="26" height="26" viewBox="-13 -13 26 26" aria-hidden="true"><g transform="rotate(${d + 180})"><path d="M0-11L6 7 0 3-6 7Z" fill="${cor}" stroke="#0c1d26" stroke-width="1.5" stroke-linejoin="round"/></g></svg><b>${k}</b></div>`;
        L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', html, iconSize: [54, 26], iconAnchor: [-14, 30] }), interactive: false, keyboard: false }).addTo(ventoLy);
      });
    } catch (e) { console.warn('vento', e); }
  }

  // ----- Cor da água por satélite (NASA GIBS) -----
  let aguaLy = null;
  function agua() {
    if (aguaLy) { map.removeLayer(aguaLy); aguaLy = null; }
    if (!st.agua) return;
    const d = document.getElementById('mcAguaDia').value || dia(new Date(Date.now() - 864e5));
    aguaLy = L.tileLayer(`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/${d}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
      { maxNativeZoom: 9, maxZoom: 19, opacity: .85, attribution: 'NASA GIBS / EOSDIS' }).addTo(map);
  }

  // ----- Painel de camadas -----
  const Cam = L.control({ position: 'topleft' });
  Cam.onAdd = () => {
    const d = L.DomUtil.create('div', 'mc-cam');
    const ontem = dia(new Date(Date.now() - 864e5)), hoje = dia(new Date());
    const aberto = innerWidth > 860;
    d.innerHTML = `<button type="button" class="mc-cam-t" aria-expanded="${aberto}" aria-controls="mcCamCorpo">Camadas</button><div class="mc-cam-corpo" id="mcCamCorpo"${aberto ? '' : ' hidden'}>
<label><input type="checkbox" id="mcVento"${st.vento ? ' checked' : ''}> Vento agora <small>(nós)</small></label>
<label><input type="checkbox" id="mcAgua"${st.agua ? ' checked' : ''}> Cor da água <small>(satélite)</small></label>
<div class="mc-cam-dia" id="mcAguaBox"${st.agua ? '' : ' hidden'}><input type="date" id="mcAguaDia" value="${ontem}" max="${hoje}" aria-label="Dia da imagem de satélite"><small>Nuvens tapam a imagem: se ficar branco, volte um dia.</small></div></div>`;
    const t = d.querySelector('.mc-cam-t'), c = d.querySelector('.mc-cam-corpo');
    t.onclick = () => { c.hidden = !c.hidden; t.setAttribute('aria-expanded', !c.hidden); };
    L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
    return d;
  };
  Cam.addTo(map);
  const $ = id => document.getElementById(id);
  $('mcVento').onchange = e => { st.vento = e.target.checked; salva(); st.vento ? (ventoLy.addTo(map), vento()) : map.removeLayer(ventoLy); };
  $('mcAgua').onchange = e => { st.agua = e.target.checked; salva(); $('mcAguaBox').hidden = !st.agua; if (st.agua) map.setZoom(Math.min(map.getZoom(), 12)); agua(); };
  $('mcAguaDia').onchange = agua;
  const r = $('mcRasc'); if (r) r.addEventListener('change', () => st.vento && vento());
  if (st.vento) { ventoLy.addTo(map); vento(); }
  agua();
  setInterval(() => st.vento && vento(), 30 * 6e4);
})();
