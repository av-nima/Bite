/* Bite add-on: steps + gym -> estimated burn and weight change.
   Loaded by index.html with: <script src="activity.js"></script> (just before </body>) */
(function(){
"use strict";
const GYM={weights:["Weights",5],cardio:["Cardio",7],hiit:["HIIT",9],other:["Other",5]};
const acts=()=>(S.act=S.act&&typeof S.act==="object"?S.act:{});
const fmt=n=>Math.round(n).toLocaleString();

/* Estimated calories burned for a day. Steps above 3,000 and gym time are added on top of
   resting burn x1.2. With no steps or gym info it falls back to your usual maintenance. */
function burn(k){
  const P=S.prof;if(!P||!P.w)return null;
  const a=acts()[k]||{},c=calcBody();
  if(a.steps==null&&a.gym==null)return{kcal:c.tdee,est:false};
  const st=Math.max(0,(a.steps==null?4000:a.steps)-3000)*0.0005*P.w;
  const g=GYM[a.type]||GYM.other,gm=a.gym==="yes"?(g[1]-1)*P.w*((a.min||60)/60):0;
  return{kcal:Math.round(c.bmr*1.2+st+gm),est:true};
}

const css=document.createElement("style");
css.textContent="#actCard h4{margin:0;font-size:17px}#actCard small{color:var(--mute);font-size:13px}#actCard .ar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}#actCard .agrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.ab{background:var(--fill);border-radius:12px;padding:9px 12px;font-weight:600;font-size:14px}";
document.head.appendChild(css);
document.body.insertAdjacentHTML("beforeend",
'<div class="sheet" id="stSheet"><div class="sh"><h2>Steps</h2><p class="pday" id="stDay"></p>'+
'<input id="stIn" type="number" inputmode="numeric" placeholder="e.g. 8000">'+
'<div class="eb" style="margin-top:12px"><button id="stCancel">Cancel</button><button id="stSave" style="background:var(--blue);color:#fff">Save</button></div></div></div>'+
'<div class="sheet" id="gySheet"><div class="sh"><h2>Gym</h2><p class="pday" id="gyDay"></p>'+
'<div class="pgrid" id="gyGrid"><button data-t="weights" class="cur">Weights</button><button data-t="cardio">Cardio</button><button data-t="hiit">HIIT</button><button data-t="other">Other</button></div>'+
'<label class="srv">Minutes <input id="gyMin" type="number" inputmode="numeric" value="60"></label>'+
'<div class="eb"><button id="gyCancel">Cancel</button><button id="gySave" style="background:var(--blue);color:#fff">Save</button></div></div></div>');

const card=document.createElement("div");card.className="card";card.id="actCard";
document.querySelector("#pgDiary .card").after(card);

const row=()=>{const r=document.createElement("div");r.className="ar";return r};
const btn=(t,fn)=>{const b=document.createElement("button");b.className="ab";b.textContent=t;b.onclick=fn;return b};
function put(k,o){const m=acts();m[k]=Object.assign(m[k]||{},o);save();renderAct()}

function renderAct(){
  const k=key(cur),a=acts()[k]||{},b=burn(k),eaten=dT(k).cal;
  card.textContent="";
  const hd=row();hd.style.marginTop="0";
  const h=document.createElement("h4");h.textContent="Activity";
  const s=document.createElement("small");
  s.textContent=b?"~"+fmt(b.kcal)+" kcal burned"+(b.est?"":" (typical)"):"Set up Me for burn estimates";
  hd.append(h,s);card.appendChild(hd);
  const r1=row();
  r1.append(btn(a.steps!=null?"👟 "+fmt(a.steps)+" steps":"👟 Add steps",openSteps));
  card.appendChild(r1);
  if(a.gym==null){
    const q=row(),t=document.createElement("b");t.style.fontSize="15px";
    t.textContent=k===key(new Date())?"Did you go to the gym today?":"Did you go to the gym this day?";
    q.appendChild(t);card.appendChild(q);
    const g=document.createElement("div");g.className="agrid";
    g.append(btn("Yes",openGym),btn("No",()=>put(k,{gym:"no"})),btn("Rest day",()=>put(k,{gym:"rest"})));
    card.appendChild(g);
  }else{
    const g=row(),t=document.createElement("span");
    t.textContent=a.gym==="yes"?"🏋️ "+(GYM[a.type]||GYM.other)[0]+" · "+(a.min||60)+" min":a.gym==="rest"?"Rest day":"No gym";
    g.append(t,btn("Change",()=>{const o=acts()[k];delete o.gym;delete o.type;delete o.min;save();renderAct()}));
    card.appendChild(g);
  }
  if(b&&eaten>0){
    const d=b.kcal-eaten,r=row(),t=document.createElement("small");
    t.textContent="Eaten "+fmt(eaten)+" · Burned ~"+fmt(b.kcal)+" → "+(d>=0?"deficit ":"surplus ")+fmt(Math.abs(d))+" kcal (≈ "+(d>=0?"−":"+")+(Math.abs(d)/7700).toFixed(2)+" kg)";
    r.appendChild(t);card.appendChild(r);
  }
}

/* steps */
function openSteps(){
  const a=acts()[key(cur)]||{};
  $("stIn").value=a.steps!=null?a.steps:"";
  $("stDay").textContent=cur.toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"});
  $("stSheet").classList.add("on");
}
function saveSteps(n){if(!(n>=0&&n<=100000))return false;put(key(cur),{steps:Math.round(n)});return true}
$("stSave").onclick=()=>{if($("stIn").value!==""&&saveSteps(parseFloat($("stIn").value)))$("stSheet").classList.remove("on")};
$("stCancel").onclick=()=>$("stSheet").classList.remove("on");

/* gym */
let gt="weights";
function openGym(){
  $("gyDay").textContent=cur.toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"});
  $("gySheet").classList.add("on");
}
document.querySelectorAll("#gyGrid button").forEach(b=>b.onclick=()=>{gt=b.dataset.t;document.querySelectorAll("#gyGrid button").forEach(x=>x.classList.toggle("cur",x===b))});
$("gySave").onclick=()=>{
  put(key(cur),{gym:"yes",type:gt,min:Math.min(300,Math.max(5,parseInt($("gyMin").value)||60))});
  $("gySheet").classList.remove("on");toast("Gym logged");
};
$("gyCancel").onclick=()=>$("gySheet").classList.remove("on");
["stSheet","gySheet"].forEach(id=>$(id).addEventListener("click",e=>{if(e.target===$(id))$(id).classList.remove("on")}));

/* hook into the app */
const _render=render;
window.render=function(){const x=_render.apply(this,arguments);try{renderAct()}catch(e){}return x};

const _summarize=summarize;
window.summarize=function(days){
  _summarize.apply(this,arguments);
  try{
    const today=sod(new Date());let net=0,n=0;
    days.forEach(d=>{if(sod(d)>today)return;const k=key(d),e=dT(k).cal,b=burn(k);if(e>0&&b){net+=b.kcal-e;n++}});
    if(n){const kg=-net/7700;$("rStats").append(stat("Est. weight change",(kg>0?"+":"")+kg.toFixed(2)+" kg"),stat("Avg deficit / day",fmt(net/n)+" kcal"))}
  }catch(e){}
};

const _backup=backupJSON;
window.backupJSON=function(){const o=JSON.parse(_backup());o.act=S.act||{};return JSON.stringify(o)};
const _restore=$("bRestore").onclick;
$("bRestore").onclick=function(){
  try{
    const d=JSON.parse($("bText").value.trim());
    if(d&&d.act&&typeof d.act==="object"){
      const m=acts();
      Object.keys(d.act).forEach(k=>{
        if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||m[k])return;const z=d.act[k]||{},o={};
        if(z.steps!=null)o.steps=Math.max(0,Math.min(100000,+z.steps||0));
        if(["yes","no","rest"].includes(z.gym))o.gym=z.gym;
        if(GYM[z.type])o.type=z.type;
        if(z.min)o.min=Math.min(300,+z.min||60);
        m[k]=o;
      });
      save();
    }
  }catch(e){}
  return _restore.apply(this,arguments);
};

renderAct();
})();
