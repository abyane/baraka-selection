/* ============================================================
   VERSION ANGLAISE — traductions des catégories et des produits
   La clé de chaque produit est son nom français (dans produits.js).
   Un produit sans traduction ici s'affiche en français sur le site anglais.
   3e élément optionnel : mots-clés de recherche anglais. Le site anglais utilise alors
   une recherche Amazon.ca au lieu du lien choisi (utile pour les livres en français).
   ============================================================ */
const SITE_EN = {
  slogan: "The best of Amazon for everyday Muslim life",
  description: "Prayer rugs, Quran, bakhoor, Ramadan decor, Eid gifts and modest fashion: our pick of the best products for the Muslim community in Canada, on Amazon.ca."
};

const CATEGORIES_EN = {
  priere: { slug: "prayer-rugs-and-accessories", nom: "Prayer", titre: "Prayer rugs, tasbih and prayer accessories",
    texte: "Rugs, prayer beads, qibla compasses and adhan clocks.",
    intro: "A good prayer rug, prayer beads that feel right in the hand, a clock that calls the adhan: these objects accompany the five daily prayers. Here is our selection, available on Amazon.ca with delivery across Canada." },
  coran: { slug: "quran-and-islamic-books", nom: "Quran & books", titre: "Quran with translation and Islamic books",
    texte: "Bilingual Qurans, hadith collections, books to learn Arabic.",
    intro: "Qurans with translation and transliteration, Quran reading pens, Arabic courses and classics like Riyad as-Salihin: everything to read, understand and learn, for beginners and confirmed readers alike." },
  ramadan: { slug: "ramadan-and-eid-decorations", nom: "Ramadan & Eid", titre: "Ramadan and Eid decorations",
    texte: "Decorations, calendars and Eid gift ideas.",
    intro: "Moon and star string lights, lanterns, Ramadan calendars for kids, Eid Mubarak decorations: everything to make your home festive during the blessed month and on Eid day." },
  enfants: { slug: "islamic-gifts-for-kids", nom: "Kids", titre: "Islamic books and toys for kids",
    texte: "Books, Juz Amma, games and prayer rugs for kids.",
    intro: "Stories of the prophets, Juz Amma, games to learn the Arabic alphabet: gifts that pass on the values of Islam while having fun." },
  mode: { slug: "modest-fashion-hijab-abaya-thobe", nom: "Modest fashion", titre: "Modest fashion: hijab, abaya and thobe",
    texte: "Hijabs, abayas, thobes and underscarves.",
    intro: "Non-slip jersey hijabs, flowing abayas, thobes for Friday prayer and Eid: a comfortable and elegant selection for women and men." },
  parfums: { slug: "musk-oud-perfume-and-care", nom: "Perfume & care", titre: "Musk, alcohol-free oud perfume and Sunnah care",
    texte: "Musk, oud, miswak and black seed oil.",
    intro: "Musk tahara, alcohol-free oud perfume oils, miswak and black seed oil: the scents and care products cherished in the prophetic tradition." },
  maison: { slug: "islamic-home-decor", nom: "Home & decor", titre: "Islamic home decor",
    texte: "Arabic calligraphy art, clocks and decor.",
    intro: "Arabic calligraphy wall art and clocks with geometric patterns: decor that brings serenity and baraka to your home." },
  bakhour: { slug: "bakhoor-oud-and-incense-burners", nom: "Bakhoor", titre: "Bakhoor, oud wood and incense burners (mabkhara)",
    texte: "Bakhoor, oud wood, burners and charcoal to scent your home.",
    intro: "Oud bakhoor, agarwood chips, Emirati blends, electric or traditional burners: everything to scent your home the Gulf way." }
};

const BADGES_EN = { "Populaire": "Popular", "Idée cadeau": "Gift idea", "Essentiel": "Essential", "Saison": "Seasonal", "Bio": "Organic", "Déco": "Decor", "Pratique": "Practical" };

