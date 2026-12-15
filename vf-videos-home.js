(() => {
  const root = document.getElementById("vf-home-videos");
  if (!root) return;
  const shuffle = list => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const safe = value => String(value || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  fetch("/videos.json", { cache: "no-store" })
    .then(r => { if (!r.ok) throw new Error("Catálogo indisponível"); return r.json(); })
    .then(videos => {
      const allowed = videos.filter(v => v && v.id && v.title && v.category && v.description && (v.type === "local" || (v.type === "youtube" && /^[a-zA-Z0-9_-]{11}$/.test(v.youtubeId))));
      const selected = shuffle(allowed).slice(0, 3);
      root.replaceChildren();
      if (!selected.length) { root.textContent = "Ainda não há conteúdos aprovados."; return; }
      selected.forEach(v => {
        const card = document.createElement("article");
        card.className = "card-yt";
        card.tabIndex = 0;
        const url = "viiii.html?id=" + encodeURIComponent(v.id);
        const thumbnail = v.type === "youtube"
          ? "https://i.ytimg.com/vi/" + v.youtubeId + "/hqdefault.jpg"
          : "";
        card.innerHTML = `
          <a class="vf-video-card-link" href="${url}" aria-label="Reproduzir ${safe(v.title)}">
            <div class="thumbnail-container">
              ${thumbnail ? `<img loading="lazy" src="${thumbnail}" alt="">` : '<div class="vf-local-thumb">VIDAFONTE</div>'}
              <div class="play-overlay"></div>
            </div>
            <div class="info-container">
              <div class="avatar-canal">VF</div>
              <div class="detalhes-video">
                <h3>${safe(v.title)}</h3>
                <p>${safe(v.category)} · ${safe(v.channel)}</p>
                <p class="meta-dados">${safe(v.format || "Conteúdo educativo")}</p>
              </div>
            </div>
          </a>`;
        root.appendChild(card);
      });
    })
    .catch(err => {
      console.error("VidaFonte conteúdos:", err);
      root.textContent = "Não foi possível carregar os conteúdos. Verifique a ligação.";
    });
})();