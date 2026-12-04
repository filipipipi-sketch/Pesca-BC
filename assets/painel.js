/* PescaDicas — Painel do dono: resumo, aprovações (moderar.js), banners e usuários */
(function () {
  const A = window.PDAuth, C = window.PD_SUPABASE;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const arte = p => C.url + '/storage/v1/object/public/banners/' + p;
  const dataBR = d => d ? new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('pt-BR') : '—';
  const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const ESPACOS = {
    topo: ['Topo do site', 'faixa abaixo do menu, em todas as páginas · arte 1200 × 200 px'],
    ponto: ['Páginas dos pontos', 'coluna ao lado do mapa do ponto · arte 600 × 500 px'],
    artigo: ['Artigos', 'coluna ao lado do texto · arte 600 × 500 px'],
    mapa: ['Página do mapa', 'abaixo do mapa · arte 1200 × 300 px']
  };
  const PAPEIS = { pescador: 'Pescador', confirmado: 'Pescador confirmado', moderador: 'Moderador', dono: 'Dono' };
  let dono = false, banners = [], usuarios = [];

  A.onChange(async (user, perfil) => {
    const ac = $('pnAcesso');
    if (!user) { ac.innerHTML = '<p>Entre com a sua conta para abrir o painel.</p><button class="pd-btn pri" type="button" id="pnEnt">Entrar</button>'; $('pnEnt').onclick = () => A.open(); $('pnApp').hidden = true; return; }
    if (!perfil || !['dono', 'moderador'].includes(perfil.papel)) { ac.innerHTML = '<p>Esta área é só para a equipe do PescaDicas.</p>'; $('pnApp').hidden = true; return; }
    dono = perfil.papel === 'dono';
    ac.hidden = true; $('pnApp').hidden = false;
    document.querySelectorAll('[data-dono]').forEach(el => el.hidden = !dono);
    aba(); resumo();
  });

  // ---------- abas ----------
  function aba() {
    let t = (location.hash || '#aprovacoes').slice(1);
    if (!['aprovacoes', 'banners', 'usuarios'].includes(t) || (!dono && t !== 'aprovacoes')) t = 'aprovacoes';
    document.querySelectorAll('.pn-sec').forEach(s => s.hidden = s.id !== 'pn-' + t);
    document.querySelectorAll('.pn-tabs a').forEach(a => a.setAttribute('aria-current', a.dataset.pn === t ? 'page' : 'false'));
    if (t === 'banners') carregarBanners();
    if (t === 'usuarios') carregarUsuarios();
  }
  window.addEventListener('hashchange', aba);

  async function resumo() {
    const q = p => A.rest(p).then(r => (r || []).length).catch(() => 0);
    const [caps, pts, den] = await Promise.all([q('capturas?select=id&status=eq.pendente&privacidade=neq.privada'), q('sugestoes?select=id&status=eq.pendente'), q('denuncias?select=id&status=eq.aberta')]);
    let h = `<a href="#aprovacoes" class="pn-card${caps ? ' alerta' : ''}"><b>${caps}</b><span>capturas para aprovar</span></a>
<a href="#aprovacoes" class="pn-card${pts ? ' alerta' : ''}"><b>${pts}</b><span>pontos sugeridos</span></a>
<a href="#aprovacoes" class="pn-card${den ? ' alerta' : ''}"><b>${den}</b><span>denúncias abertas</span></a>`;
    if (dono) {
      try {
        const [bs, us] = await Promise.all([A.rest('banners?select=inicio,fim,ativo'), A.rest('rpc/lista_usuarios', { method: 'POST', body: '{}' })]);
        const h0 = hoje(), noAr = bs.filter(b => b.ativo && b.inicio <= h0 && b.fim >= h0).length;
        const vence = bs.filter(b => b.ativo && b.fim >= h0 && (new Date(b.fim) - new Date(h0)) / 864e5 <= 7).length;
        const ativos = us.filter(u => u.ultimo_acesso && Date.now() - new Date(u.ultimo_acesso) < 30 * 864e5).length;
        h += `<a href="#banners" class="pn-card${vence ? ' alerta' : ''}"><b>${noAr}</b><span>banners no ar${vence ? ` · ${vence} vencendo em 7 dias` : ''}</span></a>
<a href="#usuarios" class="pn-card"><b>${ativos}</b><span>usuários ativos (30 dias) de ${us.length}</span></a>`;
      } catch (e) { console.warn(e); }
    }
    $('pnResumo').innerHTML = h;
  }

  // ---------- banners ----------
  function situacao(b) {
    const h0 = hoje();
    if (!b.ativo) return ['pausado', 'Pausado'];
    if (b.fim < h0) return ['vencido', 'Vencido'];
    if (b.inicio > h0) return ['agendado', 'Começa ' + dataBR(b.inicio)];
    const d = Math.round((new Date(b.fim) - new Date(h0)) / 864e5);
    return [d <= 7 ? 'vencendo' : 'noar', d === 0 ? 'No ar · termina hoje' : `No ar · ${d} dia${d > 1 ? 's' : ''} restantes`];
  }
  async function carregarBanners() {
    const el = $('pn-banners'); el.innerHTML = '<p class="meta">Carregando…</p>';
    try { banners = await A.rest('banners?select=*&order=fim.desc'); } catch (e) { el.innerHTML = '<p>Não foi possível carregar: ' + esc(e.message) + '</p>'; return; }
    const ord = { vencendo: 0, noar: 1, agendado: 2, pausado: 3, vencido: 4 };
    banners.sort((a, b) => ord[situacao(a)[0]] - ord[situacao(b)[0]]);
    el.innerHTML = `<div class="pn-head"><h2 class="pd-h2">Banners</h2><button class="pd-btn pri" type="button" id="banNovo">+ Novo banner</button></div>
<p class="meta">Cada espaço sem cliente mostra "Anuncie aqui". Vários banners no mesmo espaço se revezam.</p>
${banners.length ? `<div class="pn-bans">${banners.map(b => { const [cl, tx] = situacao(b); return `<article class="pn-ban">
<img src="${arte(b.arte_path)}" alt="" loading="lazy">
<div><div class="cap-h"><b>${esc(b.cliente)}</b><span class="pn-st ${cl}">${tx}</span></div>
<p class="meta">${esc(ESPACOS[b.espaco] ? ESPACOS[b.espaco][0] : b.espaco)} · ${dataBR(b.inicio)} a ${dataBR(b.fim)}${b.valor ? ' · R$ ' + Number(b.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''}</p>
<p class="meta">${[b.contato, b.telefone, b.email].filter(Boolean).map(esc).join(' · ') || 'Sem contato cadastrado'}</p>
<p class="meta">${b.link ? `<a href="${esc(b.link)}" target="_blank" rel="noopener">${esc(b.link.replace(/^https?:\/\//, ''))}</a> · ` : ''}${b.cliques} clique${b.cliques === 1 ? '' : 's'}</p>
<div class="cap-a">${b.telefone ? `<a class="pd-btn" href="https://wa.me/55${esc(b.telefone.replace(/\D/g, '').replace(/^55/, ''))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<button class="pd-btn" data-ban-ed="${b.id}">Editar</button><button class="pd-btn" data-ban-pausa="${b.id}">${b.ativo ? 'Pausar' : 'Reativar'}</button></div></div></article>`; }).join('')}</div>` : '<p class="meta">Nenhum banner cadastrado ainda.</p>'}`;
    $('banNovo').onclick = () => formBanner();
  }
  $('pn-banners') && $('pn-banners').addEventListener('click', async e => {
    const ed = e.target.closest('[data-ban-ed]'), pa = e.target.closest('[data-ban-pausa]');
    if (ed) formBanner(banners.find(b => b.id === ed.dataset.banEd));
    if (pa) { const b = banners.find(x => x.id === pa.dataset.banPausa); pa.disabled = true;
      try { await A.rest('banners?id=eq.' + b.id, { method: 'PATCH', body: JSON.stringify({ ativo: !b.ativo }) }); carregarBanners(); resumo(); } catch (err) { alert('Não deu certo: ' + err.message); pa.disabled = false; } }
  });

  function formBanner(b) {
    b = b || null;
    const fim30 = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
    const bg = document.createElement('div'); bg.className = 'au-bg';
    bg.innerHTML = `<div class="au-box cap-form" role="dialog" aria-modal="true" aria-labelledby="bnT"><h2 id="bnT">${b ? 'Editar banner' : 'Novo banner'}</h2>
<form><label for="bnEsp">Espaço</label><select id="bnEsp" required>${Object.entries(ESPACOS).map(([k, [n]]) => `<option value="${k}"${b && b.espaco === k ? ' selected' : ''}>${n}</option>`).join('')}</select>
<p class="meta" id="bnEspDica"></p>
<label for="bnArte">${b ? 'Trocar a arte (opcional)' : 'Arte do banner'}</label><input id="bnArte" type="file" accept="image/png,image/jpeg,image/webp,image/gif"${b ? '' : ' required'}>
<div class="cf-prev" id="bnPrev"${b ? '' : ' hidden'}>${b ? `<img src="${arte(b.arte_path)}" alt="">` : ''}</div>
<label for="bnCli">Cliente</label><input id="bnCli" required maxlength="100" value="${esc(b ? b.cliente : '')}" placeholder="Nome da empresa">
<label for="bnLink">Site ou link do cliente</label><input id="bnLink" type="url" maxlength="300" value="${esc(b && b.link || '')}" placeholder="https://… ou link do WhatsApp">
<div class="cf-2"><div><label for="bnCont">Contato</label><input id="bnCont" maxlength="100" value="${esc(b && b.contato || '')}" placeholder="Nome da pessoa"></div>
<div><label for="bnTel">Telefone</label><input id="bnTel" type="tel" maxlength="30" value="${esc(b && b.telefone || '')}" placeholder="(47) 99999-9999"></div></div>
<label for="bnMail">E-mail (opcional)</label><input id="bnMail" type="email" maxlength="120" value="${esc(b && b.email || '')}">
<div class="cf-2"><div><label for="bnIni">Início</label><input id="bnIni" type="date" required value="${b ? b.inicio : hoje()}"></div>
<div><label for="bnFim">Término</label><input id="bnFim" type="date" required value="${b ? b.fim : fim30}"></div></div>
<div class="cf-2"><div><label for="bnVal">Valor do contrato (opcional)</label><input id="bnVal" type="number" min="0" step="0.01" value="${b && b.valor != null ? b.valor : ''}" placeholder="R$"></div>
<div><label for="bnAlt">Texto alternativo</label><input id="bnAlt" maxlength="150" value="${esc(b && b.texto_alt || '')}" placeholder="O que a arte diz"></div></div>
<label for="bnObs">Anotações (só você vê)</label><textarea id="bnObs" maxlength="500" rows="2">${esc(b && b.observacao || '')}</textarea>
<button class="pd-btn pri" type="submit">${b ? 'Salvar' : 'Colocar no ar'}</button>${b ? '<button type="button" class="pd-btn cf-apagar" id="bnDel">Apagar banner</button>' : ''}<div class="au-msg" aria-live="polite"></div></form>
<button type="button" class="au-x" aria-label="Fechar">×</button></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.querySelector('.au-x').onclick = close; bg.addEventListener('click', e => { if (e.target === bg) close(); });
    const f = bg.querySelector('form'), msg = bg.querySelector('.au-msg');
    const dica = () => { bg.querySelector('#bnEspDica').textContent = 'Onde aparece: ' + ESPACOS[f.bnEsp.value][1]; };
    f.bnEsp.onchange = dica; dica();
    f.bnArte.onchange = () => { const fl = f.bnArte.files[0], pv = bg.querySelector('#bnPrev'); if (fl) { pv.hidden = false; pv.innerHTML = `<img src="${URL.createObjectURL(fl)}" alt="">`; } };
    if (b) bg.querySelector('#bnDel').onclick = async () => {
      if (!confirm(`Apagar o banner de ${b.cliente}? Não dá para desfazer.`)) return;
      try { await A.rest('banners?id=eq.' + b.id, { method: 'DELETE' }); try { (await A.client()).storage.from('banners').remove([b.arte_path]); } catch (e) {} close(); carregarBanners(); resumo(); }
      catch (err) { msg.className = 'au-msg err'; msg.textContent = 'Não deu certo: ' + err.message; }
    };
    f.onsubmit = async e => {
      e.preventDefault(); const bt = f.querySelector('[type=submit]'); bt.disabled = true; msg.className = 'au-msg'; msg.textContent = 'Salvando…';
      try {
        if (f.bnFim.value < f.bnIni.value) throw new Error('o término é antes do início');
        let arte_path = b ? b.arte_path : null;
        const fl = f.bnArte.files[0];
        if (fl) {
          if (fl.size > 2 * 1024 * 1024) throw new Error('a arte passa de 2 MB; diminua o arquivo');
          const ext = (fl.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z]/g, '');
          arte_path = Date.now() + '-' + f.bnCli.value.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').slice(0, 30) + '.' + ext;
          const up = await (await A.client()).storage.from('banners').upload(arte_path, fl, { contentType: fl.type });
          if (up.error) throw up.error;
        }
        const row = { espaco: f.bnEsp.value, arte_path, cliente: f.bnCli.value.trim(), link: f.bnLink.value.trim() || null, contato: f.bnCont.value.trim() || null,
          telefone: f.bnTel.value.trim() || null, email: f.bnMail.value.trim() || null, inicio: f.bnIni.value, fim: f.bnFim.value,
          valor: f.bnVal.value === '' ? null : +f.bnVal.value, texto_alt: f.bnAlt.value.trim() || null, observacao: f.bnObs.value.trim() || null };
        if (b) await A.rest('banners?id=eq.' + b.id, { method: 'PATCH', body: JSON.stringify(row) });
        else await A.rest('banners', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(row) });
        if (b && fl && b.arte_path !== arte_path) { try { (await A.client()).storage.from('banners').remove([b.arte_path]); } catch (e) {} }
        close(); carregarBanners(); resumo();
      } catch (err) { bt.disabled = false; msg.className = 'au-msg err'; msg.textContent = 'Não deu certo: ' + (err.message || err); }
    };
  }

  // ---------- usuários ----------
  async function carregarUsuarios() {
    const el = $('pn-usuarios'); el.innerHTML = '<p class="meta">Carregando…</p>';
    try { usuarios = await A.rest('rpc/lista_usuarios', { method: 'POST', body: '{}' }); } catch (e) { el.innerHTML = '<p>Não foi possível carregar: ' + esc(e.message) + '</p>'; return; }
    const quando = d => { if (!d) return 'nunca'; const dias = Math.floor((Date.now() - new Date(d)) / 864e5); return dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`; };
    el.innerHTML = `<div class="pn-head"><h2 class="pd-h2">Usuários (${usuarios.length})</h2><input type="search" id="usBusca" class="mc-in" placeholder="Buscar apelido ou e-mail" aria-label="Buscar usuário"></div>
<p class="meta"><b>Pescador confirmado</b> publica capturas sem passar pela fila. <b>Moderador</b> aprova capturas, pontos e denúncias, mas não vê banners nem usuários.</p>
<div class="pn-tabela"><table><thead><tr><th>Apelido</th><th>E-mail</th><th>Último acesso</th><th>Capturas</th><th>Papel</th></tr></thead><tbody>
${usuarios.map(u => `<tr data-busca="${esc((u.apelido + ' ' + u.email).toLowerCase())}"><td><b>${esc(u.apelido)}</b>${u.cidade ? `<br><small class="meta">${esc(u.cidade)}</small>` : ''}</td><td>${esc(u.email)}</td><td>${quando(u.ultimo_acesso)}</td><td>${u.capturas}</td>
<td>${u.papel === 'dono' ? 'Dono' : `<select data-papel="${u.id}" aria-label="Papel de ${esc(u.apelido)}">${['pescador', 'confirmado', 'moderador'].map(p => `<option value="${p}"${u.papel === p ? ' selected' : ''}>${PAPEIS[p]}</option>`).join('')}</select>`}</td></tr>`).join('')}
</tbody></table></div>`;
    $('usBusca').oninput = e => { const q = e.target.value.toLowerCase(); el.querySelectorAll('tbody tr').forEach(tr => tr.hidden = !tr.dataset.busca.includes(q)); };
  }
  $('pn-usuarios') && $('pn-usuarios').addEventListener('change', async e => {
    const s = e.target.closest('[data-papel]'); if (!s) return;
    const u = usuarios.find(x => x.id === s.dataset.papel), antes = u.papel;
    if (!confirm(`Mudar ${u.apelido} para "${PAPEIS[s.value]}"?`)) { s.value = antes; return; }
    s.disabled = true;
    try { await A.rest('perfis?id=eq.' + u.id, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ papel: s.value }) }).then(r => { if (!r || !r[0] || r[0].papel !== s.value) throw new Error('o banco não aceitou a mudança'); }); u.papel = s.value; }
    catch (err) { alert('Não deu certo: ' + err.message); s.value = antes; }
    s.disabled = false;
  });
})();
