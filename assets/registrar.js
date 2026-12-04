/* PescaDicas — formulário "Registrar captura", disponível em todas as páginas.
   Abre pelo botão do header, pela barra do celular ([data-captura]) ou pelo endereço #registrar. */
(function () {
  const A = window.PDAuth, B = window.PD_BASE || '';
  const PTS = window.PD_PONTOS_MIN || [], ESP = window.PD_ESPECIES_MIN || [];
  if (!A) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const dist = (a, b, c, d) => { const R = Math.PI / 180, x = (d - b) * R * Math.cos((a + c) / 2 * R), y = (c - a) * R; return Math.sqrt(x * x + y * y) * 6371; };

  // Reduz a foto e apaga os dados escondidos (GPS, aparelho) redesenhando num canvas
  async function prepararFoto(file) {
    let img;
    try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); }
    const max = 1600, k = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.82));
  }

  function opcoesPonto(sel) {
    const of = PTS.filter(p => p.situacao === 'publicado'), conf = PTS.filter(p => p.situacao !== 'publicado');
    const o = p => `<option value="${esc(p.id)}"${p.id === sel ? ' selected' : ''}>${esc(p.nome)} · ${esc(p.cidade)}</option>`;
    return `<option value="">Escolha o ponto</option><optgroup label="Pontos oficiais">${of.map(o).join('')}</optgroup>${conf.length ? `<optgroup label="A confirmar">${conf.map(o).join('')}</optgroup>` : ''}`;
  }
  function opcoesEspecie(pontoId) {
    const p = PTS.find(x => x.id === pontoId), daqui = p ? p.especies : [];
    const ord = ESP.filter(e => daqui.includes(e.id)).concat(ESP.filter(e => !daqui.includes(e.id)));
    return ord.map(e => `<option value="${esc(e.id)}">${esc(e.nome)}</option>`).join('');
  }

  function abrir(pontoId) {
    if (!A.user) { A.open('Entre para registrar suas capturas.'); return; }
    const agora = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    const bg = document.createElement('div'); bg.className = 'au-bg';
    bg.innerHTML = `<div class="au-box cap-form" role="dialog" aria-modal="true" aria-labelledby="cfT"><h2 id="cfT">Registrar captura</h2>
<p>A foto passa pela moderação antes de aparecer para todo mundo.</p>
<form><label for="cfPonto">Onde foi</label>
<div class="cf-ponto"><select id="cfPonto" required>${opcoesPonto(pontoId)}</select><button type="button" class="pd-btn" id="cfPerto">📍 Estou aqui</button></div>
<label for="cfFoto">Foto do peixe</label><input id="cfFoto" type="file" accept="image/*" required>
<div class="cf-prev" id="cfPrev" hidden></div>
<label for="cfEsp">Espécie</label><select id="cfEsp" required>${opcoesEspecie(pontoId)}</select>
<label for="cfData">Quando</label><input id="cfData" type="datetime-local" required value="${agora}" max="${agora}">
<div class="cf-2"><div><label for="cfIsca">Isca (opcional)</label><input id="cfIsca" maxlength="80" placeholder="camarão vivo, jig…"></div>
<div><label for="cfMont">Montagem (opcional)</label><input id="cfMont" maxlength="80" placeholder="chicote, cabeça de jig…"></div></div>
<label class="cf-chk"><input type="checkbox" id="cfSolto"> Soltei o peixe de volta</label>
<fieldset><legend>Quem vê a posição exata?</legend>
<label class="cf-chk"><input type="radio" name="priv" value="so_local" checked> Só o ponto (recomendado)</label>
<label class="cf-chk"><input type="radio" name="priv" value="publica"> Mostrar minha posição exata</label>
<label class="cf-chk"><input type="radio" name="priv" value="privada"> Só eu (fica guardada, não aparece)</label></fieldset>
<button class="pd-btn pri" type="submit">Enviar captura</button><div class="au-msg" aria-live="polite"></div></form>
<button type="button" class="au-x" aria-label="Fechar">×</button></div>`;
    document.body.appendChild(bg);
    const close = () => { bg.remove(); document.removeEventListener('keydown', k); };
    const k = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', k);
    bg.querySelector('.au-x').onclick = close; bg.addEventListener('click', e => { if (e.target === bg) close(); });
    const f = bg.querySelector('form'), msg = bg.querySelector('.au-msg'), bt = f.querySelector('button[type=submit]');
    let pos = null;
    (pontoId ? f.cfFoto : f.cfPonto).focus();

    f.cfPonto.onchange = () => { f.cfEsp.innerHTML = opcoesEspecie(f.cfPonto.value); };
    bg.querySelector('#cfPerto').onclick = () => {
      if (!navigator.geolocation) { msg.textContent = 'Este aparelho não informa a localização.'; return; }
      msg.className = 'au-msg'; msg.textContent = 'Procurando o ponto mais perto…';
      navigator.geolocation.getCurrentPosition(g => {
        pos = g.coords;
        const perto = PTS.map(p => ({ p, d: dist(pos.latitude, pos.longitude, p.lat, p.lon) })).sort((a, b) => a.d - b.d)[0];
        if (perto && perto.d < 3) { f.cfPonto.value = perto.p.id; f.cfPonto.onchange(); msg.textContent = `Ponto mais perto: ${perto.p.nome} (${perto.d < 1 ? Math.round(perto.d * 1000) + ' m' : perto.d.toFixed(1).replace('.', ',') + ' km'}).`; }
        else msg.textContent = 'Nenhum ponto cadastrado perto de você. Escolha na lista ou sugira o ponto pelo contato.';
      }, () => { msg.textContent = 'Sem acesso à localização. Escolha o ponto na lista.'; }, { enableHighAccuracy: true, timeout: 10000 });
    };
    f.cfFoto.onchange = () => {
      const fl = f.cfFoto.files[0], pv = bg.querySelector('#cfPrev');
      if (fl) { pv.hidden = false; pv.innerHTML = `<img src="${URL.createObjectURL(fl)}" alt="">`; }
    };
    f.querySelectorAll('[name=priv]').forEach(r => r.onchange = () => {
      if (r.checked && r.value === 'publica' && !pos && navigator.geolocation)
        navigator.geolocation.getCurrentPosition(g => { pos = g.coords; }, () => { msg.textContent = 'Sem acesso à localização: vamos usar a posição do ponto.'; });
    });
    f.onsubmit = async e => {
      e.preventDefault(); bt.disabled = true; msg.className = 'au-msg'; msg.textContent = 'Preparando a foto…';
      const P = PTS.find(x => x.id === f.cfPonto.value);
      try {
        if (!P) throw new Error('escolha o ponto');
        const blob = await prepararFoto(f.cfFoto.files[0]);
        const path = A.user.id + '/' + Date.now() + '.jpg';
        msg.textContent = 'Enviando…';
        const c = await A.client();
        const up = await c.storage.from('fotos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
        if (up.error) throw up.error;
        const priv = f.querySelector('[name=priv]:checked').value, exata = priv === 'publica' && pos;
        const row = { usuario_id: A.user.id, ponto_id: P.id, especie_id: f.cfEsp.value, foto_path: path,
          capturado_em: new Date(f.cfData.value).toISOString(), isca: f.cfIsca.value.trim() || null, montagem: f.cfMont.value.trim() || null,
          solto: f.cfSolto.checked, privacidade: priv, lat: exata ? pos.latitude : P.lat, lon: exata ? pos.longitude : P.lon };
        const r = await A.rest('capturas', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
        const st = r && r[0] && r[0].status, aqui = window.PD_PONTO && window.PD_PONTO.id === P.id;
        f.innerHTML = `<p><b>Captura registrada!</b><br>${st === 'publicada' ? 'Ela já aparece na página do ponto.' : priv === 'privada' ? 'Ela fica guardada só para você.' : 'Assim que a moderação aprovar, ela aparece para todo mundo.'}</p>
${aqui ? '<button type="button" class="pd-btn pri" id="cfOk">Fechar</button>' : `<a class="pd-btn pri" href="${B}pontos/${encodeURIComponent(P.id)}.html#capturas">Ver no ponto ${esc(P.nome)}</a>`}`;
        const ok = f.querySelector('#cfOk'); if (ok) ok.onclick = () => location.reload();
      } catch (err) {
        bt.disabled = false; msg.className = 'au-msg err';
        msg.textContent = /Limite/.test(err.message) ? 'Você atingiu o limite de capturas por hora.' : 'Não deu certo: ' + (err.message || err);
      }
    };
  }
  window.PDRegistrar = { abrir };

  const pontoAtual = () => window.PD_PONTO ? window.PD_PONTO.id : '';
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-captura]'); if (!a) return;
    e.preventDefault(); abrir(pontoAtual());
  });
  if (location.hash === '#registrar') {
    let feito = false;
    A.onChange(() => { if (feito) return; feito = true; history.replaceState(null, '', location.pathname + location.search); abrir(pontoAtual()); });
  }
})();
