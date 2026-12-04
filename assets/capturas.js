/* PescaDicas — capturas da comunidade (páginas dos pontos) */
(function () {
  const P = window.PD_PONTO, A = window.PDAuth, ESP = window.PD_ESPECIES_PONTO || [];
  const box = document.getElementById('capturas');
  if (!P || !A || !box) return;
  const C = window.PD_SUPABASE;
  const foto = path => C.url + '/storage/v1/object/public/fotos/' + path;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nomeEsp0 = id => (ESP.find(e => e.id === id) || (window.PD_TODAS_ESPECIES || []).find(e => e.id === id) || { nome: id }).nome;
  const nomeEsp = c => c.especie_nome || nomeEsp0(c.especie_id);
  const iscaTxt = c => { const t = c.tipo_isca === 'artificial' ? 'Isca artificial' : c.tipo_isca === 'natural' ? 'Isca natural' : 'Isca'; return c.isca ? t + ': ' + esc(c.isca) : (c.tipo_isca ? t : ''); };
  const data = s => new Date(s).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  const minhasConf = new Set();

  box.innerHTML = `<div class="cap-top"><p class="meta" id="capInfo">Carregando capturas…</p><button type="button" class="pd-btn pri" id="capNova">Registrar captura</button></div>
<div id="capMinhas"></div><div class="cap-grid" id="capLista"></div>`;
  const lista = box.querySelector('#capLista'), info = box.querySelector('#capInfo'), minhas = box.querySelector('#capMinhas');

  function card(c, pend) {
    const conf = c.status === 'confirmada' ? '<span class="cap-selo">✓ Confirmada</span>' : '';
    const det = [iscaTxt(c), c.montagem && 'Montagem: ' + esc(c.montagem), c.solto && 'Solto de volta'].filter(Boolean).join(' · ');
    let acao = '';
    if (pend) acao = `<span class="cap-pend">${c.privacidade === 'privada' ? 'Só você vê' : c.status === 'recusada' ? 'Recusada pela moderação' : 'Aguardando aprovação'}</span>`;
    else if (A.user && A.perfil && c.apelido !== A.perfil.apelido) {
      const j = minhasConf.has(c.id);
      acao = `<button type="button" class="pd-btn cap-conf${j ? ' on' : ''}" data-id="${c.id}" ${j ? 'disabled' : ''}>${j ? '✓ Você confirmou' : 'Confirmo: é ' + esc(nomeEsp(c).toLowerCase())}</button>`;
    }
    const n = c.confirmacoes ? `<span class="meta">${c.confirmacoes} confirmação${c.confirmacoes > 1 ? 'ões' : ''}</span>` : '';
    const mod = A.perfil && ['dono', 'moderador'].includes(A.perfil.papel);
    const meu = A.user && c.usuario_id === A.user.id;
    if (A.user && (meu || mod)) acao += `<button type="button" class="pd-btn cap-edit" data-id="${c.id}">Editar</button>`;
    else if (A.user && !pend) acao += `<button type="button" class="cap-den" data-id="${c.id}">Denunciar</button>`;
    const motivo = pend && c.status === 'recusada' && c.motivo_recusa ? `<p class="cap-motivo"><b>Motivo:</b> ${esc(c.motivo_recusa)}. Edite para enviar de novo.</p>` : '';
    return `<article class="cap"><a href="${foto(c.foto_path)}" target="_blank" rel="noopener"><img src="${foto(c.foto_path)}" alt="${esc(nomeEsp(c))} capturado no ponto" loading="lazy"></a>
<div class="cap-b"><div class="cap-h"><b>${esc(nomeEsp(c))}</b>${conf}</div>
<span class="meta">${pend ? 'Sua captura' : 'por ' + esc(c.apelido)} · ${data(c.capturado_em)}</span>
${c.observacao ? `<p class="cap-obs">${esc(c.observacao)}</p>` : ''}${det ? `<p>${det}</p>` : ''}${motivo}<div class="cap-a">${acao}${n}</div></div></article>`;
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

  box.addEventListener('click', async e => {
    const ed = e.target.closest('.cap-edit');
    if (ed) {
      ed.disabled = true;
      try { const r = await A.rest('capturas?select=*&id=eq.' + ed.dataset.id); if (r && r[0]) PDRegistrar.abrir(r[0].ponto_id, r[0]); }
      catch (err) { alert('Não deu certo: ' + err.message); }
      ed.disabled = false; return;
    }
    const dn = e.target.closest('.cap-den');
    if (dn) {
      const motivo = prompt('O que tem de errado nesta captura? (ex.: foto não é de pesca, espécie errada, ponto errado)');
      if (!motivo || motivo.trim().length < 3) return;
      try { await A.rest('denuncias', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ usuario_id: A.user.id, alvo_tipo: 'captura', alvo_id: dn.dataset.id, motivo: motivo.trim().slice(0, 500) }) }); dn.textContent = 'Denúncia enviada'; dn.disabled = true; }
      catch (err) { alert('Não deu certo: ' + err.message); }
      return;
    }
    const b = e.target.closest('.cap-conf'); if (!b) return;
    b.disabled = true;
    try {
      await A.rest('confirmacoes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ captura_id: b.dataset.id, usuario_id: A.user.id, concorda: true }) });
      minhasConf.add(b.dataset.id); carregar();
    } catch (err) { b.disabled = false; alert(/própria/.test(err.message) ? 'Você não pode confirmar a própria captura.' : 'Não deu certo agora. Tente de novo.'); }
  });

  box.querySelector('#capNova').onclick = () => window.PDRegistrar && PDRegistrar.abrir(P.id);
})();
