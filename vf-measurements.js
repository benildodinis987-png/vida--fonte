/* Substitui apenas a persistência local das medições; mantém os gráficos e a UI de testann.js. */
(async function () {
  try {
    await window.vfReady;
    const user = await vf.requireUser();
    const child = await vf.currentChild();
    if (!child) { alert('Registe ou selecione uma criança antes de adicionar medições.'); location.href='adicionar-crianca.html'; return; }
    window.vfActiveChild = child;
    dadosBebe = { nome: child.full_name, dataNascimento: child.date_of_birth };
    medicoes = await vf.listMeasurements(child.id);
    if (typeof renderizarCaminhadaEvolutiva === 'function') renderizarCaminhadaEvolutiva();
    if (typeof atualizarHistorico === 'function') atualizarHistorico();
    if (medicoes.length && typeof realizarAvaliacaoSaude === 'function') realizarAvaliacaoSaude(medicoes[medicoes.length - 1]);
  } catch (e) { console.error('VidaFonte: não foi possível carregar medições', e); }
})();

window.registrarMedicao = async function () {
  const data = document.getElementById('data')?.value;
  const peso = Number(document.getElementById('peso')?.value);
  const altura = Number(document.getElementById('altura')?.value);
  const braco = Number(document.getElementById('braco')?.value || 0);
  const cranio = Number(document.getElementById('cranio')?.value || 0);
  if (!window.vfActiveChild) { alert('Aguarde o carregamento do perfil infantil.'); return; }
  if (!data || !(peso > 0) || !(altura > 0)) { alert('Preencha a data, o peso e a altura.'); return; }
  try {
    const cam = window.vfCameraMeasurement || null;
    let cameraPhotoPath=null;
    if(cam && window.vfCameraPhotoPromise) { const photo=await window.vfCameraPhotoPromise; if(photo) cameraPhotoPath=await vf.uploadMeasurementPhoto(window.vfActiveChild.id,photo); }
    const m = { data, peso, altura, braco, cranio, method: cam ? cam.method : 'manual', cameraEstimate: cam ? cam.estimate : null, referenceCm: cam ? cam.referenceCm : null, cameraPhotoPath, notes: cam ? 'Estimativa por câmara com referência de '+cam.referenceCm+' cm; confirmar com fita métrica.' : null };
    await vf.addMeasurement(window.vfActiveChild.id, m);
    medicoes = await vf.listMeasurements(window.vfActiveChild.id);
    if (typeof renderizarCaminhadaEvolutiva === 'function') renderizarCaminhadaEvolutiva();
    if (typeof atualizarHistorico === 'function') atualizarHistorico();
    if (typeof realizarAvaliacaoSaude === 'function') realizarAvaliacaoSaude(medicoes[medicoes.length - 1]);
    if (typeof limparCampos === 'function') limparCampos();
    window.vfCameraMeasurement=null; window.vfCameraPhotoBlob=null; alert('Medição guardada com sucesso.');
  } catch (e) { console.error(e); alert('Não foi possível guardar a medição: ' + e.message); }
};
