/* PescaDicas — moderação (só dono e moderadores) */
(function () {
  const A = window.PDAuth, box = document.getElementById('mod');
  const C = window.PD_SUPABASE, ESP = window.PD_TODAS_ESPECIES || [], PT = window.PD_PONTOS || [];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nome = (l, id) => (l.find(x => x.id === id) || { nome: id }).nome;
  const foto = p => C.url + '/storage/v1/object/public/fotos/' + p;
  const quando = d => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const PRIV = { publica: 'posição exata pública', so_local: 'só o ponto', privada: 'só o autor vê' };
  let caps = [];

  A.onChange(async (user, perfil) => {
    if (!user) { box.innerHTML = '<p>Entre com a conta de dono para moderar.</p><button class="pd-btn pri" type="button" id="mEnt">Entrar</button>'; box.querySelector('#mEnt').onclick = () => A.open(); return; }
    if (!perfil || !['dono', 'moderador'].includes(perfil.papel)) { box.innerHTML = '<p>Esta página é só para a moderação do PescaDicas.</p>'; return; }
    carregar();
  });

  function capCard(c) {
    const det = [c.isca && 'Isca: ' + esc(c.isca), c.montagem && 'Montagem: ' + esc(c.montagem), c.solto && 'Solto de volta'].filter(Boolean).join(' · ');
    return `<article class="mod-cap" data-id="${c.id}">
<a href="${foto(c.foto_path)}" target="_blank" rel="noopener" class="mod-foto"><img src="${foto(c.foto_path)}" alt="Foto enviada" loading="lazy"></a>
<div class="mod-info">
<div class="cap-h"><b>${esc(nome(ESP, c.especie_id))}</b>${c.editado_em ? '<span class="mod-tag">editada pelo autor</span>' : ''}</div>
<dl class="mod-dl"><div><dt>Ponto</dt><dd><a href="pontos/${encodeURIComponent(c.ponto_id)}.html" target="_blank">${esc(nome(PT, c.ponto_id))}</a></dd></div>
<div><dt>Quem</dt><dd>${esc(c.perfis ? c.perfis.apelido : '')}</dd></div>
<div><dt>Quando</dt><dd>${quando(c.capturado_em)}</dd></div>
<div><dt>Posição</dt><dd>${PRIV[c.privacidade] || ''}${c.privacidade === 'publica' && c.lat ? ` · <a href="https://www.google.com/maps?q=${c.lat},${c.lon}" target="_blank" rel="noopener">ver no mapa</a>` : ''}</dd></div></dl>
${c.observacao ? `<p class="cap-obs">“${esc(c.observacao)}”</p>` : '<p class="meta">Sem descrição.</p>'}${det ? `<p class="meta">${det}</p>` : ''}
<div class="mod-chk"><b>Confira:</b> a foto é de pesca e mostra o peixe · a espécie bate com a foto · o ponto faz sentido · a descrição não tem ofensa nem propaganda.</div>
<div class="cap-a"><button class="pd-btn pri" data-acao="publicar">Publicar</button><button class="pd-btn" data-acao="editar">Corrigir</button><button class="pd-btn" data-acao="recusar">Recusar</button></div>
<form class="mod-rec" hidden><label>Motivo (o autor vai ver)<select name="m"><option>Foto não mostra um peixe ou não é de pesca</option><option>Espécie não bate com a foto</option><option>Ponto errado</option><option>Foto repetida ou de outra pessoa</option><option>Conteúdo ofensivo ou propaganda</option><option value="outro">Outro motivo…</option></select></label>
<input name="outro" maxlength="300" placeholder="Escreva o motivo" hidden><button class="pd-btn pri" type="submit">Confirmar recusa</button></form>
</div></article>`;
  }

  async function carregar() {
    box.innerHTML = '<p class="meta">Carregando…</p>';
    try {
      const [cp, sugs, dens] = await Promise.all([
        A.rest('capturas?select=*,perfis!capturas_usuario_id_fkey(apelido)&status=eq.pendente&privacidade=neq.privada&order=criado_em.asc'),
        A.rest('sugestoes?select=*,perfis!sugestoes_usuario_id_fkey(apelido)&status=eq.pendente&order=criado_em.asc'),
        A.rest('denuncias?select=*&status=eq.aberta&order=criado_em.asc')
      ]);
      caps = cp || [];
      let h = `<h2 class="pd-h2">Capturas aguardando (${caps.length})</h2>`;
      h += caps.length ? caps.map(capCard).join('') : '<p class="meta">Nada para aprovar. 🎣</p>';
      h += `<h2 class="pd-h2" style="margin-top:32px">Denúncias (${dens.length})</h2>`;
      h += dens.length ? dens.map(d => `<div class="mod-sug" data-den="${d.id}"><b>Captura denunciada</b><span class="meta">${quando(d.criado_em)}</span><p>“${esc(d.motivo)}”</p>
<div class="cap-a"><button class="pd-btn pri" data-acao="ver-den" data-alvo="${esc(d.alvo_id)}">Ver e corrigir</button><button class="pd-btn" data-acao="ocultar" data-alvo="${esc(d.alvo_id)}">Tirar do ar</button><button class="pd-btn" data-acao="resolver">Está tudo certo</button></div></div>`).join('') : '<p class="meta">Nenhuma denúncia aberta.</p>';
      h += `<h2 class="pd-h2" style="margin-top:32px">Pontos sugeridos (${sugs.length})</h2>`;
      h += sugs.length ? sugs.map(s => `<div class="mod-sug"><b>${s.tipo === 'ponto' ? 'Ponto novo: ' + esc(s.nome || '') : 'Espécie em ' + esc(nome(PT, s.ponto_id))}</b>
<span class="meta">${esc(s.perfis ? s.perfis.apelido : '')}${s.lat ? ` · <a href="https://www.google.com/maps?q=${s.lat},${s.lon}" target="_blank" rel="noopener">${s.lat.toFixed(5)}, ${s.lon.toFixed(5)}</a>` : ''}${(s.especies || []).length ? ' · ' + esc(s.especies.map(e => nome(ESP, e)).join(', ')) : ''}</span>
${s.foto_path ? `<a href="${foto(s.foto_path)}" target="_blank" rel="noopener"><img class="mod-sug-foto" src="${foto(s.foto_path)}" alt="Foto do lugar" loading="lazy"></a>` : ''}${s.cidade || s.tipo_ponto ? `<span class="meta">${esc([s.cidade, s.tipo_ponto].filter(Boolean).join(' · '))}</span>` : ''}
${s.comentario ? `<p>${esc(s.comentario)}</p>` : ''}<div class="mod-chk"><b>Confira:</b> o marcador está no lugar certo (abra no mapa) · o nome e os peixes fazem sentido · o acesso é permitido.</div><div class="cap-a"><button class="pd-btn pri" data-g="${s.id}" data-s="aprovada">Aprovar</button><button class="pd-btn" data-g="${s.id}" data-s="recusada">Recusar</button></div></div>`).join('') : '<p class="meta">Nenhuma sugestão nova.</p>';
      box.innerHTML = h;
    } catch (e) { box.innerHTML = '<p>Não foi possível carregar: ' + esc(e.message) + '</p>'; }
  }

  const patch = (id, body) => A.rest('capturas?id=eq.' + id, { method: 'PATCH', body: JSON.stringify(body) });

  box.addEventListener('change', e => {
    if (e.target.name === 'm') { const o = e.target.form.outro; o.hidden = e.target.value !== 'outro'; o.required = !o.hidden; if (!o.hidden) o.focus(); }
  });
  box.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, art = f.closest('.mod-cap'), m = f.m.value === 'outro' ? f.outro.value.trim() : f.m.value;
    try { await patch(art.dataset.id, { status: 'recusada', motivo_recusa: m }); art.remove(); }
    catch (err) { alert('Não deu certo: ' + err.message); }
  });
  box.addEventListener('click', async e => {
    const b = e.target.closest('button[data-acao],button[data-s]'); if (!b || b.type === 'submit') return;
    const art = b.closest('.mod-cap'), den = b.closest('[data-den]');
    try {
      if (b.dataset.acao === 'publicar') { b.disabled = true; await patch(art.dataset.id, { status: 'publicada' }); art.remove(); }
      else if (b.dataset.acao === 'editar') { const c = caps.find(x => x.id === art.dataset.id); if (c) PDRegistrar.abrir(c.ponto_id, c); }
      else if (b.dataset.acao === 'recusar') { const f = art.querySelector('.mod-rec'); f.hidden = !f.hidden; }
      else if (b.dataset.acao === 'ver-den') {
        const r = await A.rest('capturas?select=*&id=eq.' + b.dataset.alvo);
        if (r && r[0]) PDRegistrar.abrir(r[0].ponto_id, r[0]); else alert('Essa captura já foi apagada.');
      }
      else if (b.dataset.acao === 'ocultar') {
        b.disabled = true;
        await patch(b.dataset.alvo, { status: 'recusada', motivo_recusa: 'Retirada após denúncia' });
        await A.rest('denuncias?id=eq.' + den.dataset.den, { method: 'PATCH', body: JSON.stringify({ status: 'resolvida' }) }); den.remove();
      }
      else if (b.dataset.acao === 'resolver') {
        await A.rest('denuncias?id=eq.' + den.dataset.den, { method: 'PATCH', body: JSON.stringify({ status: 'resolvida' }) }); den.remove();
      }
      else if (b.dataset.g) {
        b.disabled = true;
        await A.rest('sugestoes?id=eq.' + b.dataset.g, { method: 'PATCH', body: JSON.stringify({ status: b.dataset.s, decidido_por: A.user.id, decidido_em: new Date().toISOString() }) });
        b.closest('.mod-sug').remove();
      }
    } catch (err) { b.disabled = false; alert('Não deu certo: ' + err.message); }
  });
})();
