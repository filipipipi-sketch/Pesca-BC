/* PescaDicas — capturas da comunidade (páginas dos pontos) */
(function () {
  const P = window.PD_PONTO, A = window.PDAuth, ESP = window.PD_ESPECIES_PONTO || [];
  const box = document.getElementById('capturas');
  if (!P || !A || !box) return;
  const C = window.PD_SUPABASE;
  const foto = path => C.url + '/storage/v1/object/public/fotos/' + path;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nomeEsp = id => (ESP.find(e => e.id === id) || (window.PD_TODAS_ESPECIES || []).find(e => e.id === id) || { nome: id }).nome;
  const data = s => new Date(s).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  const minhasConf = new Set();

  box.innerHTML = `<div class="cap-top"><p class="meta" id="capInfo">Carregando capturas…</p><button type="button" class="pd-btn pri" id="capNova">Registrar captura</button></div>
<div id="capMinhas"></div><div class="cap-grid" id="capLista"></div>`;
  const lista = box.querySelector('#capLista'), info = box.querySelector('#capInfo'), minhas = box.querySelector('#capMinhas');

  function card(c, pend) {
    const conf = c.status === 'confirmada' ? '<span class="cap-selo">✓ Confirmada</span>' : '';
    const det = [c.isca && 'Isca: ' + esc(c.isca), c.montagem && 'Montagem: ' + esc(c.montagem), c.solto && 'Solto de volta'].filter(Boolean).join(' · ');
    let acao = '';
    if (pend) acao = `<span class="cap-pend">${c.privacidade === 'privada' ? 'Só você vê' : c.status === 'recusada' ? 'Recusada pela moderação' : 'Aguardando aprovação'}</span>`;
    else if (A.user && A.perfil && c.apelido !== A.perfil.apelido) {
      const j = minhasConf.has(c.id);
      acao = `<button type="button" class="pd-btn cap-conf${j ? ' on' : ''}" data-id="${c.id}" ${j ? 'disabled' : ''}>${j ? '✓ Você confirmou' : 'Confirmo: é ' + esc(nomeEsp(c.especie_id).toLowerCase())}</button>`;
    }
    const n = c.confirmacoes ? `<span class="meta">${c.confirmacoes} confirmação${c.confirmacoes > 1 ? 'ões' : ''}</span>` : '';
    return `<article class="cap"><a href="${foto(c.foto_path)}" target="_blank" rel="noopener"><img src="${foto(c.foto_path)}" alt="${esc(nomeEsp(c.especie_id))} capturado no ponto" loading="lazy"></a>
<div class="cap-b"><div class="cap-h"><b>${esc(nomeEsp(c.especie_id))}</b>${conf}</div>
<span class="meta">${pend ? 'Sua captura' : 'por ' + esc(c.apelido)} · ${data(c.capturado_em)}</span>
${det ? `<p>${det}</p>` : ''}<div class="cap-a">${acao}${n}</div></div></article>`;
  }

  async function carregar() {
    try {
      const r = await A.rest('capturas_publicas?select=*&ponto_id=eq.' + encodeURIComponent(P.id) + '&order=capturado_em.desc&limit=60');
      info.textContent = r.length ? (r.length === 1 ? '1 captura registrada' : r.length + ' capturas registradas') : 'Ainda não tem captura registrada aqui. Seja o primeiro!';
      lista.innerHTML = r.map(c => card(c)).join('');
    } catch (e) { info.textContent = 'Não foi possível carregar as capturas agora.'; console.warn(e); }
  }

  A.onChange(async user => {
    minhasConf.clear(); minhas.innerHTML = '';
    if (user) {
      try {
        const [conf, mine] = await Promise.all([
          A.rest('confirmacoes?select=captura_id&usuario_id=eq.' + user.id),
          A.rest('capturas?select=*&usuario_id=eq.' + user.id + '&ponto_id=eq.' + encodeURIComponent(P.id) + '&or=(status.in.(pendente,recusada),privacidade.eq.privada)&order=capturado_em.desc')
        ]);
        (conf || []).forEach(x => minhasConf.add(x.captura_id));
        if (mine && mine.length) minhas.innerHTML = '<div class="cap-grid">' + mine.map(c => card(c, true)).join('') + '</div>';
      } catch (e) { console.warn(e); }
    }
    carregar();
  });

  lista.addEventListener('click', async e => {
    const b = e.target.closest('.cap-conf'); if (!b) return;
    b.disabled = true;
    try {
      await A.rest('confirmacoes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ captura_id: b.dataset.id, usuario_id: A.user.id, concorda: true }) });
      minhasConf.add(b.dataset.id); carregar();
    } catch (err) { b.disabled = false; alert(/própria/.test(err.message) ? 'Você não pode confirmar a própria captura.' : 'Não deu certo agora. Tente de novo.'); }
  });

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

  box.querySelector('#capNova').onclick = () => {
    if (!A.user) { A.open('Entre para registrar suas capturas neste ponto.'); return; }
    const todas = ESP.concat((window.PD_TODAS_ESPECIES || []).filter(e => !ESP.some(x => x.id === e.id)));
    const opts = todas.map(e => `<option value="${e.id}">${esc(e.nome)}</option>`).join('');
    const agora = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const bg = document.createElement('div'); bg.className = 'au-bg';
    bg.innerHTML = `<div class="au-box cap-form" role="dialog" aria-modal="true"><h2>Registrar captura</h2>
<p>${esc(P.nome || '')}. A foto passa pela moderação antes de aparecer.</p>
<form><label for="cfFoto">Foto do peixe</label><input id="cfFoto" type="file" accept="image/*" required>
<div class="cf-prev" id="cfPrev" hidden></div>
<label for="cfEsp">Espécie</label><select id="cfEsp" required>${opts}</select>
<label for="cfData">Quando</label><input id="cfData" type="datetime-local" required value="${agora}" max="${agora}">
<div class="cf-2"><div><label for="cfIsca">Isca (opcional)</label><input id="cfIsca" maxlength="80" placeholder="camarão vivo, jig…"></div>
<div><label for="cfMont">Montagem (opcional)</label><input id="cfMont" maxlength="80" placeholder="chicote, cabeça de jig…"></div></div>
<label class="cf-chk"><input type="checkbox" id="cfSolto"> Soltei o peixe de volta</label>
<fieldset><legend>Quem vê a posição exata?</legend>
<label class="cf-chk"><input type="radio" name="priv" value="so_local" checked> Só o ponto (recomendado)</label>
<label class="cf-chk"><input type="radio" name="priv" value="publica"> Mostrar minha posição exata</label>
<label class="cf-chk"><input type="radio" name="priv" value="privada"> Só eu (fica no meu diário, não aparece)</label></fieldset>
<button class="pd-btn pri" type="submit">Enviar captura</button><div class="au-msg" aria-live="polite"></div></form>
<button type="button" class="au-x" aria-label="Fechar">×</button></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.querySelector('.au-x').onclick = close; bg.addEventListener('click', e => { if (e.target === bg) close(); });
    const f = bg.querySelector('form'), msg = bg.querySelector('.au-msg'), bt = f.querySelector('button[type=submit]');
    let pos = null;
    f.cfFoto.onchange = () => {
      const fl = f.cfFoto.files[0], pv = bg.querySelector('#cfPrev');
      if (fl) { pv.hidden = false; pv.innerHTML = `<img src="${URL.createObjectURL(fl)}" alt="">`; }
    };
    f.querySelectorAll('[name=priv]').forEach(r => r.onchange = () => {
      if (r.checked && r.value === 'publica' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(p => { pos = p.coords; }, () => { msg.textContent = 'Sem acesso à localização: vamos usar só o ponto.'; });
      }
    });
    f.onsubmit = async e => {
      e.preventDefault(); bt.disabled = true; msg.className = 'au-msg'; msg.textContent = 'Preparando a foto…';
      try {
        const blob = await prepararFoto(f.cfFoto.files[0]);
        const path = A.user.id + '/' + Date.now() + '.jpg';
        msg.textContent = 'Enviando…';
        const c = await A.client();
        const up = await c.storage.from('fotos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
        if (up.error) throw up.error;
        const priv = f.querySelector('[name=priv]:checked').value;
        const row = { usuario_id: A.user.id, ponto_id: P.id, especie_id: f.cfEsp.value, foto_path: path,
          capturado_em: new Date(f.cfData.value).toISOString(), isca: f.cfIsca.value.trim() || null, montagem: f.cfMont.value.trim() || null,
          solto: f.cfSolto.checked, privacidade: priv,
          lat: priv === 'publica' ? (pos ? pos.latitude : P.lat) : P.lat, lon: priv === 'publica' ? (pos ? pos.longitude : P.lon) : P.lon };
        const r = await A.rest('capturas', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
        const st = r && r[0] && r[0].status;
        f.innerHTML = `<p><b>Captura registrada!</b><br>${st === 'publicada' ? 'Ela já aparece na lista do ponto.' : priv === 'privada' ? 'Ela fica guardada só para você.' : 'Assim que a moderação aprovar, ela aparece para todo mundo.'}</p><button type="button" class="pd-btn pri" id="cfOk">Fechar</button>`;
        f.querySelector('#cfOk').onclick = () => location.reload();
      } catch (err) {
        bt.disabled = false; msg.className = 'au-msg err';
        msg.textContent = /Limite/.test(err.message) ? 'Você atingiu o limite de capturas por hora.' : 'Não deu certo: ' + (err.message || err);
      }
    };
  };
  // Atalho "Registrar captura" do header e da barra do celular: neste ponto, abre o formulário direto
  const abrir = () => { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); box.querySelector('#capNova').click(); };
  document.querySelectorAll('[data-captura]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); abrir(); }));
  if (location.hash === '#registrar') {
    let feito = false;
    A.onChange(() => { if (feito) return; feito = true; history.replaceState(null, '', location.pathname); setTimeout(abrir, 300); });
  }
})();
