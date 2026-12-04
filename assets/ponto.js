/* PescaDicas — ficha do ponto: mini mapa e condições agora */
{
const p = window.PD_PONTO, TZ = 'America/Sao_Paulo';
if (p) {
  const $ = id => document.getElementById(id);
  const CARD = ['N','NNE','NE','ENE','L','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO'];
  const card = d => d == null ? '—' : CARD[Math.round(((d % 360) + 360) % 360 / 22.5) % 16];
  const nf = (v, d = 0) => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false});
  const tf = new Intl.DateTimeFormat('pt-BR', {timeZone: TZ, hour: '2-digit', minute: '2-digit'});
  const arrow = d => d == null ? '' : `<svg width="18" height="18" viewBox="-10 -10 20 20" aria-hidden="true" style="vertical-align:-3px;margin-right:4px"><g transform="rotate(${d + 180})"><path d="M0-8L5 6 0 3-5 6Z" fill="currentColor"/></g></svg>`;
  /* mini mapa */
  if (window.L && $('pmap')) {
    const m = L.map('pmap', {scrollWheelZoom: false}).setView([p.lat, p.lon], 15);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19, attribution: 'Imagem © Esri, Maxar, Earthstar'}).addTo(m);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19}).addTo(m);
    L.circleMarker([p.lat, p.lon], {radius: 10, color: '#fff', weight: 3, fillColor: '#e4572e', fillOpacity: 1}).addTo(m);
  }
  /* condições agora */
  const box = $('pcond');
  async function j(u) { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return r.json(); }
  const idx = (times, off) => { const n = Date.now(); let k = 0; times.forEach((t, i) => { if (Date.parse(t + 'Z') - off * 1000 <= n) k = i; }); return k; };
  async function load() {
    const q = (a, b) => `latitude=${a}&longitude=${b}&timezone=${encodeURIComponent(TZ)}&forecast_days=1`;
    const [w, m] = await Promise.allSettled([
      j(`https://api.open-meteo.com/v1/forecast?${q(p.lat, p.lon)}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation_probability,temperature_2m&wind_speed_unit=kn`),
      j(`https://marine-api.open-meteo.com/v1/marine?${q(p.lat, p.lon)}&cell_selection=sea&hourly=wave_height,wave_period,wave_direction,sea_surface_temperature`)]);
    const r = {};
    if (w.status === 'fulfilled') { const H = w.value.hourly, i = idx(H.time, w.value.utc_offset_seconds || 0); Object.assign(r, {w: H.wind_speed_10m[i], d: H.wind_direction_10m[i], g: H.wind_gusts_10m[i], rain: H.precipitation_probability[i], t: H.temperature_2m[i]}); }
    if (m.status === 'fulfilled') { const H = m.value.hourly, i = idx(H.time, m.value.utc_offset_seconds || 0); Object.assign(r, {wave: H.wave_height[i], per: H.wave_period[i], wd: H.wave_direction[i], sst: H.sea_surface_temperature[i]}); }
    const M = window.PDMare, now = Date.now();
    let tide = '—', tideSub = '';
    if (M) { const rt = M.tideRate(now); tide = rt > 0.02 ? 'Enchendo' : rt < -0.02 ? 'Vazando' : 'Estofo'; tideSub = M.tideExtremes(now, now + 30 * 36e5).slice(0, 2).map(e => `${e.type} ${tf.format(e.d)}`).join(' · '); }
    const tiles = [
      ['Vento', `${arrow(r.d)}${nf(r.w)} <small>kn</small>`, `${card(r.d)} · rajada ${nf(r.g)} kn`],
      ['Maré', tide, tideSub],
      ['Ondas', `${nf(r.wave, 1)} <small>m</small>`, r.per != null ? `${nf(r.per)} s · de ${card(r.wd)}` : 'mar aberto'],
      ['Água', `${nf(r.sst, 1)} <small>°C</small>`, 'superfície'],
      ['Ar', `${nf(r.t)} <small>°C</small>`, `chuva ${nf(r.rain)}%`]];
    box.innerHTML = tiles.map(([l, v, s]) => `<div class="pc-t"><small>${l}</small><b>${v}</b><span>${s}</span></div>`).join('');
    $('pcondTime').textContent = 'Atualizado às ' + tf.format(new Date());
  }
  if (box) { load().catch(() => { box.innerHTML = '<p>Não foi possível carregar as condições agora.</p>'; }); setInterval(() => load().catch(() => {}), 30 * 6e4); }
}
}
