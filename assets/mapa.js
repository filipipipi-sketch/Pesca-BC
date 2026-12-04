window.PD_REGISTRAR = location.hash === '#registrar';
/* PescaDicas — mapa da comunidade (pontos oficiais) */
{
const P = window.PD_PONTOS || [], E = window.PD_ESPECIES || [], BASE = window.PD_BASE || '';
const TIPOS = {molhe:{n:'Molhe',c:'#1f6f8b'}, costao:{n:'Costão',c:'#0c1d26'}, praia:{n:'Praia',c:'#2a9d8f'}, pier:{n:'Píer',c:'#e4572e'}, embarcado:{n:'Embarcado',c:'#6c8ebf'}};
const esp = id => E.find(e => e.id === id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);
const st = {esp:'', tipo:'', cidade:'', q:'', rasc:false};
try { const s = JSON.parse(localStorage.getItem('pd_mapa2') || 'null'); if (s) Object.assign(st, s); } catch(e) {}
const save = () => { try { localStorage.setItem('pd_mapa2', JSON.stringify(st)); } catch(e) {} };

const GLYPH = {
  molhe: '<path d="M7 18h14M9 14h10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
  costao: '<path d="M6 19l5-7 3 3 3-5 5 9z" fill="#fff"/>',
  praia: '<path d="M6 16c2-2 4-2 6 0s4 2 6 0 3-1.5 4 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
  pier: '<path d="M7 10h14M14 10v10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
  embarcado: '<path d="M6 16h16l-3 4H9z" fill="#fff"/><path d="M14 8v7M14 8l5 5h-5" stroke="#fff" stroke-width="1.8" fill="none"/>'
};
function pinSvg(p, big) {
  const t = TIPOS[p.tipo] || TIPOS.costao, conf = p.situacao !== 'publicado', s = big ? 40 : conf ? 26 : 32;
  const body = conf
    ? `<circle cx="14" cy="14" r="11" fill="#fff" stroke="${t.c}" stroke-width="2.4" stroke-dasharray="3 2.5"/><text x="14" y="18.5" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="700" font-size="13" fill="${t.c}">?</text>`
    : `<circle cx="14" cy="14" r="12" fill="${t.c}" stroke="#fff" stroke-width="2"/><g transform="translate(0 -1)">${GLYPH[p.tipo] || ''}</g>`;
  return `<svg width="${s}" height="${s}" viewBox="0 0 28 28" style="filter:drop-shadow(0 2px 3px #0006)">${body}</svg>`;
}
function chips(ids) {
  if (!ids.length) return '<span class="mc-none">Espécies a definir</span>';
  return ids.map(id => { const e = esp(id); return e ? `<span class="mc-chip" style="--c:${e.cor}">${esc(e.nome)}</span>` : ''; }).join('');
}
function nota(id) {
  const n = (window.PD_NOTAS || {})[id];
  return n ? `<div class="mc-nota"><span class="stars" style="--v:${n.geral / 5 * 100}%" aria-hidden="true"></span> <b>${n.geral.toLocaleString('pt-BR', {minimumFractionDigits: 1})}</b> <span>(${n.avaliacoes})</span></div>` : '';
}
function popup(p) {
  const t = TIPOS[p.tipo] || TIPOS.costao;
  return `<div class="mc-pop"><b>${esc(p.nome)}</b><div class="mc-sub">${esc(p.cidade)} · ${t.n}${p.situacao !== 'publicado' ? ' · <span class="mc-badge">a confirmar</span>' : ''}</div>
    ${nota(p.id)}<div class="mc-chips">${chips(p.especies)}</div>
    ${window.PD_REGISTRAR ? `<a class="mc-reg-go" href="${BASE}pontos/${encodeURIComponent(p.id)}.html#registrar">Registrar captura aqui</a>` : ''}
    <a class="mc-go" href="${BASE}pontos/${encodeURIComponent(p.id)}.html">Ver ficha do ponto →</a></div>`;
}

let map = null, markers = {};
function initMap() {
  if (!window.L) { $('mapa').innerHTML = '<p style="padding:20px">Não foi possível carregar o mapa. Verifique a internet.</p>'; return; }
  map = L.map('mapa', {zoomControl: true}); window.PD_MAP = map;
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19, attribution: 'Imagem © Esri, Maxar, Earthstar'}).addTo(map);
  const ruas = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© OpenStreetMap'});
  const nomes = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19, pane: 'shadowPane'}).addTo(map);
  L.control.layers({'Satélite': sat, 'Ruas': ruas}, {'Nomes': nomes}, {position: 'topright'}).addTo(map);
  L.control.scale({imperial: false}).addTo(map);
  P.forEach(p => {
    const of = p.situacao === 'publicado', sz = of ? 40 : 26;
    const m = L.marker([p.lat, p.lon], {icon: L.divIcon({className: 'mc-pin' + (of ? ' mc-pin-of' : ' mc-pin-conf'), html: pinSvg(p, of), iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2], popupAnchor: [0, -sz / 2 + 2]}), title: p.nome, keyboard: true, zIndexOffset: of ? 1000 : 0});
    if (of) m.bindTooltip(esc(p.nome), {permanent: true, direction: 'right', offset: [18, 0], className: 'mc-label'});
    m.bindPopup(popup(p), {maxWidth: 280, autoPanPaddingTopLeft: [20, 110], autoPanPaddingBottomRight: [20, 60]});
    markers[p.id] = m;
  });
}
function visible() {
  const q = st.q.trim().toLowerCase();
  return P.filter(p => (st.rasc || p.situacao === 'publicado')
    && (!st.esp || p.especies.includes(st.esp))
    && (!st.tipo || p.tipo === st.tipo)
    && (!st.cidade || p.cidade === st.cidade)
    && (!q || (p.nome + ' ' + p.cidade).toLowerCase().includes(q)));
}
function render(fit) {
  const vis = visible();
  if (map) {
    P.forEach(p => { const m = markers[p.id]; if (vis.includes(p)) { if (!map.hasLayer(m)) m.addTo(map); } else if (map.hasLayer(m)) map.removeLayer(m); });
    if (fit) {
      const pts = (vis.length ? vis : P).map(p => [p.lat, p.lon]);
      if (pts.length === 1) map.setView(pts[0], 15); else map.fitBounds(pts, {padding: [40, 40], maxZoom: 15});
    }
  }
  const pub = vis.filter(p => p.situacao === 'publicado').length;
  $('mcCount').textContent = vis.length ? `${vis.length} ${vis.length === 1 ? 'ponto' : 'pontos'} · ${pub} ${pub === 1 ? 'oficial' : 'oficiais'}` : 'Nenhum ponto com esses filtros';
  $('mcList').innerHTML = vis.length ? vis.map(p => { const t = TIPOS[p.tipo] || TIPOS.costao;
    return `<li><button type="button" class="mc-item" data-id="${esc(p.id)}"><span class="mc-ic">${pinSvg(p)}</span><span class="mc-txt"><b>${esc(p.nome)}</b><span class="mc-sub">${esc(p.cidade)} · ${t.n}${p.situacao !== 'publicado' ? ' · <span class="mc-badge">a confirmar</span>' : ''}</span><span class="mc-chips">${chips(p.especies)}</span></span></button></li>`; }).join('')
    : '<li class="mc-empty">Nenhum ponto encontrado. <button type="button" id="mcClear">Limpar filtros</button></li>';
  document.querySelectorAll('#mcEsp button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.esp));
  $('mcTipo').value = st.tipo; $('mcCidade').value = st.cidade; $('mcRasc').checked = st.rasc; $('mcQ').value = st.q;
}
function controls() {
  const usadas = E.filter(e => P.some(p => p.especies.includes(e.id)));
  $('mcEsp').innerHTML = `<button type="button" data-v="">Todas</button>` + usadas.map(e => `<button type="button" data-v="${esc(e.id)}"><i style="background:${e.cor}"></i>${esc(e.nome)}</button>`).join('');
  const tipos = [...new Set(P.map(p => p.tipo))];
  $('mcTipo').innerHTML = '<option value="">Todos os tipos</option>' + tipos.map(t => `<option value="${esc(t)}">${esc((TIPOS[t] || {n: t}).n)}</option>`).join('');
  const cids = [...new Set(P.map(p => p.cidade))].sort((a, b) => a.localeCompare(b, 'pt'));
  $('mcCidade').innerHTML = '<option value="">Todas as cidades</option>' + cids.map(c => `<option>${esc(c)}</option>`).join('');
  $('mcLegend').innerHTML = Object.entries(TIPOS).filter(([k]) => tipos.includes(k)).map(([k, t]) => `<span>${pinSvg({tipo: k, situacao: 'publicado'})}${t.n}</span>`).join('') + `<span>${pinSvg({tipo: 'costao', situacao: 'a-confirmar'})}A confirmar</span>`;
  $('mcEsp').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.esp = b.dataset.v; save(); render(true); });
  $('mcTipo').addEventListener('change', e => { st.tipo = e.target.value; save(); render(true); });
  $('mcCidade').addEventListener('change', e => { st.cidade = e.target.value; save(); render(true); });
  $('mcRasc').addEventListener('change', e => { st.rasc = e.target.checked; save(); render(true); });
  $('mcQ').addEventListener('input', e => { st.q = e.target.value; save(); render(false); });
  $('mcList').addEventListener('click', e => {
    if (e.target.id === 'mcClear') { Object.assign(st, {esp: '', tipo: '', cidade: '', q: '', rasc: false}); save(); render(true); return; }
    const b = e.target.closest('.mc-item'); if (!b || !map) return;
    const p = P.find(x => x.id === b.dataset.id), m = markers[b.dataset.id];
    map.setView([p.lat, p.lon], Math.max(map.getZoom(), 15)); m.openPopup();
    if (window.innerWidth < 900) $('mapa').scrollIntoView({behavior: 'smooth', block: 'center'});
  });
}
controls(); initMap(); render(true);
const h = location.hash.slice(1); if (h && markers[h] && map) { const p = P.find(x => x.id === h); map.setView([p.lat, p.lon], 15); markers[h].openPopup(); }
}

/* notas dos pontos (estrelas) */
if (window.PDAuth) PDAuth.rest('avaliacoes_media?select=ponto_id,geral,avaliacoes').then(r => {
  window.PD_NOTAS = {}; (r || []).forEach(x => PD_NOTAS[x.ponto_id] = x);
  P.forEach(p => markers[p.id] && markers[p.id].setPopupContent(popup(p)));
}).catch(() => {});