const PRODUITS_EN = {
  "Tapis de prière rembourré": ["Padded prayer rug", "Thick and soft, easy on the knees. The best-seller for home."],
  "Tapis de prière turc en velours": ["Turkish velvet prayer rug", "Soft velvet and traditional patterns, the classic gift."],
  "Tapis de prière de voyage": ["Travel prayer mat", "Foldable with a built-in qibla compass, fits in any bag."],
  "Tasbih électronique": ["Digital tasbih ring", "Dhikr counter ring, discreet and rechargeable."],
  "Réveil / horloge adhan": ["Adhan clock", "Automatic prayer times and call to prayer."],
  "Chapelet (misbaha) 99 perles": ["Misbaha, 99 prayer beads", "Natural stone or wood, a timeless classic."],
  "Coran arabe-français": ["Arabic-English Quran", "Translation and transliteration, perfect to start or review.", "quran arabic english translation transliteration"],
  "Coran tajwid en couleurs": ["Colour-coded tajweed Quran", "Recitation rules marked by colour, ideal to improve."],
  "Stylo lecteur de Coran": ["Quran reading pen", "Touch the page and the pen recites. Kids love it."],
  "Méthode d'arabe pour débutants": ["Arabic for beginners course", "Learn to read and write Arabic step by step.", "learn arabic for beginners book"],
  "Riyad as-Salihin": ["Riyad as-Salihin", "Imam An-Nawawi's famous collection of hadith.", "riyad as salihin english"],
  "Pupitre (rehal) en bois": ["Wooden Quran stand (rehal)", "Carved stand to read the Quran comfortably."],
  "Calendrier de l'Avent du Ramadan": ["Ramadan countdown calendar", "30 pockets to build a joyful tradition with the kids."],
  "Guirlande LED Ramadan Kareem": ["Ramadan Kareem LED string lights", "Moon and stars to light up your home."],
  "Lanterne marocaine (fanous)": ["Moroccan lantern (fanous)", "Traditional decor with a warm glow."],
  "Coffret cadeau Aïd": ["Eid gift set", "Eid Mubarak bags, cards and balloons."],
  "Livres d'histoires des prophètes": ["Stories of the prophets books", "Illustrated stories to pass on from an early age.", "stories of the prophets for kids book"],
  "Juz Amma pour enfants": ["Juz Amma for kids", "The short surahs to learn first, in a large, clear format.", "juz amma for kids english"],
  "Tapis de prière enfant": ["Kids prayer mat", "Small and colourful, to pray alongside the parents."],
  "Jeu alphabet arabe": ["Arabic alphabet game", "Puzzle or cards to learn the letters through play."],
  "Hijab jersey premium": ["Premium jersey hijab", "Soft, non-slip, stays in place all day."],
  "Abaya élégante": ["Elegant abaya", "Flowing cut for everyday wear or celebrations."],
  "Qamis homme": ["Men's thobe", "Comfortable for Friday prayer and Eid."],
  "Sous-hijab (bonnet)": ["Hijab underscarf", "Keeps the scarf and hair in place."],
  "Musc blanc (musk tahara)": ["White musk (musk tahara)", "Soft, clean scent, alcohol-free."],
  "Parfum oud sans alcool": ["Alcohol-free oud perfume oil", "Long-lasting oriental perfume oil."],
  "Siwak naturel": ["Natural miswak", "The Sunnah tooth-cleaning stick."],
  "Huile de nigelle bio": ["Organic black seed oil", "Cold-pressed habba sawda."],
  "Tableau calligraphie arabe": ["Arabic calligraphy wall art", "Ayat al-Kursi or Bismillah, modern wall decor."],
  "Horloge murale islamique": ["Islamic wall clock", "Clean design with geometric patterns."],
  "Coffret découverte de bakhour": ["Bakhoor discovery set", "Several scents to find your favourite, a perfect gift."],
  "Bakhour au bois d'oud": ["Oud wood bakhoor", "The great classic: warm, deep, woody notes."],
  "Copeaux de bois d'oud (agarwood)": ["Oud wood chips (agarwood)", "Natural agarwood to burn, a noble and authentic scent."],
  "Bakhour émirati (dukhoon)": ["Emirati bakhoor (dukhoon)", "A Gulf blend, often in a beautiful box."],
  "Brûleur électrique (mabkhara)": ["Electric bakhoor burner", "No charcoal, no black smoke, ideal for apartments."],
  "Mabkhara traditionnelle": ["Traditional mabkhara", "Decorative burner in gold-tone metal or ceramic."],
  "Charbons pour bakhour": ["Bakhoor charcoal tablets", "Quick-lighting tablets for traditional burners."]
};
