/* PescaDicas — estrelas do ponto: estacionamento, acesso, segurança e estrutura */
(function () {
  const P = window.PD_PONTO, A = window.PDAuth, box = document.getElementById('avaliacao');
  if (!P || !A || !box) return;
  const CRIT = [
    ['estacionamento', 'Estacionamento', 'Facilidade de parar o carro perto'],
    ['acesso', 'Acesso', 'Caminho até o ponto: distância, trilha, pedras'],
    ['seguranca', 'Segurança', 'Sensação de segurança, inclusive à noite'],
    ['estrutura', 'Estrutura', 'Banheiro, comércio e iluminação por perto']
  ];
  const nf = v => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const estrelas = v => `<span class="stars" style="--v:${(v || 0) / 5 * 100}%" aria-hidden="true"></span>`;
  let media = null, minha = null;

  function pinta() {
    const n = media ? media.avaliacoes : 0;
    let h = '';
    if (n) {
      h += `<div class="av-geral">${estrelas(media.geral)}<b>${nf(media.geral)}</b><span class="meta">média de ${n} pescador${n > 1 ? 'es' : ''}</span></div>`;
      h += '<dl class="av-lista">' + CRIT.map(([k, nome, dica]) => `<div><dt>${nome}<small>${dica}</small></dt><dd>${estrelas(media[k])}<span>${nf(media[k])}</span><span class="sr-only">de 5</span></dd></div>`).join('') + '</dl>';
      const s = media.cadeira_sim, no = media.cadeira_nao;
      if (s || no) h += `<p class="av-cadeira">♿ Cadeira de rodas: ${s >= no ? `<b>dá para ir</b>, segundo ${s} de ${s + no}` : `<b>difícil</b>, segundo ${no} de ${s + no}`} pescadores</p>`;
    } else {
      h += '<p class="meta">Ninguém avaliou este ponto ainda. Já pescou aqui? Ajude quem vai pela primeira vez.</p>';
    }
    h += `<button type="button" class="pd-btn" id="avBtn">${minha ? 'Mudar minha avaliação' : 'Avaliar este ponto'}</button>`;
    box.innerHTML = h;
    box.querySelector('#avBtn').onclick = abrir;
  }

  async function carregar() {
    try { const r = await A.rest('avaliacoes_media?select=*&ponto_id=eq.' + encodeURIComponent(P.id)); media = r && r[0] || null; }
    catch (e) { console.warn(e); }
    pinta();
  }

  A.onChange(async user => {
    minha = null;
    if (user) {
      try { const r = await A.rest('avaliacoes?select=*&ponto_id=eq.' + encodeURIComponent(P.id) + '&usuario_id=eq.' + user.id); minha = r && r[0] || null; }
      catch (e) { console.warn(e); }
    }
    carregar();
  });

  function abrir() {
    if (!A.user) { A.open('Entre para avaliar o ponto e ajudar quem vai pela primeira vez.'); return; }
    const v = minha || {};
    const grupo = ([k, nome, dica]) => `<fieldset class="av-in"><legend>${nome}<small>${dica}</small></legend><div class="av-rate">${
      [5, 4, 3, 2, 1].map(n => `<input type="radio" id="av-${k}-${n}" name="${k}" value="${n}" required${v[k] === n ? ' checked' : ''}><label for="av-${k}-${n}" title="${n} de 5"><span class="sr-only">${n} de 5</span></label>`).join('')}</div></fieldset>`;
    const cad = v.cadeira_rodas === true ? 'sim' : v.cadeira_rodas === false ? 'nao' : '';
    const bg = document.createElement('div'); bg.className = 'au-bg';
    bg.innerHTML = `<div class="au-box cap-form" role="dialog" aria-modal="true" aria-labelledby="avT"><h2 id="avT">Avaliar ${P.nome || 'o ponto'}</h2>
<p>De 1 a 5 estrelas, pelo que você viu da última vez que foi.</p>
<form>${CRIT.map(grupo).join('')}
<label for="avCad">Dá para ir de cadeira de rodas?</label><select id="avCad"><option value="">Não sei</option><option value="sim"${cad === 'sim' ? ' selected' : ''}>Sim</option><option value="nao"${cad === 'nao' ? ' selected' : ''}>Não</option></select>
<button class="pd-btn pri" type="submit">Salvar avaliação</button><div class="au-msg" aria-live="polite"></div></form>
<button type="button" class="au-x" aria-label="Fechar">×</button></div>`;
    document.body.appendChild(bg);
    const close = () => { bg.remove(); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    bg.querySelector('.au-x').onclick = close; bg.addEventListener('click', e => { if (e.target === bg) close(); });
    const f = bg.querySelector('form'), msg = bg.querySelector('.au-msg');
    f.querySelector('input').focus();
    f.onsubmit = async e => {
      e.preventDefault(); msg.className = 'au-msg'; msg.textContent = 'Salvando…';
      const row = { usuario_id: A.user.id, ponto_id: P.id };
      CRIT.forEach(([k]) => row[k] = +f.querySelector(`[name=${k}]:checked`).value);
      row.cadeira_rodas = f.avCad.value === 'sim' ? true : f.avCad.value === 'nao' ? false : null;
      try {
        await A.rest('avaliacoes?on_conflict=usuario_id,ponto_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(row) });
        minha = row; close(); carregar();
      } catch (err) { msg.className = 'au-msg err'; msg.textContent = 'Não deu certo: ' + err.message; }
    };
  }
  pinta();
})();
