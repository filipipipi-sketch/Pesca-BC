/* PescaDicas — maré do Porto de Itajaí (ajuste às previsões oficiais da Marinha) */
(function(){
var TIDE={z0:0.5934,ep:Date.UTC(2024,0,1),c:[["M2",28.9841042,"M2",-0.033,-0.2516],["S2",30,"",-0.1537,0.065],["N2",28.4397295,"M2",-0.0353,0.015],["K2",30.0821373,"K2",0.0323,-0.038],["K1",15.0410686,"K1",-0.0625,0.0094],["O1",13.9430356,"O1",-0.0596,-0.0893],["P1",14.9589314,"",-0.0181,0],["Q1",13.3986609,"O1",0.0301,0.0081],["M4",57.9682084,"M4",-0.0507,0.0349],["MS4",58.9841042,"M2",-0.0185,0.0324],["MN4",57.4238337,"M4",-0.0011,-0.0199],["M3",43.4761563,"M3",-0.016,0.0295],["2N2",27.8953548,"M2",0.0058,-0.0157],["NU2",28.5125831,"M2",0.0035,-0.0074],["L2",29.5284789,"M2",-0.0012,0],["T2",29.9589333,"",-0.0049,-0.0001],["MU2",27.9682084,"M2",0.0239,0.0134],["M6",86.9523127,"M6",-0.0028,-0.0064],["2MS6",87.9682084,"M4",-0.0023,0.0123],["MK3",44.0251729,"MK3",0.0053,-0.019],["SK3",45.0410686,"K1",0.0062,0.0004],["2SK5",75.0410686,"K1",-0.0005,0.0007],["MO3",42.9271398,"MO3",0.0185,0.0046],["M8",115.9364166,"M8",-0.0004,0.0001],["SN4",58.4397295,"M2",-0.0002,-0.0028],["S4",60,"",0.0005,-0.0003],["J1",15.5854433,"K1",0.0027,-0.0013],["OO1",16.1391017,"OO1",0.0006,0.0029],["2Q1",12.8542862,"O1",-0.0045,-0.0037],["MSF",1.0158958,"M2",0.0017,-0.0046],["MM",0.5443747,"MM",0.0009,-0.0024],["MF",1.0980331,"MF",-0.0046,0.0037],["SA",0.0410686,"",-0.0002,0.0021],["SSA",0.0821373,"",-0.0055,-0.0051]]};
var RAD=Math.PI/180;
function nodal(ms){var d=(ms-Date.UTC(2000,0,1,12))/864e5,N=(125.0445-0.0529538*d)*RAD,c=Math.cos(N),s=Math.sin(N),c2=Math.cos(2*N),s2=Math.sin(2*N);
  var fM2=1.0004-0.0373*c+0.0002*c2,uM2=-2.14*s,fO1=1.0089+0.1871*c-0.0147*c2,uO1=10.80*s-1.34*s2,fK1=1.0060+0.1150*c-0.0088*c2,uK1=-8.86*s+0.68*s2,fK2=1.0241+0.2863*c+0.0083*c2,uK2=-17.74*s+0.68*s2;
  return {'':[1,0],M2:[fM2,uM2],O1:[fO1,uO1],K1:[fK1,uK1],K2:[fK2,uK2],M4:[fM2*fM2,2*uM2],M3:[fM2**1.5,1.5*uM2],M6:[fM2**3,3*uM2],M8:[fM2**4,4*uM2],MK3:[fM2*fK1,uM2+uK1],MO3:[fM2*fO1,uM2+uO1],OO1:[1+0.640*c+0.134*c2,-36.68*s+4.02*s2],MM:[1-0.130*c,0],MF:[1.043+0.414*c,-23.74*s+2.68*s2]};}
let nodCache={k:-1,v:null};
function tideAt(ms){var dk=Math.floor(ms/864e5);if(nodCache.k!==dk)nodCache={k:dk,v:nodal(ms)};var nd=nodCache.v,th=(ms-TIDE.ep)/36e5;let s=TIDE.z0;
  for(var [n,w,k,a,b] of TIDE.c){var [f,u]=nd[k],x=(w*th+u)*RAD;s+=f*(a*Math.cos(x)+b*Math.sin(x));}return s;}
var tideRate=ms=>(tideAt(ms+18e5)-tideAt(ms-18e5)); // m/h
function tideExtremes(a,b){var st=6*6e4,raw=[];let p=tideAt(a-st),c=tideAt(a);
  for(let t=a;t<=b;t+=st){var n=tideAt(t+st);if((c>p&&c>=n)||(c<p&&c<=n))raw.push({d:new Date(t),h:c,type:c>p?'Alta':'Baixa'});p=c;c=n;}
  let L=raw.slice(),changed=true;while(changed){changed=false;for(let i=0;i<L.length-1;i++){if(Math.abs(L[i].h-L[i+1].h)<0.07){L.splice(i,2);changed=true;break;}}}
  var out=[];L.forEach(e=>{var last=out[out.length-1];if(last&&last.type===e.type){if((e.type==='Alta'&&e.h>last.h)||(e.type==='Baixa'&&e.h<last.h))out[out.length-1]=e;}else out.push(e);});return out;}


window.PDMare={tideAt:tideAt,tideRate:tideRate,tideExtremes:tideExtremes};
})();
