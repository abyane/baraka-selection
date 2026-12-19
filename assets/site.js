// Accueil : coups de cœur affichés d'abord, recherche instantanée sur tous les produits
(() => {
  const q = document.getElementById("q");
  if (!q) return;
  const cartes = [...document.querySelectorAll("#produits .carte")];
  const vide = document.getElementById("vide");
  const tout = document.getElementById("tout");
  let ouvert = false;
  const maj = () => {
    const t = q.value.toLowerCase().trim();
    let n = 0;
    cartes.forEach(c => {
      const ok = t ? c.dataset.texte.includes(t) : (ouvert || !c.hasAttribute("data-plus"));
      c.hidden = !ok; n += ok;
    });
    vide.hidden = n > 0;
    if (tout) tout.parentNode.hidden = ouvert || !!t;
  };
  q.addEventListener("input", maj);
  if (tout) tout.addEventListener("click", () => { ouvert = true; maj(); });
})();
