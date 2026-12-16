(async function(){
 const section=document.getElementById("real"),box=section?.querySelector(".alert-box");if(!section||!box)return;
 const E=(t,c,s)=>{const n=document.createElement(t);if(c)n.className=c;if(s!==undefined)n.textContent=s;return n};
 const date=s=>s?new Date(s+"T00:00:00").toLocaleDateString("pt-PT"):"";
 const parse=s=>{try{return JSON.parse(s||"{}")}catch(_){return {}}};
 function entry(title,detail,kind,when){
  const d=E("div","vf-alert-entry");d.style.padding="8px 0";d.style.borderBottom="1px solid #f0cccc";
  const label=kind==="danger"?"🚨 ":kind==="success"?"✅ ":"⚠️ ";
  d.append(E("strong","",label+title));if(detail){d.append(document.createElement("br"),document.createTextNode(detail))}
  if(when){d.append(document.createElement("br"),E("small","",when))}
  return d;
 }
 async function load(){
  try{
   await window.vfReady;await window.vf.requireUser();const child=await window.vf.currentChild();
   if(!child){box.replaceChildren(E("strong","","Sem criança seleccionada."));return}
   const firstName=(child.full_name||child.name||"Criança").trim().split(/\s+/)[0];
   const footerName=document.getElementById("vf-child-firstname");if(footerName)footerName.textContent="Cuide de "+firstName+" todos os dias.";
   const items=[],measurements=await window.vf.listMeasurements(child.id);
   measurements.slice(-20).forEach(m=>items.push({date:m.data,kind:"success",title:"Nova medição de "+firstName+" registada",detail:"Peso: "+(m.peso??"—")+" kg · Altura/comprimento: "+(m.altura??"—")+" cm."}));
   for(let i=1;i<measurements.length;i++){
    const cur=measurements[i],prev=measurements[i-1],n=parse(cur.notes);
    [["peso","peso","kg",2],["altura","altura/comprimento","cm",1],["braco","perímetro braquial","cm",1],["cranio","perímetro da cabeça","cm",1]].forEach(([key,label,unit,digits])=>{
     const a=Number(cur[key]),b=Number(prev[key]);if(cur[key]!=null&&prev[key]!=null&&Number.isFinite(a)&&Number.isFinite(b)&&a<b)items.push({date:cur.data,kind:key==="peso"?"danger":"warning",title:"Redução detectada em "+firstName+": "+label,detail:"Passou de "+b.toFixed(digits)+" "+unit+" para "+a.toFixed(digits)+" "+unit+". Confirme as medições e procure avaliação na unidade sanitária."});
    });
    if(n.bilateral_edema)items.push({date:cur.data,kind:"danger",title:"Edema bilateral assinalado em "+firstName,detail:"Sinal de perigo. Procure avaliação urgente numa unidade sanitária."});
    (n.alerts||n.evaluation?.alerts||[]).forEach(a=>items.push({date:cur.data,kind:"warning",title:"Alerta nutricional de "+firstName,detail:String(a)}));
   }
   try{const r=await window.vf.client.from("child_health_tasks").select("*").eq("child_id",child.id).order("due_date",{ascending:true});if(!r.error)(r.data||[]).forEach(t=>{if(t.completed_at)items.push({date:t.completed_at,kind:"success",title:firstName+": "+t.title+" · concluída",detail:"Actividade marcada como concluída.",when:"Data: "+date(t.completed_at)});else if(t.due_date){const late=t.due_date<new Date().toISOString().slice(0,10);items.push({date:t.due_date,kind:late?"danger":"warning",title:firstName+": "+t.title+(late?" · em atraso":" · agendada"),detail:late?"Esta actividade está pendente.":"Actividade prevista para esta data.",when:"Data prevista: "+date(t.due_date)});}})}catch(_){}
   items.sort((a,b)=>(b.date||"").localeCompare(a.date||""));const seen=new Set(),unique=items.filter(x=>{const k=[x.date,x.title,x.detail].join("|");if(seen.has(k))return false;seen.add(k);return true}).slice();
   box.replaceChildren();if(!unique.length){box.append(E("strong","","✓ Sem novos alertas"),document.createElement("br"),document.createTextNode("As actualizações de saúde da criança aparecerão aqui."));return}
   unique.forEach((x,i)=>{if(i)box.append(document.createElement("hr"));box.append(entry(x.title,x.detail,x.kind,x.when||"Actualização: "+date(x.date)))});
  }catch(e){console.error("Notificações VidaFonte:",e);box.replaceChildren(E("strong","","Não foi possível carregar as notificações."))}
 }
 await load();
 try{const child=await window.vf.currentChild();if(child&&window.vf.client.channel)window.vf.client.channel("vf-alerts-"+child.id).on("postgres_changes",{event:"*",schema:"public",table:"growth_measurements",filter:"child_id=eq."+child.id},load).on("postgres_changes",{event:"*",schema:"public",table:"child_health_tasks",filter:"child_id=eq."+child.id},load).subscribe()}catch(_){}
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)load()});
})();