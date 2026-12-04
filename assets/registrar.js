/* PescaDicas — formulário "Registrar captura", disponível em todas as páginas.
   Abre pelo botão do header, pela barra do celular ([data-captura]) ou pelo endereço #registrar. */
(function () {
  const A = window.PDAuth, B = window.PD_BASE || '';
  const PTS = window.PD_PONTOS_MIN || [], ESP = window.PD_ESPECIES_MIN || [];
  if (!A) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const FOTO = p => window.PD_SUPABASE.url + '/storage/v1/object/public/fotos/' + p;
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
  // Espécie: campo livre com sugestões (as conhecidas + as que a comunidade já escreveu)
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  let usadas = [];
  A.rest('especies_usadas?select=nome&order=vezes.desc&limit=200').then(r => { usadas = (r || []).map(x => x.nome); }).catch(() => {});
  function opcoesEspecie(pontoId) {
    const p = PTS.find(x => x.id === pontoId), daqui = p ? p.especies : [];
    const nomes = ESP.filter(e => daqui.includes(e.id)).concat(ESP.filter(e => !daqui.includes(e.id))).map(e => e.nome);
    usadas.forEach(n => { if (!nomes.some(x => norm(x) === norm(n))) nomes.push(n); });
    return nomes.map(n => `<option value="${esc(n)}">`).join('');
  }
  // devolve {especie_id, especie_nome}: conhecida vira código; o resto fica como escrito
  function resolverEspecie(txt) {
    const t = txt.trim().replace(/\s+/g, ' '), k = norm(t);
    const e = ESP.find(x => norm(x.nome) === k || norm(x.id) === k);
    if (e) return { especie_id: e.id, especie_nome: null };
    return { especie_id: 'outro', especie_nome: t.charAt(0).toUpperCase() + t.slice(1) };
  }
  window.PDEspecie = { nome: c => c.especie_nome || ((ESP.find(e => e.id === c.especie_id) || {}).nome) || c.especie_id, norm };

  function abrir(pontoId, cap) {
    if (!A.user) { A.open('Entre para registrar suas capturas.'); return; }
    const ed = cap || null, mod = A.perfil && ['dono', 'moderador'].includes(A.perfil.papel);
    if (ed) pontoId = ed.ponto_id;
    const local = d => new Date(new Date(d).getTime() - new Date(d).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    const agora = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    const bg = document.createElement('div'); bg.className = 'au-bg';
    bg.innerHTML = `<div class="au-box cap-form" role="dialog" aria-modal="true" aria-labelledby="cfT"><h2 id="cfT">${ed ? 'Editar captura' : 'Registrar captura'}</h2>
<p>${ed && mod ? 'Você pode corrigir qualquer informação.' : ed && ed.status !== 'pendente' ? 'Ao salvar, a captura volta para a moderação antes de aparecer de novo.' : 'A foto passa pela moderação antes de aparecer para todo mundo.'}</p>
<form><label for="cfPonto">Onde foi</label>
<div class="cf-ponto"><select id="cfPonto" required>${opcoesPonto(pontoId)}</select><button type="button" class="pd-btn" id="cfPerto">📍 Estou aqui</button></div>
<label for="cfFoto">${ed ? 'Trocar a foto (opcional)' : 'Foto do peixe'}</label><input id="cfFoto" type="file" accept="image/*"${ed ? '' : ' required'}>
<div class="cf-prev" id="cfPrev"${ed ? '' : ' hidden'}>${ed ? `<img src="${FOTO(ed.foto_path)}" alt="Foto atual">` : ''}</div>
<label for="cfEsp">Peixe</label><input id="cfEsp" list="cfEspLista" required maxlength="60" autocomplete="off" placeholder="Escreva o peixe: robalo, pampo, sargo…"><datalist id="cfEspLista">${opcoesEspecie(pontoId)}</datalist>
<fieldset class="cf-isca"><legend>Tipo de isca</legend><label class="cf-chk"><input type="radio" name="tipoIsca" value="natural"${ed && ed.tipo_isca === 'natural' ? ' checked' : ''}> Natural</label><label class="cf-chk"><input type="radio" name="tipoIsca" value="artificial"${ed && ed.tipo_isca === 'artificial' ? ' checked' : ''}> Artificial</label></fieldset>
<label for="cfData">Quando</label><input id="cfData" type="datetime-local" required value="${ed ? local(ed.capturado_em) : agora}" max="${agora}">
<div class="cf-2"><div><label for="cfIsca">Qual isca (opcional)</label><input id="cfIsca" maxlength="80" placeholder="camarão vivo, jig, meia-água…" value="${esc(ed && ed.isca || '')}"></div>
<div><label for="cfMont">Montagem (opcional)</label><input id="cfMont" maxlength="80" placeholder="chicote, cabeça de jig…" value="${esc(ed && ed.montagem || '')}"></div></div>
<label for="cfObs">Descrição (opcional)</label><textarea id="cfObs" maxlength="500" rows="3" placeholder="Como foi: maré, horário, tamanho, a briga…">${esc(ed && ed.observacao || '')}</textarea>
<label class="cf-chk"><input type="checkbox" id="cfSolto"${ed && ed.solto ? ' checked' : ''}> Soltei o peixe de volta</label>
<fieldset><legend>Quem vê a posição exata?</legend>
<label class="cf-chk"><input type="radio" name="priv" value="so_local" checked> Só o ponto (recomendado)</label>
<label class="cf-chk"><input type="radio" name="priv" value="publica"> Mostrar minha posição exata</label>
<label class="cf-chk"><input type="radio" name="priv" value="privada"> Só eu (fica guardada, não aparece)</label></fieldset>
<button class="pd-btn pri" type="submit">${ed ? 'Salvar alterações' : 'Enviar captura'}</button>${ed ? '<button type="button" class="pd-btn cf-apagar" id="cfApagar">Apagar captura</button>' : ''}<div class="au-msg" aria-live="polite"></div></form>
<button type="button" class="au-x" aria-label="Fechar">×</button></div>`;
    document.body.appendChild(bg);
    const close = () => { bg.remove(); document.removeEventListener('keydown', k); };
    const k = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', k);
    bg.querySelector('.au-x').onclick = close; bg.addEventListener('click', e => { if (e.target === bg) close(); });
    const f = bg.querySelector('form'), msg = bg.querySelector('.au-msg'), bt = f.querySelector('button[type=submit]');
    let pos = null;
    if (ed) {
      f.cfEsp.value = PDEspecie.nome(ed);
      const pr = f.querySelector(`[name=priv][value=${ed.privacidade}]`); if (pr) pr.checked = true;
      bg.querySelector('#cfApagar').onclick = async () => {
        if (!confirm('Apagar esta captura? A foto também será apagada e não dá para desfazer.')) return;
        try {
          await A.rest('capturas?id=eq.' + ed.id, { method: 'DELETE' });
          try { const c = await A.client(); await c.storage.from('fotos').remove([ed.foto_path]); } catch (e) {}
          location.reload();
        } catch (err) { msg.className = 'au-msg err'; msg.textContent = 'Não deu certo: ' + err.message; }
      };
    }
    (pontoId ? f.cfFoto : f.cfPonto).focus();

    f.cfPonto.onchange = () => { bg.querySelector('#cfEspLista').innerHTML = opcoesEspecie(f.cfPonto.value); };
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
        let path = ed ? ed.foto_path : null;
        if (f.cfFoto.files[0]) {
          const blob = await prepararFoto(f.cfFoto.files[0]);
          path = A.user.id + '/' + Date.now() + '.jpg';
          msg.textContent = 'Enviando a foto…';
          const c = await A.client();
          const up = await c.storage.from('fotos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
          if (up.error) throw up.error;
        }
        msg.textContent = 'Salvando…';
        const priv = f.querySelector('[name=priv]:checked').value, exata = priv === 'publica' && pos;
        const row = { ponto_id: P.id, observacao: f.cfObs.value.trim() || null, ...resolverEspecie(f.cfEsp.value), tipo_isca: (f.querySelector('[name=tipoIsca]:checked') || {}).value || null, foto_path: path,
          capturado_em: new Date(f.cfData.value).toISOString(), isca: f.cfIsca.value.trim() || null, montagem: f.cfMont.value.trim() || null,
          solto: f.cfSolto.checked, privacidade: priv, lat: exata ? pos.latitude : P.lat, lon: exata ? pos.longitude : P.lon };
        if (!ed) row.usuario_id = A.user.id;
        if (ed && ed.privacidade === 'publica' && priv === 'publica' && !pos) { row.lat = ed.lat; row.lon = ed.lon; }
        const r = ed
          ? await A.rest('capturas?id=eq.' + ed.id, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) })
          : await A.rest('capturas', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
        if (ed && path !== ed.foto_path) { try { const c = await A.client(); await c.storage.from('fotos').remove([ed.foto_path]); } catch (e) {} }
        const st = r && r[0] && r[0].status, aqui = window.PD_PONTO && window.PD_PONTO.id === P.id;
        f.innerHTML = `<p><b>${ed ? 'Alterações salvas!' : 'Captura registrada!'}</b><br>${st === 'pendente' && ed && !mod ? 'Ela voltou para a moderação e aparece de novo assim que for aprovada.' : ['publicada', 'confirmada'].includes(st) ? 'Ela já aparece na página do ponto.' : priv === 'privada' ? 'Ela fica guardada só para você.' : 'Assim que a moderação aprovar, ela aparece para todo mundo.'}</p>
${aqui || ed ? '<button type="button" class="pd-btn pri" id="cfOk">Fechar</button>' : `<a class="pd-btn pri" href="${B}pontos/${encodeURIComponent(P.id)}.html#capturas">Ver no ponto ${esc(P.nome)}</a>`}`;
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
