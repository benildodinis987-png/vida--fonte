(() => {
  const menu=document.getElementById("menu");
  const menuContainer=document.querySelector(".menu-container");
  const shareButton=document.getElementById("vf-home-share");
  if(!menu||!menuContainer||!shareButton)return;

  const closeMenu=()=>{menu.classList.remove("show");menu.style.display="none";};
  document.addEventListener("pointerdown",event=>{
    if(menu.style.display==="block"&&!menuContainer.contains(event.target))closeMenu();
  });
  document.addEventListener("keydown",event=>{if(event.key==="Escape"){closeMenu();const panel=document.getElementById("vf-home-share-panel");if(panel)panel.remove();}});

  const panel=document.createElement("section");
  panel.id="vf-home-share-panel";
  panel.innerHTML='<div class="vf-home-share-card" role="dialog" aria-modal="true" aria-labelledby="vf-home-share-title"><button type="button" class="vf-home-share-close" aria-label="Fechar">×</button><h2 id="vf-home-share-title">Partilhar VidaFonte</h2><p>Partilhe a plataforma com familiares, cuidadores e amigos.</p><input id="vf-home-share-url" readonly><div class="vf-home-share-actions"><button type="button" id="vf-home-copy">Copiar ligação</button><button type="button" id="vf-home-native">Partilhar</button></div><h3>QR Code para abrir e instalar</h3><div id="vf-home-qrcode"></div><small>Leia o código e escolha «Instalar app» ou «Adicionar ao ecrã inicial» no navegador.</small></div>';
  document.body.appendChild(panel);
  panel.hidden=true;
  const url=location.origin+"/paginal.html";
  panel.querySelector("#vf-home-share-url").value=url;

  const openPanel=()=>{
    closeMenu();
    panel.hidden=false;
    const target=panel.querySelector("#vf-home-qrcode");
    if(target.childElementCount)return;
    const render=()=>{if(window.QRCode&&!target.childElementCount)new QRCode(target,{text:url,width:190,height:190,correctLevel:QRCode.CorrectLevel.M});};
    if(window.QRCode)render();
    else{const script=document.createElement("script");script.src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";script.onload=render;script.onerror=()=>target.textContent="QR Code indisponível. Use a ligação para partilhar.";document.head.appendChild(script);}
  };
  shareButton.addEventListener("click",openPanel);
  panel.querySelector(".vf-home-share-close").addEventListener("click",()=>panel.hidden=true);
  panel.addEventListener("click",event=>{if(event.target===panel)panel.hidden=true;});
  panel.querySelector("#vf-home-copy").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(url);alert("Ligação copiada.");}
    catch(_){const input=panel.querySelector("#vf-home-share-url");input.select();document.execCommand("copy");alert("Ligação copiada.");}
  });
  panel.querySelector("#vf-home-native").addEventListener("click",async()=>{
    if(navigator.share){try{await navigator.share({title:"VidaFonte",text:"Conheça a VidaFonte, plataforma de saúde preventiva e acompanhamento infantil.",url});}catch(e){if(e.name!=="AbortError")alert("Não foi possível abrir a partilha.");}}
    else{try{await navigator.clipboard.writeText(url);alert("Ligação copiada.");}catch(_){alert(url);}}
  });
})();