/* PescaDicas — "Sugerir um ponto" (página do mapa) e pontos da comunidade no mapa */
(function () {
  const A = window.PDAuth, C = window.PD_SUPABASE, ESP = window.PD_ESPECIES_MIN || [];
  if (!A) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const foto = p => C.url + '/storage/v1/object/public/fotos/' + p;
  const TIPOS = { molhe: 'Molhe', costao: 'Costão', praia: 'Praia', pier: 'Píer', embarcado: 'Embarcado' };

  // ----- pontos aprovados da comunidade, no mapa -----
  const map = window.PD_MAP;
  if (map && window.L) {
    A.rest('pontos_comunidade?select=*').then(l => (l || []).forEach(p => {
      const html = `<svg width="28" height="28" viewBox="0 0 28 28" style="filter:drop-shadow(0 2px 3px #0006)"><circle cx="14" cy="14" r="11" fill="#2a9d8f" stroke="#fff" stroke-width="2"/><path d="M9 14.5l3 3 7-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      const esp = (p.especies || []).map(id => (ESP.find(e => e.id === id) || { nome: id }).nome);
      L.marker([p.lat, p.lon], { icon: L.divIcon({ className: 'mc-pin', html, iconSize: [28, 28], iconAnchor: [14, 14] }), title: p.nome })
        .bindPopup(`<div class="mc-pop"><b>${esc(p.nome)}</b><div class="mc-sub">${esc(p.cidade || '')}${p.tipo ? ' · ' + TIPOS[p.tipo] : ''} · <span class="mc-badge" style="background:#2a9d8f">da comunidade</span></div>
${p.foto_path ? `<img src="${foto(p.foto_path)}" alt="" style="width:100%;border-radius:8px;margin:6px 0">` : ''}${esp.length ? `<div class="mc-sub">${esc(esp.join(', '))}</div>` : ''}${p.comentario ? `<p style="margin:6px 0">${esc(p.comentario)}</p>` : ''}
<div class="mc-sub">Sugerido por ${esc(p.apelido)}</div><a class="mc-go" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" target="_blank" rel="noopener">Como chegar →</a></div>`, { maxWidth: 260 })
        .addTo(map);
    })).catch(() => {});
  }

  async function prepararFoto(file) {
    let img;
    try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); }
    const k = Math.min(1, 1600 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.82));
  }

  function abrir() {
    if (!A.user) { A.open('Entre para sugerir um ponto de pesca.'); return; }
    const centro = map ? map.getCenter() : { lat: -26.99, lng: -48.62 };
    const bg = document.createElement('div'); bg.className = 'au-bg';
    bg.innerHTML = `<div class="au-box cap-form" role="dialog" aria-modal="true" aria-labelledby="sgT"><h2 id="sgT">Sugerir um ponto</h2>
<p>Depois de conferido pela moderação, ele aparece no mapa com o seu apelido.</p>
<form><label for="sgNome">Nome do ponto</label><input id="sgNome" required maxlength="100" placeholder="Ex.: Pedra do Farol">
<div class="cf-2"><div><label for="sgCid">Cidade</label><input id="sgCid" required maxlength="60" placeholder="Ex.: Itajaí"></div>
<div><label for="sgTipo">Tipo</label><select id="sgTipo" required>${Object.entries(TIPOS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div></div>
<label>Onde fica <small class="meta">(arraste o marcador até o lugar)</small></label>
<div class="sg-map" id="sgMap"></div>
<div class="cf-ponto"><input id="sgCoord" readonly aria-label="Coordenadas"><button type="button" class="pd-btn" id="sgGps">📍 Estou aqui</button></div>
<label for="sgEsp">Peixes que saem aqui</label><input id="sgEsp" maxlength="300" autocomplete="off" placeholder="Separe por vírgula: robalo, pampo, sargo…"><small class="meta sg-dica">Escreva do jeito que você chama o peixe.</small>
<label for="sgObs">Dicas e acesso (opcional)</label><textarea id="sgObs" maxlength="1000" rows="3" placeholder="Como chegar, melhor maré, cuidados…"></textarea>
<label for="sgFoto">Foto do lugar (opcional)</label><input id="sgFoto" type="file" accept="image/*">
<button class="pd-btn pri" type="submit">Enviar sugestão</button><div class="au-msg" aria-live="polite"></div></form>
<button type="button" class="au-x" aria-label="Fechar">×</button></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.querySelector('.au-x').onclick = close; bg.addEventListener('click', e => { if (e.target === bg) close(); });
    const f = bg.querySelector('form'), msg = bg.querySelector('.au-msg');
    let pos = { lat: centro.lat, lng: centro.lng }, mk = null, mm = null;
    const mostra = () => { f.sgCoord.value = pos.lat.toFixed(6) + ', ' + pos.lng.toFixed(6); };
    if (window.L) {
      mm = L.map(bg.querySelector('#sgMap'), { zoomControl: true }).setView([pos.lat, pos.lng], map ? Math.max(map.getZoom(), 13) : 13);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imagem © Esri' }).addTo(mm);
      mk = L.marker([pos.lat, pos.lng], { draggable: true }).addTo(mm);
      mk.on('dragend', () => { pos = mk.getLatLng(); mostra(); });
      mm.on('click', e => { pos = e.latlng; mk.setLatLng(pos); mostra(); });
      setTimeout(() => mm.invalidateSize(), 100);
    }
    mostra(); f.sgNome.focus();
    bg.querySelector('#sgGps').onclick = () => navigator.geolocation && navigator.geolocation.getCurrentPosition(g => {
      pos = { lat: g.coords.latitude, lng: g.coords.longitude }; mostra(); if (mk) { mk.setLatLng(pos); mm.setView(pos, 16); }
    }, () => { msg.textContent = 'Sem acesso à localização. Arraste o marcador no mapa.'; }, { enableHighAccuracy: true, timeout: 10000 });
    f.onsubmit = async e => {
      e.preventDefault(); const bt = f.querySelector('[type=submit]'); bt.disabled = true; msg.className = 'au-msg'; msg.textContent = 'Enviando…';
      try {
        let foto_path = null;
        if (f.sgFoto.files[0]) {
          const blob = await prepararFoto(f.sgFoto.files[0]); foto_path = A.user.id + '/ponto-' + Date.now() + '.jpg';
          const c = await A.client(); const up = await c.storage.from('fotos').upload(foto_path, blob, { contentType: 'image/jpeg' }); if (up.error) throw up.error;
        }
        await A.rest('sugestoes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({
          usuario_id: A.user.id, tipo: 'ponto', nome: f.sgNome.value.trim(), cidade: f.sgCid.value.trim(), tipo_ponto: f.sgTipo.value,
          lat: +pos.lat.toFixed(6), lon: +pos.lng.toFixed(6), especies: f.sgEsp.value.split(/[,;\n]+/).map(t => t.trim()).filter(Boolean).slice(0, 20).map(t => {
            const k = window.PDEspecie ? PDEspecie.norm(t) : t.toLowerCase(), e = ESP.find(x => (window.PDEspecie ? PDEspecie.norm(x.nome) : x.nome.toLowerCase()) === k);
            return e ? e.id : (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 40); }),
          comentario: f.sgObs.value.trim() || null, foto_path }) });
        f.innerHTML = '<p><b>Sugestão enviada!</b><br>Obrigado. Assim que a moderação conferir, o ponto aparece no mapa.</p><button type="button" class="pd-btn pri" id="sgOk">Fechar</button>';
        f.querySelector('#sgOk').onclick = close;
      } catch (err) { bt.disabled = false; msg.className = 'au-msg err'; msg.textContent = /Limite/.test(err.message) ? 'Você atingiu o limite de sugestões de hoje.' : 'Não deu certo: ' + err.message; }
    };
  }
  window.PDSugerir = { abrir };
  document.addEventListener('click', e => { if (e.target.closest('[data-sugerir]')) { e.preventDefault(); abrir(); } });
})();
