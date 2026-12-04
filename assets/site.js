/* PescaDicas — script comum a todas as páginas
   ===== CONFIGURAÇÃO: edite aqui =====
   ADSENSE_CLIENT: seu ID do AdSense (ex.: 'ca-pub-1234567890123456'). Vazio = mostra só os espaços reservados.
   AD_SLOTS: IDs dos blocos de anúncio criados no AdSense (um por posição). */
window.PD_CONFIG={
  ADSENSE_CLIENT:'',
  AD_SLOTS:{'home-1':'','home-2':'','artigo-topo':'','artigo-meio':'','artigo-fim':'','lateral':'','lista':'','painel':''},
  SHOW_AD_PLACEHOLDERS:true,
  BANNER_ROTATE_SECONDS:9
};
/* Banners da área abaixo do menu. Para adicionar um anunciante, copie um bloco e troque o HTML. */
window.PD_BANNERS=[
{id:'simplilog',html:`<div class="sl"><div class="sl-in"><div>
<div class="sl-top"><a href="https://simplilog.com.br/" target="_blank" rel="noopener sponsored" aria-label="SimpliLog"><img src="https://simplilog.com.br/images/logo-simplilog.png" alt="SimpliLog" width="81" height="26" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'wm',innerHTML:'Simpli<b>Log</b>'}))"></a><small>Operador logístico em Navegantes – SC · Distribuição nacional</small></div>
<h3>Sua Operação Logística <span>Pronta para Crescer</span></h3>
<p>Armazenagem, Fulfillment com expedição <b>D+0</b>, Prep Center, Endereço Fiscal e Distribuição Nacional para E-commerces, Importadores, Distribuidores e Indústrias.</p></div>
<div class="sl-side"><svg class="sl-art" viewBox="0 0 170 96" aria-hidden="true"><path d="M6 82 C40 82 46 30 84 30 S130 62 164 20" fill="none" stroke="#ffc220" stroke-width="2" stroke-dasharray="5 5" opacity=".7"/><circle cx="164" cy="20" r="5" fill="#ffc220"/><circle cx="6" cy="82" r="4" fill="#fff" opacity=".6"/><g transform="translate(58 46)"><rect x="0" y="22" width="56" height="5" rx="1" fill="#5c4a1a"/><rect x="4" y="27" width="6" height="4" fill="#5c4a1a"/><rect x="25" y="27" width="6" height="4" fill="#5c4a1a"/><rect x="46" y="27" width="6" height="4" fill="#5c4a1a"/><rect x="2" y="2" width="24" height="20" rx="2" fill="#c98f12"/><rect x="2" y="2" width="24" height="5" fill="#ffc220"/><rect x="30" y="6" width="24" height="16" rx="2" fill="#b07c10"/><rect x="30" y="6" width="24" height="4" fill="#ffc220"/><rect x="14" y="-16" width="24" height="18" rx="2" fill="#d9a020"/><rect x="14" y="-16" width="24" height="5" fill="#ffd25a"/></g><text x="132" y="44" font-family="Inter,sans-serif" font-weight="800" font-size="15" fill="#ffc220">D+0</text></svg>
<a class="sl-cta" href="https://api.whatsapp.com/send/?phone=5547992689781&amp;text=Ol%C3%A1%21+Gostaria+de+falar+com+um+especialista+da+SimpliLog.&amp;type=phone_number&amp;app_absent=0" target="_blank" rel="noopener sponsored"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#0a0a0a" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>Fale com um Especialista</a></div></div></div>`},
{id:'anuncie',html:`<div class="house"><div class="house-in"><div><h3>Sua marca para quem pesca em BC</h3><p>Lojas de pesca, marinas, guias e pousadas: anuncie nesta área do PescaDicas.</p></div><a href="${window.PD_BASE||''}contato.html#anuncie">Quero anunciar</a></div></div>`}
];
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
/* menu */
const mb=$('.menu-btn'),nav=$('.nav');
if(mb&&nav){mb.addEventListener('click',()=>{const o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o);});}
/* área de banners (faixa abaixo do menu). Banners vendidos no Painel entram por PDBannerZone.adicionar() */
const bz=$('#bannerzone');let bzTimer=null;
function montarBZ(L){
  if(!bz||!L.length)return;clearInterval(bzTimer);
  bz.innerHTML=`<p class="lbl">Patrocinado</p><div class="bz"><div class="bz-track">${L.map(b=>`<div class="bz-item" data-id="${b.id}">${b.html}</div>`).join('')}</div>${L.length>1?`<div class="bz-dots">${L.map((b,i)=>`<button type="button" aria-label="Banner ${i+1}" aria-current="${i===0}"></button>`).join('')}</div>`:''}</div>`;
  const tr=bz.querySelector('.bz-track'),dots=[...bz.querySelectorAll('.bz-dots button')];let cur=0,paused=false;
  const go=i=>{cur=(i+L.length)%L.length;tr.scrollTo({left:tr.clientWidth*cur,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});dots.forEach((d,k)=>d.setAttribute('aria-current',k===cur));};
  dots.forEach((d,i)=>d.addEventListener('click',()=>go(i)));
  tr.addEventListener('scroll',()=>{const i=Math.round(tr.scrollLeft/tr.clientWidth);if(i!==cur){cur=i;dots.forEach((d,k)=>d.setAttribute('aria-current',k===cur));}},{passive:true});
  bz.onmouseenter=()=>paused=true;bz.onmouseleave=()=>paused=false;bz.addEventListener('focusin',()=>paused=true);
  if(L.length>1)bzTimer=setInterval(()=>{if(!paused&&!document.hidden)go(cur+1);},PD_CONFIG.BANNER_ROTATE_SECONDS*1000);
}
let bzLista=PD_BANNERS.slice();montarBZ(bzLista);
/* banners vendidos entram antes do "Anuncie" da casa */
window.PDBannerZone={adicionar(items){const casa=bzLista.filter(b=>b.id==='anuncie'),resto=bzLista.filter(b=>b.id!=='anuncie');bzLista=resto.concat(items,casa);montarBZ(bzLista);}};
/* anúncios: espaços + AdSense após consentimento (LGPD) */
const C=PD_CONFIG;
function fillSlots(){
  $$('.adslot').forEach(el=>{const key=el.dataset.slot,slot=C.AD_SLOTS[key]||'';
    if(C.ADSENSE_CLIENT&&slot){if(el.querySelector('ins'))return;el.innerHTML=`<span class="adlabel">Publicidade</span><ins class="adsbygoogle" style="display:block" data-ad-client="${C.ADSENSE_CLIENT}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;}
    else if(C.SHOW_AD_PLACEHOLDERS){el.innerHTML=`<span class="adlabel">Publicidade</span><div class="adph">Espaço para anúncio Google · ${key}</div>`;}
    else el.style.display='none';});
}
function loadAds(personalized){
  if(!C.ADSENSE_CLIENT)return;
  window.adsbygoogle=window.adsbygoogle||[];if(!personalized)window.adsbygoogle.requestNonPersonalizedAds=1;
  const s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+C.ADSENSE_CLIENT;
  s.onload=()=>$$('ins.adsbygoogle').forEach(()=>{try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch(e){}});document.head.appendChild(s);
}
fillSlots();
const consent=ls.get('pd_consent',null),ck=$('#cookie');
if(consent===null&&ck){ck.classList.add('show');}
else if(consent!==null)loadAds(consent==='all');
if(ck){ck.addEventListener('click',e=>{const b=e.target.closest('button[data-c]');if(!b)return;ls.set('pd_consent',b.dataset.c);ck.classList.remove('show');loadAds(b.dataset.c==='all');});}
$$('[data-open-cookies]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();ck&&ck.classList.add('show');}));
/* ano no rodapé */
$$('[data-year]').forEach(e=>e.textContent=new Date().getFullYear());
/* app instalável */
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register((window.PD_BASE||'')+'sw.js').catch(()=>{});
}
