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
  const css = `.au-btn{margin-left:8px;min-height:42px;padding:0 16px;font-size:15px}
.au-menu{position:relative;display:inline-flex}.au-drop{position:absolute;right:0;top:calc(100% + 6px);background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px #0003;min-width:200px;padding:6px;z-index:60;display:none}
.au-drop.open{display:block}.au-drop small{display:block;padding:8px 12px;color:var(--mute)}.au-drop button{display:block;width:100%;text-align:left;background:none;border:0;padding:10px 12px;border-radius:8px;color:var(--ink);font:inherit;cursor:pointer}.au-drop button:hover{background:var(--seaf)}
.au-bg{position:fixed;inset:0;background:#0009;z-index:100;display:flex;align-items:center;justify-content:center;padding:16px}
.au-box{background:var(--card);color:var(--ink);border-radius:18px;max-width:420px;width:100%;padding:24px;position:relative;box-shadow:0 20px 60px #0006}
.au-box h2{margin:0 0 6px;font:700 28px/1.1 "Barlow Condensed",sans-serif}.au-box p{margin:0 0 14px;color:var(--mute);font-size:15px}
.au-box label{display:block;font-weight:600;font-size:14px;margin:0 0 6px}.au-box input{width:100%;min-height:48px;border:1px solid var(--line);border-radius:12px;padding:0 14px;font:inherit;background:var(--bg);color:var(--ink);margin-bottom:12px}
.au-box .pd-btn{width:100%}.au-x{position:absolute;right:10px;top:10px;background:none;border:0;font-size:26px;line-height:1;color:var(--mute);cursor:pointer;padding:6px}
.au-msg{font-size:14px;margin-top:10px}.au-msg.err{color:var(--buoy)}.au-legal{font-size:12px!important;margin:12px 0 0!important}
@media(max-width:1000px){.au-btn{margin:6px 0 0}.au-menu{display:block}.au-menu .au-btn{width:100%}.au-drop{position:static;box-shadow:none;margin-top:6px}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const nav = document.getElementById('nav');
  const wrap = document.createElement('span'); wrap.className = 'au-menu';
  if (nav) { const cta = nav.querySelector('.pd-btn.pri'); nav.insertBefore(wrap, cta); }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
  function paint() {
    if (!A.user) {
      wrap.innerHTML = '<button type="button" class="pd-btn au-btn" id="auEntrar">Entrar</button>';
      wrap.querySelector('#auEntrar').onclick = () => A.open();
      return;
    }
    const nome = A.perfil ? A.perfil.apelido : 'Minha conta';
    wrap.innerHTML = `<button type="button" class="pd-btn au-btn" aria-expanded="false" aria-haspopup="true" id="auConta">${esc(nome)}</button>
<div class="au-drop" id="auDrop"><small>${esc(A.user.email || '')}</small><button type="button" data-a="perfil">Editar apelido</button>${A.perfil && ['dono', 'moderador'].includes(A.perfil.papel) ? `<button type="button" data-a="mod">Moderar</button>` : ''}<button type="button" data-a="sair">Sair</button></div>`;
    const btn = wrap.querySelector('#auConta'), drop = wrap.querySelector('#auDrop');
    btn.onclick = e => { e.stopPropagation(); const o = drop.classList.toggle('open'); btn.setAttribute('aria-expanded', o); };
    document.addEventListener('click', () => { drop.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); });
    drop.querySelector('[data-a=sair]').onclick = async () => { const c = await lib(); await c.auth.signOut(); apply(null); };
    drop.querySelector('[data-a=perfil]').onclick = () => perfilModal();
    const mod = drop.querySelector('[data-a=mod]'); if (mod) mod.onclick = () => { location.href = B + 'moderar.html'; };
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
