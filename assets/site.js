// Recherche instantanée sur la page d'accueil (les produits sont déjà dans le HTML)
(() => {
  const q = document.getElementById("q");
  if (!q) return;
  const cartes = [...document.querySelectorAll("#produits .carte")];
  const vide = document.getElementById("vide");
  q.addEventListener("input", () => {
    const t = q.value.toLowerCase().trim();
    let n = 0;
    cartes.forEach(c => { const ok = !t || c.dataset.texte.includes(t); c.hidden = !ok; n += ok; });
    vide.hidden = n > 0;
  });
})();
