/* VidaFonte: registo persistente e avaliação de crescimento sem diagnóstico automático. */
(async function(){
 const $=id=>document.getElementById(id);
 const today=new Date(); const isoToday=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
 $("data").value=isoToday;
 const message=(t,err=false)=>{const e=$("measurement-message");e.textContent=t;e.style.color=err?"#b42318":"#176b3a";};
 const ageMonths=(dob,date)=>{const a=new Date(dob+"T00:00:00"),b=new Date(date+"T00:00:00");let m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();if(b.getDate()<a.getDate())m--;return m;};
 const assessmentFor=(m,child)=>{
  const months=ageMonths(child.date_of_birth,m.data),muac=Number(m.braco||0);
  if(months<0)return {level:"warning",title:"Data inválida",detail:"A data da medição é anterior ao nascimento."};
  if(months>=6&&months<60&&muac>0){
   if(muac<11.5)return {level:"danger",title:"Risco nutricional elevado",detail:"Perímetro braquial abaixo de 11,5 cm. Procure avaliação presencial urgente num Centro de Saúde."};
   if(muac<12.5)return {level:"warning",title:"Risco nutricional",detail:"Perímetro braquial entre 11,5 e 12,4 cm. A criança deve ser avaliada por um profissional de saúde."};
  }
  return {level:"",title:"Registo guardado",detail:"Os valores foram guardados. Para classificar peso-para-idade, comprimento/altura-para-idade e peso-para-comprimento/IMC-para-idade são necessários cálculos padronizados da OMS, com idade exacta, sexo e referência adequada. Esta página ainda não emite esses índices nem substitui avaliação clínica."};
 };
 const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 try{
  await window.vfReady;
  if(!window.vf)throw new Error("A ligação ao sistema de dados não foi inicializada.");
  const user=await window.vf.requireUser();
  const child=await window.vf.currentChild();
  if(!child){$("child-name").textContent="Nenhuma criança seleccionada.";message("Registe ou seleccione uma criança antes de medir.",true);return;}
  window.vfActiveChild=child;
  $("child-name").innerHTML="<strong>Criança:</strong> "+escapeHTML(child.full_name)+" <span class='muted'>("+ageMonths(child.date_of_birth,isoToday)+" meses)</span>";
  let measurements=await window.vf.listMeasurements(child.id);
  const render=()=>{
   const history=$("historico"),chart=$("grafico");
   if(!measurements.length){history.innerHTML="<p class='muted'>Ainda não existem medições.</p>";chart.innerHTML="<p class='muted'>Registe a primeira medição.</p>";$("assessment").innerHTML="<p>Sem dados para avaliar.</p>";return;}
   history.innerHTML=measurements.slice().reverse().map(m=>"<div class='history-item'><strong>"+escapeHTML(m.data)+"</strong><br>Peso: "+m.peso+" kg · Altura: "+m.altura+" cm"+(m.braco?" · Braço: "+m.braco+" cm":"")+(m.cranio?" · Cabeça: "+m.cranio+" cm":"")+"<br><span class='muted'>Método da altura: "+(m.method==="camera_reference_2d"?"estimativa por câmara":"manual")+"</span></div>").join("");
   const max=Math.max(...measurements.map(m=>m.peso),1),min=Math.min(...measurements.map(m=>m.peso),0),range=Math.max(max-min,1);
   const pts=measurements.map((m,i)=>{const x=30+(i/Math.max(measurements.length-1,1))*340,y=150-((m.peso-min)/range)*110;return x+","+y;}).join(" ");
   chart.innerHTML="<p class='muted'>Peso (kg) ao longo das medições. Não representa percentis da OMS.</p><svg viewBox='0 0 400 180' role='img' aria-label='Evolução do peso' style='width:100%;height:auto'><line x1='25' y1='150' x2='380' y2='150' stroke='#9aa8a0'/><polyline points='"+pts+"' fill='none' stroke='#16834a' stroke-width='3'/>"+measurements.map((m,i)=>{const x=30+(i/Math.max(measurements.length-1,1))*340,y=150-((m.peso-min)/range)*110;return "<circle cx='"+x+"' cy='"+y+"' r='4' fill='#16834a'><title>"+m.data+": "+m.peso+" kg</title></circle>";}).join("")+"</svg><p class='muted'>Último registo: "+measurements[measurements.length-1].peso+" kg · "+measurements[measurements.length-1].altura+" cm</p>";
   const last=measurements[measurements.length-1],a=assessmentFor(last,child);
   $("assessment").className="assessment "+a.level;
   $("assessment").innerHTML="<strong>"+a.title+"</strong><p>"+a.detail+"</p><span class='muted'>Idade na medição: "+ageMonths(child.date_of_birth,last.data)+" meses · Esta informação é orientativa.</span>";
  };
  render();
  document.querySelectorAll('input[name="height-method"]').forEach(el=>el.addEventListener("change",()=>{
   const camera=document.querySelector('input[name="height-method"]:checked').value==="camera";
   $("vf-camera-panel").hidden=!camera;$("manual-height").hidden=camera;
   if(!camera){$("altura").required=true;window.vfCameraMeasurement=null;}else{$("altura").required=false;}
  }));
  $("save-measurement").addEventListener("click",async()=>{
   const data=$("data").value,peso=Number($("peso").value),altura=Number($("altura").value),braco=$("braco").value?Number($("braco").value):null,cranio=$("cranio").value?Number($("cranio").value):null;
   const camera=document.querySelector('input[name="height-method"]:checked').value==="camera";
   if(!data||!Number.isFinite(peso)||peso<0.5||peso>100||!Number.isFinite(altura)||altura<30||altura>220){message("Indique data, peso e altura válidos. A altura estimada pela câmara deve ser confirmada e preenchida no campo.",true);return;}
   if(data>isoToday||data<child.date_of_birth){message("A data da medição deve estar entre a data de nascimento e hoje.",true);return;}
   if(braco!==null&&(braco<5||braco>40)){message("Verifique o perímetro do braço.",true);return;}
   if(cranio!==null&&(cranio<20||cranio>70)){message("Verifique o perímetro da cabeça.",true);return;}
   const btn=$("save-measurement");btn.disabled=true;message("A guardar medição...");
   try{
    const base={data,peso,altura,braco,cranio,method:camera?"camera_reference_2d":"manual",cameraEstimate:camera?window.vfCameraMeasurement?.estimate:null,referenceCm:camera?window.vfCameraMeasurement?.referenceCm:null};
    const result=assessmentFor(base,child);base.notes="Avaliação VidaFonte: "+result.title+". "+result.detail;
    await window.vf.addMeasurement(child.id,base);
    measurements=await window.vf.listMeasurements(child.id);render();
    message("Medição guardada com sucesso na conta da criança.");
    if(result.level&&"Notification"in window){try{let permission=Notification.permission;if(permission==="default")permission=await Notification.requestPermission();if(permission==="granted")new Notification("VidaFonte: atenção à saúde infantil",{body:result.title+". "+result.detail});}catch(notificationError){console.warn("Notificação indisponível:",notificationError);}}
    ["peso","altura","braco","cranio"].forEach(id=>$(id).value="");
    window.vfCameraMeasurement=null;
   }catch(e){console.error("VidaFonte medição:",e);message("Não foi possível guardar: "+(e.message||"verifique a ligação e as permissões da base de dados."),true);}
   finally{btn.disabled=false;}
  });
  $("download-report").addEventListener("click",()=>window.print());
  if("Notification"in window&&Notification.permission==="default"){$("measurement-message").textContent="As notificações do navegador podem ser activadas nas definições do dispositivo.";}
 }catch(e){console.error("VidaFonte medições:",e);message(e.message||"Erro ao carregar os dados.",true);}
})();