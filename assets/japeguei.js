/* PescaDicas — "Já peguei aqui" nas páginas dos pontos */
(function () {
  const P = window.PD_PONTO, A = window.PDAuth;
  if (!P || !A) return;
  const btns = [...document.querySelectorAll('.jp[data-esp]')];
  if (!btns.length) return;
  const meus = new Set(), cont = {};

  function texto(esp) {
    const n = cont[esp] || 0, el = document.querySelector('.jp-n[data-esp="' + esp + '"]');
    if (el) el.textContent = n ? (n === 1 ? '1 pescador já pegou' : n + ' pescadores já pegaram') : 'Seja o primeiro a marcar';
  }
  function pinta() {
    btns.forEach(b => {
      const on = meus.has(b.dataset.esp);
      b.setAttribute('aria-pressed', on); b.classList.toggle('on', on);
      b.textContent = on ? '✓ Já peguei' : 'Já peguei aqui';
      texto(b.dataset.esp);
    });
  }
  async function carregaContagem() {
    try {
      const r = await A.rest('ja_peguei_contagem?select=especie_id,pescadores&ponto_id=eq.' + encodeURIComponent(P.id));
      (r || []).forEach(x => cont[x.especie_id] = x.pescadores);
    } catch (e) { console.warn(e); }
    pinta();
  }
  A.onChange(async user => {
    meus.clear();
    if (user) {
      try {
        const r = await A.rest('ja_peguei?select=especie_id&ponto_id=eq.' + encodeURIComponent(P.id) + '&usuario_id=eq.' + user.id);
        (r || []).forEach(x => meus.add(x.especie_id));
      } catch (e) { console.warn(e); }
    }
    pinta();
  });
  btns.forEach(b => b.addEventListener('click', async () => {
    const esp = b.dataset.esp;
    if (!A.user) { A.open('Entre para marcar as espécies que você já pegou neste ponto.'); return; }
    b.disabled = true;
    try {
      if (meus.has(esp)) {
        await A.rest('ja_peguei?usuario_id=eq.' + A.user.id + '&ponto_id=eq.' + encodeURIComponent(P.id) + '&especie_id=eq.' + esp, { method: 'DELETE' });
        meus.delete(esp); cont[esp] = Math.max(0, (cont[esp] || 1) - 1);
      } else {
        await A.rest('ja_peguei', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ usuario_id: A.user.id, ponto_id: P.id, especie_id: esp }) });
        meus.add(esp); cont[esp] = (cont[esp] || 0) + 1;
      }
    } catch (e) { alert('Não deu certo agora. Tente de novo.'); console.warn(e); }
    b.disabled = false; pinta();
  }));
  carregaContagem();
})();
