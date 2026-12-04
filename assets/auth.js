/* PescaDicas — login da comunidade (Supabase)
   A chave abaixo é a "publishable": pode ficar no site. As regras de acesso ficam no banco.
   NUNCA coloque aqui a chave secret/service_role. */
window.PD_SUPABASE = {
  url: 'https://drfcakwgtpqrvhuuemsd.supabase.co',
  key: 'sb_publishable_WucXQ9qHOK9m43r7QLuh1Q_JRTesuQ5'
};
(function () {
  const C = window.PD_SUPABASE, B = window.PD_BASE || '';
  const TOKEN = 'sb-' + new URL(C.url).hostname.split('.')[0] + '-auth-token';
  const listeners = [];
  let client = null, loading = null;
  const A = window.PDAuth = { user: null, perfil: null };

  // Chamada direta à API (leituras públicas, sem carregar a biblioteca)
  A.rest = function (path, opt) {
    opt = opt || {};
    const h = Object.assign({ apikey: C.key }, opt.headers || {});
    const s = A.session();
    h.Authorization = 'Bearer ' + (s && s.access_token ? s.access_token : C.key);
    if (opt.body && !h['Content-Type']) h['Content-Type'] = 'application/json';
    return fetch(C.url + '/rest/v1/' + path, Object.assign({}, opt, { headers: h })).then(async r => {
      if (!r.ok) throw new Error((await r.text()) || r.status);
      return r.status === 204 ? null : r.json().catch(() => null);
    });
  };
  A.session = function () {
    try { const s = JSON.parse(localStorage.getItem(TOKEN) || 'null'); return s && s.expires_at * 1000 > Date.now() ? s : null; } catch (e) { return null; }
  };
  A.onChange = function (cb) { listeners.push(cb); if (A.ready) cb(A.user, A.perfil); };

  function lib() {
    if (client) return Promise.resolve(client);
    if (loading) return loading;
    loading = new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
      s.onload = () => {
        client = window.supabase.createClient(C.url, C.key, { auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
        client.auth.onAuthStateChange((ev, sess) => { setTimeout(() => apply(sess && sess.user), 0); });
        ok(client);
      };
      s.onerror = () => { loading = null; fail(new Error('Não foi possível carregar o login.')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  A.client = lib;

  async function apply(user) {
    const same = (A.user && A.user.id) === (user && user.id);
    A.user = user || null;
    if (user && (!same || !A.perfil)) {
      try { const r = await A.rest('perfis?select=id,apelido,cidade,papel&id=eq.' + user.id); A.perfil = r && r[0] || null; } catch (e) { A.perfil = null; }
    }
    if (!user) A.perfil = null;
    A.ready = true;
    paint();
    listeners.forEach(cb => { try { cb(A.user, A.perfil); } catch (e) { console.error(e); } });
  }

  // ---------- Interface ----------
  // estilos em assets/site.css (bloco "Conta e login")

  const wrap = document.createElement('span'); wrap.className = 'au-menu';
  const slot = document.getElementById('hdrConta'); if (slot) slot.appendChild(wrap);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
  function paint() {
    if (!A.user) {
      wrap.innerHTML = '<button type="button" class="pd-btn au-btn" id="auEntrar">Entrar</button>';
      wrap.querySelector('#auEntrar').onclick = () => A.open();
      return;
    }
    const nome = A.perfil ? A.perfil.apelido : 'Minha conta';
    wrap.innerHTML = `<button type="button" class="pd-btn au-btn" aria-expanded="false" aria-haspopup="true" id="auConta">${esc(nome)}</button>
<div class="au-drop" id="auDrop"><small>${esc(A.user.email || '')}</small><button type="button" data-a="perfil">Editar apelido</button>${A.perfil && ['dono', 'moderador'].includes(A.perfil.papel) ? `<button type="button" data-a="mod">Painel <span class="au-badge" id="auBadge" hidden></span></button>` : ''}<button type="button" data-a="sair">Sair</button></div>`;
    const btn = wrap.querySelector('#auConta'), drop = wrap.querySelector('#auDrop');
    btn.onclick = e => { e.stopPropagation(); const o = drop.classList.toggle('open'); btn.setAttribute('aria-expanded', o); };
    document.addEventListener('click', () => { drop.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); });
    drop.querySelector('[data-a=sair]').onclick = async () => { const c = await lib(); await c.auth.signOut(); apply(null); };
    drop.querySelector('[data-a=perfil]').onclick = () => perfilModal();
    const mod = drop.querySelector('[data-a=mod]');
    if (mod) {
      mod.onclick = () => { location.href = B + 'painel.html'; };
      Promise.all([A.rest('capturas?select=id&status=eq.pendente&privacidade=neq.privada'), A.rest('denuncias?select=id&status=eq.aberta'), A.rest('sugestoes?select=id&status=eq.pendente')])
        .then(r => { const n = r.reduce((t, x) => t + (x ? x.length : 0), 0); if (!n) return;
          const bd = wrap.querySelector('#auBadge'); bd.textContent = n; bd.hidden = false;
          btn.insertAdjacentHTML('beforeend', `<span class="au-badge" aria-label="${n} itens para moderar">${n}</span>`); }).catch(() => {});
    }
  }

  function modal(html) {
    const bg = document.createElement('div'); bg.className = 'au-bg';
    bg.innerHTML = `<div class="au-box" role="dialog" aria-modal="true">${html}<button type="button" class="au-x" aria-label="Fechar">×</button></div>`;
    const close = () => { bg.remove(); document.removeEventListener('keydown', k); };
    const k = e => { if (e.key === 'Escape') close(); };
    bg.addEventListener('click', e => { if (e.target === bg) close(); });
    bg.querySelector('.au-x').onclick = close;
    document.addEventListener('keydown', k);
    document.body.appendChild(bg);
    const f = bg.querySelector('input'); f && f.focus();
    return { el: bg, close };
  }

  A.open = function (motivo) {
    const m = modal(`<h2>Entrar no PescaDicas</h2>
<p>${esc(motivo || 'Marque as espécies que você já pegou e registre suas capturas.')} Sem senha: enviamos um link de acesso para o seu e-mail.</p>
<form><label for="auMail">Seu e-mail</label><input id="auMail" type="email" required autocomplete="email" placeholder="voce@email.com">
<button class="pd-btn pri" type="submit">Enviar link de acesso</button><div class="au-msg" aria-live="polite"></div></form>
<p class="au-legal">Ao entrar, você concorda com os <a href="${B}termos.html">Termos de uso</a> e a <a href="${B}privacidade.html">Política de privacidade</a>.</p>`);
    const f = m.el.querySelector('form'), msg = m.el.querySelector('.au-msg'), bt = f.querySelector('button');
    f.onsubmit = async e => {
      e.preventDefault(); bt.disabled = true; bt.textContent = 'Enviando…'; msg.className = 'au-msg'; msg.textContent = '';
      try {
        const c = await lib();
        const { error } = await c.auth.signInWithOtp({ email: f.auMail.value.trim(), options: { emailRedirectTo: location.href.split('#')[0] } });
        if (error) throw error;
        f.innerHTML = `<p><b>Pronto! Confira seu e-mail.</b><br>Enviamos um link para <b>${esc(f.auMail ? f.auMail.value : '')}</b>. Abra o link neste aparelho para entrar. Se não chegar em 2 minutos, olhe o spam.</p>`;
      } catch (err) {
        bt.disabled = false; bt.textContent = 'Enviar link de acesso'; msg.className = 'au-msg err';
        msg.textContent = /rate|seconds/i.test(err.message) ? 'Aguarde um minuto antes de pedir outro link.' : 'Não deu certo: ' + err.message;
      }
    };
  };

  function perfilModal() {
    const p = A.perfil || {};
    const m = modal(`<h2>Seu perfil</h2><p>O apelido aparece nas suas capturas. Use de 3 a 30 letras, números ou _.</p>
<form><label for="auApe">Apelido</label><input id="auApe" required minlength="3" maxlength="30" pattern="[A-Za-z0-9_]{3,30}" value="${esc(p.apelido || '')}">
<label for="auCid">Cidade (opcional)</label><input id="auCid" maxlength="60" value="${esc(p.cidade || '')}">
<button class="pd-btn pri" type="submit">Salvar</button><div class="au-msg" aria-live="polite"></div></form>`);
    const f = m.el.querySelector('form'), msg = m.el.querySelector('.au-msg');
    f.onsubmit = async e => {
      e.preventDefault(); msg.className = 'au-msg'; msg.textContent = 'Salvando…';
      try {
        const r = await A.rest('perfis?id=eq.' + A.user.id, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ apelido: f.auApe.value.trim(), cidade: f.auCid.value.trim() || null }) });
        A.perfil = r && r[0] || A.perfil; paint(); m.close();
      } catch (err) {
        msg.className = 'au-msg err'; msg.textContent = /duplicate|unique/i.test(err.message) ? 'Esse apelido já está em uso. Tente outro.' : 'Não deu certo: ' + err.message;
      }
    };
  }

  // ---------- Início ----------
  const voltouDoEmail = /access_token=|error_description=/.test(location.hash);
  if (voltouDoEmail || localStorage.getItem(TOKEN)) {
    lib().then(c => c.auth.getSession()).then(({ data }) => {
      apply(data.session && data.session.user);
      if (voltouDoEmail) {
        const erro = /error_description=/.test(location.hash);
        history.replaceState(null, '', location.pathname + location.search);
        if (erro) A.open('Esse link de acesso expirou ou já foi usado. Peça um novo.');
      }
    }).catch(() => apply(null));
  } else {
    apply(null);
  }
})();
