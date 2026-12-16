/* VidaFonte | Cartão de vigilância do crescimento. A classificação OMS completa requer tabelas LMS oficiais. */
(async function(){
 const $=id=>document.getElementById(id), today=new Date(), isoToday=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
 $("data").value=isoToday;
 const message=(t,err=false)=>{const e=$("measurement-message");e.textContent=t;e.style.color=err?"#b42318":"#176b3a";};
 const ageDays=(dob,date)=>Math.floor((new Date(date+"T00:00:00")-new Date(dob+"T00:00:00"))/86400000);
 const ageMonths=(dob,date)=>{const a=new Date(dob+"T00:00:00"),b=new Date(date+"T00:00:00");let m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();if(b.getDate()<a.getDate())m--;return m;};
 const ageText=(days)=>{const months=Math.floor(days/30.4375);return months<24?months+" meses":Math.floor(months/12)+" anos e "+(months%12)+" meses";};
 const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const parseNotes=s=>{try{return JSON.parse(s||"{}")}catch(_){return {legacy_notes:s||""}}};
 const classify=(m,child,previous)=>{
  const days=ageDays(child.date_of_birth,m.data),months=ageMonths(child.date_of_birth,m.data),meta=parseNotes(m.notes),muac=Number(m.braco||0);
  const alerts=[];
  if(days<0)return {level:"danger",title:"Data inválida",detail:"A medição é anterior à data de nascimento.",alerts:["Data inválida"]};
  if(meta.bilateral_edema)return {level:"danger",title:"Sinal de perigo: edema bilateral",detail:"O inchaço bilateral dos pés exige avaliação clínica urgente numa unidade sanitária. Não aguarde por nova medição.",alerts:["Edema bilateral: encaminhamento urgente"]};
  if(months>=6&&months<60&&muac>0){
   if(muac<11.5)return {level:"danger",title:"Possível desnutrição aguda grave",detail:"Perímetro braquial inferior a 11,5 cm. Encaminhar imediatamente para avaliação e tratamento numa unidade sanitária.",alerts:["MUAC abaixo de 11,5 cm"]};
   if(muac<12.5)return {level:"warning",title:"Possível desnutrição aguda moderada",detail:"Perímetro braquial entre 11,5 e 12,4 cm. A criança precisa de avaliação por profissional de saúde.",alerts:["MUAC entre 11,5 e 12,4 cm"]};
  }
  if(previous){
   const changes=[
    {key:"peso",label:"peso",unit:"kg",digits:2,threshold:0.05},
    {key:"altura",label:"comprimento/altura",unit:"cm",digits:1,threshold:0.5},
    {key:"braco",label:"perímetro braquial",unit:"cm",digits:1,threshold:0.3},
    {key:"cranio",label:"perímetro craniano",unit:"cm",digits:1,threshold:0.5}
   ];
   for(const item of changes){
    const current=Number(m[item.key]),prior=Number(previous[item.key]);
    if(m[item.key]!==null&&m[item.key]!==undefined&&previous[item.key]!==null&&previous[item.key]!==undefined&&Number.isFinite(current)&&Number.isFinite(prior)&&current<prior){
     const diff=prior-current,percent=prior>0?(diff/prior)*100:0;
     const severity=item.key==="peso"&&percent>=5?"warning":"info";
     alerts.push("REDUÇÃO DETECTADA: "+item.label+" passou de "+prior.toFixed(item.digits)+" "+item.unit+" para "+current.toFixed(item.digits)+" "+item.unit+" (−"+diff.toFixed(item.digits)+" "+item.unit+"). "+(diff>=item.threshold?"Confirme a medição e avalie a evolução com um profissional de saúde.":"A diferença é pequena e pode resultar de variação/erro de medição; confirme antes de concluir que houve perda."));
    }
   }
  }
  const complete=months<=60&&["male","female","masculino","feminino","m","f"].includes(String(child.sex||"").toLowerCase());
  return {level:alerts.length?"warning":"",title:alerts.length?"Atenção: alteração face à medição anterior":"Registo recebido",detail:alerts.length?alerts.join(" "):"Não foram identificados alertas nos campos de rastreio preenchidos. Isto NÃO confirma estado nutricional saudável. É necessária a avaliação pelos padrões OMS de peso/idade, altura/idade e peso/altura ou IMC/idade.",alerts,months,complete};
 };
 function svgChart(rows,key,label,unit){
  if(!rows.length)return "<p class='muted'>Sem dados.</p>";
  const vals=rows.map(x=>Number(x[key])).filter(Number.isFinite);if(!vals.length)return "<p class='muted'>Sem valores de "+label+".</p>";
  const lo=Math.min(...vals),hi=Math.max(...vals),range=Math.max(hi-lo,Math.abs(hi)*.08,0.5),n=rows.length;
  const x=i=>42+i*76,y=v=>140-((v-(lo-range*.12))/(range*1.24))*105;
  return "<div style='overflow-x:auto'><svg viewBox='0 0 "+Math.max(380,42+(n-1)*76+30)+" 190' style='width:100%;min-width:340px;height:auto' role='img' aria-label='Gráfico de "+label+" por data'><line x1='35' y1='145' x2='"+Math.max(370,42+(n-1)*76+20)+"' y2='145' stroke='#aab6ae'/><polyline points='"+rows.map((r,i)=>x(i)+","+y(Number(r[key]))).join(" ")+"' fill='none' stroke='#16834a' stroke-width='3'/>"+rows.map((r,i)=>"<circle cx='"+x(i)+"' cy='"+y(Number(r[key]))+"' r='5' fill='#16834a'><title>"+escapeHTML(r.data)+" · "+Number(r[key]).toFixed(1)+" "+unit+"</title></circle><text x='"+x(i)+"' y='165' text-anchor='middle' font-size='9' fill='#526057'>"+escapeHTML(r.data.slice(5))+"</text><text x='"+x(i)+"' y='"+(y(Number(r[key]))-10)+"' text-anchor='middle' font-size='10' fill='#26352b'>"+Number(r[key]).toFixed(1)+"</text>").join("")+"</svg></div><p class='muted'>"+label+" ("+unit+"). Datas no eixo horizontal; valores indicados junto a cada ponto.</p>";
 }
 function render(){
  const history=$("historico"),chart=$("grafico");
  if(!measurements.length){history.innerHTML="<p class='muted'>Ainda não existem medições.</p>";chart.innerHTML="<p class='muted'>Registe a primeira consulta.</p>";$("assessment").innerHTML="<p>Sem dados para avaliar.</p>";return;}
  history.innerHTML=measurements.slice().reverse().map(m=>{const meta=parseNotes(m.notes),months=ageMonths(child.date_of_birth,m.data);return "<div class='history-item'><strong>Consulta de "+escapeHTML(new Date(m.data+"T00:00:00").toLocaleDateString("pt-PT"))+"</strong><br><b>Idade:</b> "+ageText(ageDays(child.date_of_birth,m.data))+"<br><b>Peso:</b> "+m.peso+" kg · <b>Comprimento/altura:</b> "+m.altura+" cm<br>"+(m.braco?"<b>Perímetro braquial:</b> "+m.braco+" cm · ":"")+(m.cranio?"<b>Perímetro da cabeça:</b> "+m.cranio+" cm":"")+(m.braco||m.cranio?"<br>":"")+"<span class='muted'>Método: "+(m.method==="camera_reference_2d"?"estimativa assistida por câmara":"manual")+" · "+(meta.position==="lying"?"deitado":meta.position==="standing"?"de pé":"posição não registada")+"</span>"+(meta.bilateral_edema?"<p class='muted'>Edema bilateral assinalado</p>":"")+"</div>";}).join("");
  chart.innerHTML=svgChart(measurements,"peso","Peso","kg")+svgChart(measurements,"altura","Comprimento / altura","cm");
  const last=measurements[measurements.length-1],prev=measurements.length>1?measurements[measurements.length-2]:null,a=classify(last,child,prev);
  $("assessment").className="assessment "+a.level;
  $("assessment").innerHTML="<strong>"+a.title+"</strong><p>"+a.detail+"</p><span class='muted'>Idade na última consulta: "+ageText(ageDays(child.date_of_birth,last.data))+" · Sexo registado: "+escapeHTML(child.sex||"não informado")+".</span>";
 }
 let child,measurements=[];
 try{
  await window.vfReady;if(!window.vf)throw new Error("A ligação à base de dados não foi inicializada.");
  await window.vf.requireUser();child=await window.vf.currentChild();
  if(!child){$("child-name").textContent="Nenhuma criança seleccionada.";message("Registe ou seleccione uma criança antes de medir.",true);return;}
  if(!child.date_of_birth)throw new Error("A criança não tem data de nascimento cadastrada.");
  window.vfActiveChild=child;
  $("child-name").innerHTML="<strong>Criança:</strong> "+escapeHTML(child.full_name);
  $("child-birth").textContent="Nascimento: "+new Date(child.date_of_birth+"T00:00:00").toLocaleDateString("pt-PT")+" · Sexo: "+(child.sex||"não informado")+" · Idade hoje: "+ageText(ageDays(child.date_of_birth,isoToday));
  const daysToday=ageDays(child.date_of_birth,isoToday);
  $("measurement-position").value=daysToday<731?"lying":"standing";
  $("measurement-position").addEventListener("change",()=>{const expected=ageDays(child.date_of_birth,$("data").value)<731?"lying":"standing";if($("measurement-position").value!==expected)message("Segundo o protocolo OMS, use "+(expected==="lying"?"comprimento deitado para menores de 24 meses.":"altura de pé a partir dos 24 meses."),true);});
  measurements=await window.vf.listMeasurements(child.id);render();
  document.querySelectorAll('input[name="height-method"]').forEach(el=>el.addEventListener("change",()=>{const camera=document.querySelector('input[name="height-method"]:checked').value==="camera";$("vf-camera-panel").hidden=!camera;$("manual-height").hidden=false;$("altura").required=true;window.vfCameraMeasurement=null;}));
  $("save-measurement").addEventListener("click",async()=>{
   const data=$("data").value,peso=Number($("peso").value),altura=Number($("altura").value),braco=$("braco").value?Number($("braco").value):null,cranio=$("cranio").value?Number($("cranio").value):null,camera=document.querySelector('input[name="height-method"]:checked').value==="camera",months=ageMonths(child.date_of_birth,data),days=ageDays(child.date_of_birth,data),position=$("measurement-position").value;
   if(!data||data>isoToday||data<child.date_of_birth){message("A data deve estar entre o nascimento e hoje.",true);return;}
   if(!Number.isFinite(peso)||peso<0.5||peso>100||!Number.isFinite(altura)||altura<30||altura>220){message("Indique peso e altura válidos. Confirme sempre a estimativa da câmara com instrumento adequado.",true);return;}
   if((days<731&&position!=="lying")||(days>=731&&position!=="standing")){message("Posição incorrecta para a idade. Use "+(months<24?"comprimento deitado.":"altura de pé."),true);return;}
   if(braco!==null&&(braco<5||braco>40)){message("Verifique o perímetro braquial.",true);return;}if(cranio!==null&&(cranio<20||cranio>70)){message("Verifique o perímetro da cabeça.",true);return;}
   const btn=$("save-measurement");btn.disabled=true;message("A guardar consulta...");
   try{
    const previous=measurements.length?measurements[measurements.length-1]:null,base={data,peso,altura,braco,cranio,method:"manual",cameraEstimate:null,referenceCm:null};
    const evaluation=classify(base,child,previous);
    base.notes=JSON.stringify({source:"VidaFonte growth card",position,bilateral_edema:$("edema").checked,age_days:ageDays(child.date_of_birth,data),age_months:months,sex:child.sex||null,bmi:Number((peso/((altura/100)**2)).toFixed(2)),assessment_title:evaluation.title,assessment_detail:evaluation.detail,alerts:evaluation.alerts||[],camera_used_for_visual_check:camera,who_z_scores:"not_calculated"});
    await window.vf.addMeasurement(child.id,base);
    measurements=await window.vf.listMeasurements(child.id);render();message("Consulta guardada. Todos os valores e os dados de avaliação foram associados à criança.");
    if(evaluation.alerts?.length&&"Notification"in window){try{let permission=Notification.permission;if(permission==="default")permission=await Notification.requestPermission();if(permission==="granted"){const body=evaluation.title+": "+evaluation.detail;if("serviceWorker"in navigator){const reg=await navigator.serviceWorker.ready;await reg.showNotification("VidaFonte · Saúde infantil",{body,tag:"vidafonte-"+child.id+"-"+data});}else new Notification("VidaFonte · Saúde infantil",{body});}}catch(err){console.warn("Notificação não apresentada",err);}}
    ["peso","altura","braco","cranio"].forEach(id=>$(id).value="");$("edema").checked=false;window.vfCameraMeasurement=null;
   }catch(e){console.error(e);message("Falha ao guardar no Supabase: "+(e.message||"verifique a ligação/permissões."),true);}finally{btn.disabled=false;}
  });
  $("download-report").addEventListener("click",()=>window.print());
 }catch(e){console.error("VidaFonte medição:",e);message(e.message||"Erro ao carregar dados.",true);}
})();