/* ============================================================
   VERSION ANGLAISE — traductions des catégories et des produits
   La clé de chaque produit est son nom français (dans produits.js).
   Un produit sans traduction ici s'affiche en français sur le site anglais.
   3e élément optionnel : mots-clés de recherche anglais. Le site anglais utilise alors
   une recherche Amazon.ca au lieu du lien choisi (utile pour les livres en français).
   ============================================================ */
const SITE_EN = {
  slogan: "The best of Amazon for everyday Muslim life",
  description: "Prayer rugs, the Holy Book, bakhoor, modest fashion, Ramadan and Eid decor: our pick of the best products for the Muslim community in Canada, on Amazon.ca."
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
  "Tapis de prière rembourré": ["Extra-thick prayer rug", "Plush padding that is easy on the knees, comes with prayer beads."],
  "Tapis de prière turc en velours": ["Modefa mihrab prayer rug", "Traditional mihrab pattern in deep red, by the Turkish brand Modefa."],
  "Tapis de prière de voyage": ["Pocket travel prayer mat with compass", "Pocket size, with a compass, weights to keep it in place and a pouch."],
  "Tasbih électronique": ["Finger ring dhikr counters (10-pack)", "Digital counter worn on the finger, handy for dhikr. Enough for the whole family."],
  "Réveil / horloge adhan": ["Azan clock CF-19", "Automatic adhan five times a day, with 5 voices to choose from."],
  "Chapelet (misbaha) 99 perles": ["Sandalwood tasbih, 99 beads", "8 mm sandalwood beads with a delicate scent, a timeless classic."],
  "Coran arabe-français": ["Arabic-English Quran", "Translation and transliteration, perfect to start or review.", "quran arabic english translation transliteration"],
  "Coran tajwid en couleurs": ["Tajweed Quran (Arabic)", "Recitation rules marked by colour, ideal to improve."],
  "Stylo lecteur de Coran": ["Quran reading pen, 16 GB", "Touch the page and the pen recites. 25 reciters, rechargeable, in an aluminium case."],
  "Méthode d'arabe pour débutants": ["Arabic for beginners course", "Learn to read and write Arabic step by step.", "learn arabic for beginners book"],
  "Riyad as-Salihin": ["Riyad as-Salihin", "Imam An-Nawawi's famous collection of hadith.", "riyad as salihin english"],
  "Pupitre (rehal) en bois": ["Wooden book stand", "Large tabletop stand to read the Quran comfortably."],
  "Calendrier de l'Avent du Ramadan": ["Kids Ramadan countdown calendar", "30-day countdown to Eid al-Fitr, with 30 star stickers."],
  "Guirlande LED Ramadan Kareem": ["Ramadan Mubarak moon and star garland", "Paper moon and star garland to decorate your home."],
  "Lanterne marocaine (fanous)": ["Decorative candle lantern", "A warm glow for Ramadan evenings."],
  "Coffret cadeau Aïd": ["Ramadan Mubarak banners (set of 3)", "Rustic style with moon and star, perfect over a mantel or wall."],
  "Livres d'histoires des prophètes": ["Stories of the prophets books", "Illustrated stories to pass on from an early age.", "stories of the prophets for kids book"],
  "Juz Amma pour enfants": ["Juz Amma for kids", "The short surahs to learn first, in a large, clear format.", "juz amma for kids english"],
  "Tapis de prière enfant": ["Soft kids prayer mat", "Colourful pattern, soft and light, easy to take along."],
  "Jeu alphabet arabe": ["Arabic alphabet flash cards", "Letters, vowels, diacritics and numbers, ideal for beginners."],
  "Hijab jersey premium": ["Voile Chic instant jersey hijab", "Premium jersey made in Turkey, ready to slip on."],
  "Abaya élégante": ["Hooded one-piece prayer abaya", "Long, flowing one-piece cut, easy to slip on for prayer."],
  "Qamis homme": ["Men's black thobe", "Quality finish, a comfortable cut for Friday prayer and Eid."],
  "Sous-hijab (bonnet)": ["Hijab underscarf caps (set of 3)", "Stretchy and breathable, they keep the scarf and hair in place."],
  "Musc blanc (musk tahara)": ["White and pink musk tahara set", "Alcohol-free attar perfume oils, vegan, from Dubai."],
  "Parfum oud sans alcool": ["Black Oud car air freshener", "Hanging oud scent diffuser, alcohol-free and long-lasting."],
  "Siwak naturel": ["Blissany natural miswak (5-pack)", "The Sunnah tooth-cleaning stick."],
  "Huile de nigelle bio": ["Organic cold-pressed black seed oil", "Organic habba sawda, cold-pressed."],
  "Tableau calligraphie arabe": ["Ayat al-Kursi wood and acrylic wall art", "Multi-piece calligraphy wall decor, a great housewarming gift."],
  "Horloge murale islamique": ["Ayat al-Kursi glass wall clock", "Tempered glass with Arabic calligraphy, a statement piece for the living room."],
  "Coffret découverte de bakhour": ["Dukhni oud bakhoor variety box", "Several agarwood bakhoors to find your favourite, a perfect gift."],
  "Bakhour au bois d'oud": ["Dukhni Sheeba Yemeni oud bakhoor", "Warm, deep, woody notes: the great classic."],
  "Copeaux de bois d'oud (agarwood)": ["Oud agarwood incense sticks (40+)", "Thick Assam agarwood sticks that burn without charcoal."],
  "Bakhour émirati (dukhoon)": ["Dukhni Oud Al Khaleeji bakhoor", "A fragrant Gulf blend, a lovely gift."],
  "Brûleur électrique (mabkhara)": ["Handmade wooden incense burner", "With an ash catcher, for incense sticks and cones."],
  "Mabkhara traditionnelle": ["Wooden incense stick holder", "Glass ash catcher and brush included."],
  "Charbons pour bakhour": ["Natural coconut charcoal (30 tablets)", "Flat 15 mm tablets for traditional burners."]
};
