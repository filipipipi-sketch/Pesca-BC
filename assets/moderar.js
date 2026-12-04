/* PescaDicas — moderação (só dono e moderadores) */
(function () {
  const A = window.PDAuth, box = document.getElementById('mod');
  const C = window.PD_SUPABASE, ESP = window.PD_TODAS_ESPECIES || [], PT = window.PD_PONTOS || [];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nome = (l, id) => (l.find(x => x.id === id) || { nome: id }).nome;
  const foto = p => C.url + '/storage/v1/object/public/fotos/' + p;
  A.onChange(async (user, perfil) => {
    if (!user) { box.innerHTML = '<p>Entre com a conta de dono para moderar.</p><button class="pd-btn pri" type="button" id="mEnt">Entrar</button>'; box.querySelector('#mEnt').onclick = () => A.open(); return; }
    if (!perfil || !['dono', 'moderador'].includes(perfil.papel)) { box.innerHTML = '<p>Esta página é só para a moderação do PescaDicas.</p>'; return; }
    carregar();
  });
  async function carregar() {
    box.innerHTML = '<p class="meta">Carregando…</p>';
    try {
      const [caps, sugs] = await Promise.all([
        A.rest('capturas?select=*,perfis(apelido)&status=eq.pendente&privacidade=neq.privada&order=criado_em.asc'),
        A.rest('sugestoes?select=*,perfis!sugestoes_usuario_id_fkey(apelido)&status=eq.pendente&order=criado_em.asc')
      ]);
      let h = `<h2 class="pd-h2">Capturas aguardando (${caps.length})</h2>`;
      h += caps.length ? '<div class="cap-grid">' + caps.map(c => `<article class="cap"><a href="${foto(c.foto_path)}" target="_blank" rel="noopener"><img src="${foto(c.foto_path)}" alt="" loading="lazy"></a>
<div class="cap-b"><div class="cap-h"><b>${esc(nome(ESP, c.especie_id))}</b></div>
<span class="meta">${esc(c.perfis ? c.perfis.apelido : '')} · ${esc(nome(PT, c.ponto_id))} · ${new Date(c.capturado_em).toLocaleString('pt-BR')}</span>
${c.isca || c.montagem ? `<p>${esc([c.isca, c.montagem].filter(Boolean).join(' · '))}</p>` : ''}
<div class="cap-a"><button class="pd-btn pri" data-c="${c.id}" data-s="publicada">Publicar</button><button class="pd-btn" data-c="${c.id}" data-s="recusada">Recusar</button></div></div></article>`).join('') + '</div>' : '<p class="meta">Nada para aprovar. 🎣</p>';
      h += `<h2 class="pd-h2" style="margin-top:32px">Sugestões de pontos e espécies (${sugs.length})</h2>`;
      h += sugs.length ? sugs.map(s => `<div class="mod-sug"><b>${s.tipo === 'ponto' ? 'Ponto novo: ' + esc(s.nome || '') : 'Espécie em ' + esc(nome(PT, s.ponto_id))}</b>
<span class="meta">${esc(s.perfis ? s.perfis.apelido : '')}${s.lat ? ` · <a href="https://www.google.com/maps?q=${s.lat},${s.lon}" target="_blank" rel="noopener">${s.lat.toFixed(5)}, ${s.lon.toFixed(5)}</a>` : ''}${(s.especies || []).length ? ' · ' + esc(s.especies.map(e => nome(ESP, e)).join(', ')) : ''}</span>
${s.comentario ? `<p>${esc(s.comentario)}</p>` : ''}<div class="cap-a"><button class="pd-btn pri" data-g="${s.id}" data-s="aprovada">Aprovar</button><button class="pd-btn" data-g="${s.id}" data-s="recusada">Recusar</button></div></div>`).join('') : '<p class="meta">Nenhuma sugestão nova.</p>';
      box.innerHTML = h;
    } catch (e) { box.innerHTML = '<p>Não foi possível carregar: ' + esc(e.message) + '</p>'; }
  }
  box.addEventListener('click', async e => {
    const b = e.target.closest('button[data-s]'); if (!b) return;
    b.disabled = true;
    try {
      if (b.dataset.c) await A.rest('capturas?id=eq.' + b.dataset.c, { method: 'PATCH', body: JSON.stringify({ status: b.dataset.s }) });
      else await A.rest('sugestoes?id=eq.' + b.dataset.g, { method: 'PATCH', body: JSON.stringify({ status: b.dataset.s, decidido_por: A.user.id, decidido_em: new Date().toISOString() }) });
      b.closest('article,.mod-sug').remove();
    } catch (err) { b.disabled = false; alert('Não deu certo: ' + err.message); }
  });
})();
