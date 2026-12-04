/* PescaDicas — quadro "agora nas barras" da página inicial */
{
const TZ='America/Sao_Paulo';
const SPOTS=[{id:'sul',n:'Barra Sul',lat:-27.001109,lon:-48.605005,mlat:-27.005,mlon:-48.585},{id:'norte',n:'Barra Norte',lat:-26.973385,lon:-48.630718,mlat:-26.975,mlon:-48.600}];
const CARD=['N','NNE','NE','ENE','L','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO'];
const card=d=>d==null?'—':CARD[Math.round(((d%360)+360)%360/22.5)%16];
const nf=(v,d=0)=>v==null||isNaN(v)?'—':Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:false});
const tf=new Intl.DateTimeFormat('pt-BR',{timeZone:TZ,hour:'2-digit',minute:'2-digit'});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const box=document.getElementById('live');
async function j(u){const r=await fetch(u);if(!r.ok)throw new Error(r.status);return r.json();}
function idxNow(times,off){const n=Date.now();let k=0;times.forEach((t,i)=>{if(Date.parse(t+'Z')-off*1000<=n)k=i;});return k;}
function cond(w,g,wave){if((wave??0)>2||(g??0)>30)return ['Perigoso','#c0392b'];if((w??0)>=18||(wave??0)>1.5)return ['Difícil','#b7791f'];if((w??0)>=12||(wave??0)>1.1)return ['Moderado','#1f6f8b'];return ['Bom','#1d8a5b'];}
async function load(){
  const out=await Promise.all(SPOTS.map(async sp=>{
    const q=(a,b)=>`latitude=${a}&longitude=${b}&timezone=${encodeURIComponent(TZ)}&forecast_days=1`;
    const [w,m]=await Promise.allSettled([j(`https://api.open-meteo.com/v1/forecast?${q(sp.lat,sp.lon)}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kn`),j(`https://marine-api.open-meteo.com/v1/marine?${q(sp.mlat,sp.mlon)}&cell_selection=sea&hourly=wave_height,sea_surface_temperature`)]);
    const r={sp};
    if(w.status==='fulfilled'){const H=w.value.hourly,i=idxNow(H.time,w.value.utc_offset_seconds||0);r.w=H.wind_speed_10m[i];r.d=H.wind_direction_10m[i];r.g=H.wind_gusts_10m[i];}
    if(m.status==='fulfilled'){const H=m.value.hourly,i=idxNow(H.time,m.value.utc_offset_seconds||0);r.wave=H.wave_height[i];r.sst=H.sea_surface_temperature[i];}
    return r;}));
  const M=window.PDMare,now=Date.now(),rt=M?M.tideRate(now):0,h=M?M.tideAt(now):null,nx=M?M.tideExtremes(now,now+30*36e5).slice(0,1)[0]:null;
  const tide=rt>0.02?'Enchendo':rt<-0.02?'Vazando':'Estofo';
  box.querySelector('.live-body').innerHTML=out.map(r=>{const c=cond(r.w,r.g,r.wave);
    return `<div class="live-spot"><h3>${esc(r.sp.n)} <span style="background:${c[1]}">${c[0]}</span></h3><div class="live-grid">
      <div><small>Vento</small><b>${nf(r.w)} kn</b><i>${card(r.d)} · raj. ${nf(r.g)}</i></div>
      <div><small>Ondas</small><b>${nf(r.wave,1)} m</b><i>no mar aberto</i></div>
      <div><small>Maré</small><b>${tide}</b><i>${nx?esc(nx.type)+' '+tf.format(nx.d):''}</i></div>
      <div><small>Água</small><b>${nf(r.sst,1)}°</b><i>superfície</i></div></div></div>`;}).join('');
  box.querySelector('.live-time').textContent='Atualizado às '+tf.format(new Date());
}
if(box){load().catch(()=>{box.querySelector('.live-body').innerHTML='<p class="live-spot">Não foi possível carregar agora. Abra o painel completo.</p>';});setInterval(()=>load().catch(()=>{}),30*6e4);}
}
