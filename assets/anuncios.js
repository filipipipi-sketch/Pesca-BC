/* PescaDicas — banners vendidos (cadastrados no Painel > Banners)
   Espaços: topo (abaixo do menu, em todas as páginas), ponto (páginas dos pontos),
   artigo (artigos) e mapa (página do mapa). Espaço sem cliente mostra "Anuncie aqui". */
(function () {
  const A = window.PDAuth, B = window.PD_BASE || '', C = window.PD_SUPABASE;
  if (!A || !C) return;
  const arte = p => C.url + '/storage/v1/object/public/banners/' + p;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const NOMES = { ponto: 'nas páginas dos pontos', artigo: 'nos artigos', mapa: 'no mapa' };
  const banner = b => `<a class="pd-ban" href="${esc(b.link || '#')}" target="_blank" rel="noopener sponsored" data-ban="${b.id}"><img src="${arte(b.arte_path)}" alt="${esc(b.texto_alt)}" loading="lazy"></a>`;
  const casa = esp => `<a class="pd-ban-casa" href="${B}contato.html#anuncie"><b>Anuncie aqui</b><span>Sua marca ${NOMES[esp] || 'no PescaDicas'}, para quem pesca de Penha a Bombinhas.</span></a>`;

  A.rest('banners_no_ar?select=*').then(lista => {
    lista = lista || [];
    const por = {}; lista.forEach(b => (por[b.espaco] = por[b.espaco] || []).push(b));
    // espaços laterais: um banner sorteado (vários clientes dividem o espaço)
    document.querySelectorAll('.pd-anuncio[data-espaco]').forEach(el => {
      const l = por[el.dataset.espaco] || [];
      el.innerHTML = '<p class="pd-ban-lbl">Patrocinado</p>' + (l.length ? banner(l[Math.floor(Math.random() * l.length)]) : casa(el.dataset.espaco));
    });
    // topo: entra na rotação da faixa abaixo do menu
    const topo = por.topo || [];
    if (topo.length && window.PDBannerZone) window.PDBannerZone.adicionar(topo.map(b => ({ id: 'b-' + b.id, html: banner(b) })));
  }).catch(() => {
    document.querySelectorAll('.pd-anuncio[data-espaco]').forEach(el => { el.innerHTML = '<p class="pd-ban-lbl">Patrocinado</p>' + casa(el.dataset.espaco); });
  });

  // conta o clique (sem atrapalhar a abertura do site do cliente)
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-ban]'); if (!a) return;
    A.rest('rpc/clique_banner', { method: 'POST', body: JSON.stringify({ b: a.dataset.ban }), keepalive: true }).catch(() => {});
  });
})();
