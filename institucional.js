(function(){
const $=id=>document.getElementById(id);let map=null,markers=[];
const today=new Date(),monthStart=new Date(today.getFullYear(),today.getMonth(),1);
$('date-from').value=monthStart.toISOString().slice(0,10);$('date-to').value=today.toISOString().slice(0,10);$('report-month').value=today.toISOString().slice(0,7);$('report-year').value=today.getFullYear();
function msg(el,text,error=true){el.textContent=text;el.style.color=error?'#a72d25':'#176b42'}
async function ready(){await window.vfReady;return window.vf.client}
async function session(){const c=await ready();const {data}=await c.auth.getSession();return data.session}
async function load(){const c=await ready();const {data,error}=await c.rpc('institutional_dashboard',{p_start:$('date-from').value,p_end:$('date-to').value});if(error)throw error;return data}
function stat(label,value,detail){const d=document.createElement('article');d.className='stat';const s=document.createElement('span');s.textContent=label;const b=document.createElement('strong');b.textContent=Number(value||0).toLocaleString('pt-PT');const small=document.createElement('span');small.textContent=detail||'';d.append(s,b,small);return d}
function renderStats(d){const s=d.summary||{};$('stats').replaceChildren(stat('Crianças registadas',s.children_total,'Faixa etária: 0–9 anos'),stat('Novas crianças no período',s.children_new,'Cadastros dentro do período'),stat('Medições registadas',s.measurements_period,'Peso e crescimento'),stat('Actividades em atraso',s.tasks_overdue,'Consultas, vacinas e acompanhamento'),stat('Alertas de redução de peso',s.weight_drop_children,'Sinal para confirmação da medição'),stat('Actividades concluídas',s.tasks_completed,'Registos de conclusão'),stat('Famílias/encarregados',s.guardians_total,'Contas ligadas a crianças'),stat('Localidades identificadas',(d.localities||[]).length,'Com registos de crianças'))}
function renderMap(localities){
 if(!window.L){$('map-note').textContent='Biblioteca do mapa indisponível. Actualize a página.';return}
 if(!map){
  map=L.map('indicator-map',{scrollWheelZoom:true}).setView([-13.0,35.0],5);
  const tiles=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'});
  tiles.addTo(map);
  tiles.on('tileerror',()=>{$('map-note').textContent='Não foi possível carregar o mapa-base. Verifique a ligação à internet e tente actualizar.';});
 }
 markers.forEach(m=>m.remove());markers=[];
 const valid=(localities||[]).filter(x=>{
  if(x.latitude===null||x.latitude===undefined||x.latitude===''||x.longitude===null||x.longitude===undefined||x.longitude==='')return false;
  const lat=Number(x.latitude),lng=Number(x.longitude);
  return Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180&&(lat!==0||lng!==0);
 });
 valid.forEach(x=>{
  const rate=Number(x.weight_drop_rate||0),color=rate>=20?'#d74a42':rate>=8?'#e6a52c':'#26945f',radius=Math.max(9,Math.min(25,9+Math.sqrt(Number(x.children_count||0))*2));
  const m=L.circleMarker([Number(x.latitude),Number(x.longitude)],{radius,fillColor:color,color:'#ffffff',weight:2,opacity:1,fillOpacity:.9}).addTo(map);
  m.bindPopup('<strong>'+esc(x.locality)+'</strong><br>'+esc(x.district||'')+(x.province?' · '+esc(x.province):'')+'<br>Crianças: '+Number(x.children_count||0)+'<br>Alertas de redução de peso: '+rate.toFixed(1)+'%<br><small>Indicador de acompanhamento, não diagnóstico.</small>');
  markers.push(m);
 });
 if(markers.length===1){map.setView(markers[0].getLatLng(),9);}
 else if(markers.length>1){map.fitBounds(L.featureGroup(markers).getBounds().pad(.2),{maxZoom:10});}
 else{map.setView([-13.0,35.0],5);}
 $('map-note').textContent=valid.length?valid.length+' ponto(s) com coordenadas válidas. Amplie ou seleccione um ponto para consultar os indicadores.': 'O mapa está centrado em Moçambique. Ainda não há coordenadas válidas para as localidades registadas. Insira coordenadas verificadas na tabela institutional_locality_points do Supabase para mostrar os pontos.';
 setTimeout(()=>map.invalidateSize(true),250);
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function loadReports(){const c=await ready(),{data,error}=await c.from('institutional_reports').select('id,period_type,period_start,period_end,created_at').order('created_at',{ascending:false});if(error)throw error;const root=$('reports-list');root.replaceChildren();if(!data.length){root.textContent='Ainda não existem relatórios guardados.';return}data.forEach(r=>{const row=document.createElement('div');row.className='report-row';const info=document.createElement('div'),b=document.createElement('strong'),sm=document.createElement('small');b.textContent=(r.period_type==='annual'?'Relatório anual':'Relatório mensal')+' · '+r.period_start+' a '+r.period_end;sm.textContent='Guardado em '+new Date(r.created_at).toLocaleString('pt-PT');info.append(b,sm);const actions=document.createElement('div');actions.className='report-actions';const download=document.createElement('button');download.textContent='Descarregar JSON';download.onclick=()=>downloadReport(r.id);const csv=document.createElement('button');csv.className='secondary';csv.textContent='Descarregar CSV';csv.onclick=()=>downloadCsv(r.id);actions.append(download,csv);row.append(info,actions);root.append(row)})}
async function getReport(id){const c=await ready(),{data,error}=await c.from('institutional_reports').select('*').eq('id',id).single();if(error)throw error;return data}
function file(name,text,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
async function downloadReport(id){try{const r=await getReport(id);file('VidaFonte_'+r.period_type+'_'+r.period_start+'.json',JSON.stringify(r.report_data,null,2),'application/json')}catch(e){alert('Não foi possível descarregar: '+e.message)}}
async function downloadCsv(id){try{const r=await getReport(id),s=r.report_data.summary||{},rows=[['Indicador','Valor'],...Object.entries(s)];file('VidaFonte_'+r.period_type+'_'+r.period_start+'.csv','\ufeff'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\n'),'text/csv;charset=utf-8')}catch(e){alert('Não foi possível descarregar: '+e.message)}}
async function refresh(){ $('period-label').textContent='A actualizar…';const d=await load();renderStats(d);$('institution-name').textContent=d.institution||'Instituição autorizada';renderMap(d.localities||[]);$('period-label').textContent='Período '+$('date-from').value+' a '+$('date-to').value+' · Actualizado '+new Date().toLocaleString('pt-PT');await loadReports()}
async function enter(){const c=await ready(),s=await c.auth.getSession();if(!s.data.session){$('login-view').hidden=false;$('dashboard-view').hidden=true;return}const {data:ok,error}=await c.rpc('institutional_check_access');if(error||!ok){await c.auth.signOut();$('login-view').hidden=false;msg($('login-status'),'Esta conta não está autorizada para o painel institucional.');return}$('login-view').hidden=true;$('dashboard-view').hidden=false;try{await refresh()}catch(e){msg($('map-note'),'Erro ao carregar dados. Verifique se executou a migração SQL: '+e.message)}}
$('login-form').addEventListener('submit',async e=>{e.preventDefault();const c=await ready();$('login-status').textContent='A validar credenciais…';const {error}=await c.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error){msg($('login-status'),'Não foi possível entrar: '+error.message);return}await enter()});
$('apply-filter').onclick=()=>refresh().catch(e=>msg($('period-label'),e.message));$('refresh-btn').onclick=()=>refresh().catch(e=>msg($('period-label'),e.message));$('logout-btn').onclick=async()=>{const c=await ready();await c.auth.signOut();location.reload()};
$('report-type').onchange=()=>{const annual=$('report-type').value==='annual';$('report-month').disabled=annual;$('report-year').disabled=!annual};
$('save-report').onclick=async()=>{const type=$('report-type').value,year=Number($('report-year').value);let start,end;if(type==='annual'){if(year<2020||year>2100){alert('Indique um ano válido.');return}start=year+'-01-01';end=year+'-12-31'}else{if(!$('report-month').value){alert('Seleccione o mês.');return}const [y,m]=$('report-month').value.split('-').map(Number);start=y+'-'+String(m).padStart(2,'0')+'-01';end=new Date(y,m,0).toISOString().slice(0,10)}const b=$('save-report');b.disabled=true;b.textContent='A gerar…';try{const c=await ready(),{data,error}=await c.rpc('institutional_dashboard',{p_start:start,p_end:end});if(error)throw error;const payload={platform:'VidaFonte',generated_at:new Date().toISOString(),period_type:type,period_start:start,period_end:end,summary:data.summary,localities:data.localities,notes:['Indicadores agregados.','Alertas de redução de peso não constituem diagnóstico clínico.','Localidades sem coordenadas verificadas não são representadas no mapa.']};const saved=await c.rpc('institutional_save_report',{p_period_type:type,p_period_start:start,p_period_end:end,p_report_data:payload});if(saved.error)throw saved.error;await loadReports();alert('Relatório guardado. Já aparece na lista para descarregar.')}catch(e){alert('Falha ao guardar relatório: '+e.message)}finally{b.disabled=false;b.textContent='Gerar e guardar relatório'}};
enter().catch(e=>msg($('login-status'),'Falha de inicialização: '+e.message));
})();