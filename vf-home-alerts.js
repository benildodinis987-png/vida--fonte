(async function(){
 const section=document.getElementById("real"),box=section?.querySelector(".alert-box");if(!section||!box)return;
 const original=box.innerHTML;
 const E=(t,c,s)=>{const n=document.createElement(t);if(c)n.className=c;if(s!==undefined)n.textContent=s;return n};
 const date=s=>s?new Date(s+"T00:00:00").toLocaleDateString("pt-PT"):"";
 const parse=s=>{try{return JSON.parse(s||"{}")}catch(_){return {}}};
 function add(title,detail,kind="warning",dateText=""){
  const card=box.cloneNode(false);card.classList.add("vf-alert-item");const strong=E("strong","",kind==="danger"?"🚨 "+title:kind==="success"?"✅ "+title:"⚠️ "+title);card.append(strong);
  if(detail)card.append(document.createElement("br"),document.createTextNode(detail));
  if(dateText)card.append(document.createElement("br"),E("small","",dateText));
  return card;
 }
 async function load(){
  try{
   await window.vfReady;await window.vf.requireUser();
   const child=await window.vf.currentChild();
   if(!child){box.innerHTML=original;return}
   const items=[];
   const measurements=await window.vf.listMeasurements(child.id);
   measurements.slice(-20).forEach(m=>items.push({date:m.data,kind:"success",title:"Nova medição registada",detail:"Peso: "+(m.peso??"—")+" kg · Altura/comprimento: "+(m.altura??"—")+" cm."}));
   for(let i=1;i<measurements.length;i++){
    const cur=measurements[i],prev=measurements[i-1],n=parse(cur.notes);
    const labels=[["peso","peso","kg",2],["altura","altura/comprimento","cm",1],["braco","perímetro braquial","cm",1],["cranio","perímetro da cabeça","cm",1]];
    labels.forEach(([key,label,unit,digits])=>{
     const a=Number(cur[key]),b=Number(prev[key]);
     if(cur[key]!=null&&prev[key]!=null&&Number.isFinite(a)&&Number.isFinite(b)&&a<b){
      items.push({date:cur.data,kind:key==="peso"?"danger":"warning",title:"Redução detectada: "+label,detail:"Passou de "+b.toFixed(digits)+" "+unit+" para "+a.toFixed(digits)+" "+unit+". Confirme as medições e procure avaliação na unidade sanitária."});
     }
    });
    if(n.bilateral_edema)items.push({date:cur.data,kind:"danger",title:"Edema bilateral assinalado",detail:"Sinal de perigo. Procure avaliação urgente numa unidade sanitária."});
    const alerts=n.alerts||n.evaluation?.alerts||[];
    alerts.forEach(a=>items.push({date:cur.data,kind:"warning",title:"Alerta da avaliação nutricional",detail:String(a)}));
   }
   let tasks=[];
   try{const r=await window.vf.client.from("child_health_tasks").select("*").eq("child_id",child.id).order("due_date",{ascending:true});if(!r.error)tasks=r.data||[]}catch(_){}
   tasks.forEach(t=>{if(t.completed_at)items.push({date:t.completed_at,kind:"success",title:t.title+" · concluída",detail:"Actividade marcada como concluída.",meta:"Data: "+date(t.completed_at)});else if(t.due_date){const late=t.due_date<new Date().toISOString().slice(0,10);items.push({date:t.due_date,kind:late?"danger":"warning",title:t.title+(late?" · em atraso":" · agendada"),detail:late?"Esta actividade está pendente. Actualize o estado após a realização.":"Actividade prevista para esta data.",meta:"Data prevista: "+date(t.due_date)});}});
   items.sort((a,b)=>(b.date||"").localeCompare(a.date||""));
   const unique=[];const seen=new Set();items.forEach(x=>{const k=[x.date,x.title,x.detail].join("|");if(!seen.has(k)){seen.add(k);unique.push(x)}});
   const first=unique[0];const cards=unique.slice(0,12).map(x=>add(x.title,x.detail,x.kind,x.meta||("Actualização: "+date(x.date))));
   if(!cards.length){box.innerHTML="<strong>✓ Sem novos alertas</strong><br>As actualizações de saúde da criança aparecerão aqui.";}else{
    const frag=document.createDocumentFragment();cards.forEach(c=>frag.append(c));box.replaceWith(...cards);box.remove();
   }
  }catch(e){console.error("Notificações VidaFonte:",e);box.innerHTML=original;}
 }
 await load();
 if(window.vf?.client?.channel){
  const child=await window.vf.currentChild().catch(()=>null);
  if(child)window.vf.client.channel("vf-alerts-"+child.id).on("postgres_changes",{event:"*",schema:"public",table:"growth_measurements",filter:"child_id=eq."+child.id},load).on("postgres_changes",{event:"*",schema:"public",table:"child_health_tasks",filter:"child_id=eq."+child.id},load).subscribe();
 }
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)load()});
})();