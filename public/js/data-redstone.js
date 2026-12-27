window.BIBLIO = window.BIBLIO || {};
window.BIBLIO.redstone = {
 "components": [
  {
   "id": "poudre-redstone",
   "name": "Poudre de redstone",
   "use": "Le fil électrique : posée au sol, elle transmet le signal jusqu'à 15 blocs.",
   "img": "img/redstone/poudre-redstone.png"
  },
  {
   "id": "torche-redstone",
   "name": "Torche de redstone",
   "use": "Source de signal permanente ; s'éteint si le bloc qui la porte est alimenté (inverseur).",
   "img": "img/redstone/torche-redstone.png"
  },
  {
   "id": "repeteur",
   "name": "Répéteur",
   "use": "Prolonge le signal à pleine puissance et ajoute un délai réglable (1 à 4 ticks).",
   "img": "img/redstone/repeteur-v2.png"
  },
  {
   "id": "comparateur",
   "name": "Comparateur",
   "use": "Compare deux signaux ou lit le remplissage d'un coffre/entonnoir.",
   "img": "img/redstone/comparateur-v2.png"
  },
  {
   "id": "piston",
   "name": "Piston",
   "use": "Pousse les blocs devant lui quand il reçoit un signal.",
   "img": "img/redstone/piston.png"
  },
  {
   "id": "piston-collant",
   "name": "Piston collant",
   "use": "Pousse et tire les blocs : la base des portes secrètes.",
   "img": "img/redstone/piston-collant.png"
  },
  {
   "id": "observateur",
   "name": "Observateur",
   "use": "Détecte un changement du bloc devant lui et émet une impulsion.",
   "img": "img/redstone/observateur-v2.png"
  },
  {
   "id": "distributeur",
   "name": "Distributeur",
   "use": "Tire ou utilise l'objet dedans : flèches, seaux d'eau, poudre d'os…",
   "img": "img/redstone/distributeur-v2.png"
  },
  {
   "id": "dropper",
   "name": "Dropper (lâcheur)",
   "use": "Lâche les objets sans les utiliser, ou les pousse dans un autre conteneur.",
   "img": "img/redstone/dropper-v2.png"
  },
  {
   "id": "entonnoir",
   "name": "Entonnoir",
   "use": "Aspire les objets au-dessus et les range dans le coffre en dessous.",
   "img": "img/redstone/entonnoir-v2.png"
  },
  {
   "id": "rail-propulseur",
   "name": "Rail propulseur",
   "use": "Accélère les wagonnets quand il est alimenté, les freine sinon.",
   "img": "img/redstone/rail-propulseur.png"
  },
  {
   "id": "bloc-redstone",
   "name": "Bloc de redstone",
   "use": "Source de signal déplaçable au piston, pratique pour les machines volantes.",
   "img": "img/redstone/bloc-redstone.png"
  },
  {
   "id": "lampe-redstone",
   "name": "Lampe de redstone",
   "use": "S'allume quand elle reçoit un signal.",
   "img": "img/redstone/lampe-redstone-v2.png"
  },
  {
   "id": "bouton",
   "name": "Bouton",
   "use": "Impulsion courte quand on appuie dessus.",
   "img": "img/redstone/bouton-v2.png"
  },
  {
   "id": "levier",
   "name": "Levier",
   "use": "Interrupteur on/off permanent.",
   "img": "img/redstone/levier-v2.png"
  },
  {
   "id": "plaque-pression",
   "name": "Plaque de pression",
   "use": "Signal tant qu'on marche dessus (bois : aussi les objets ; pierre : créatures seulement).",
   "img": "img/redstone/plaque-pression-v2.png"
  },
  {
   "id": "cible",
   "name": "Cible",
   "use": "Émet un signal selon la précision du tir qui la touche.",
   "img": "img/redstone/cible-v2.png"
  },
  {
   "id": "capteur-sculk",
   "name": "Capteur sculk",
   "use": "Détecte les vibrations (pas, blocs posés…) et émet un signal sans fil.",
   "img": "img/redstone/capteur-sculk-v2.png"
  },
  {
   "id": "bloc-notes",
   "name": "Bloc-notes",
   "use": "Joue une note selon le bloc en dessous. Alimenté par un capteur sculk, ça fait des chansons.",
   "img": "img/redstone/bloc-notes-v2.png"
  },
  {
   "id": "tnt",
   "name": "TNT",
   "use": "Explose quand elle est alimentée. À manier loin de la base !",
   "img": "img/redstone/tnt.png"
  }
 ],
 "circuits": [
  {
   "id": "porte-automatique",
   "name": "Porte automatique",
   "level": "facile",
   "materials": "2 portes en fer ou en bois, 2 plaques de pression, poudre de redstone",
   "steps": [
    "Pose les deux portes côte à côte dans ton mur.",
    "Mets une plaque de pression de chaque côté, juste devant les portes.",
    "Relie les plaques aux portes avec de la poudre de redstone au sol (ou sous le sol pour cacher).",
    "Marche sur la plaque : la porte s'ouvre toute seule."
   ]
  },
  {
   "id": "lampe-interrupteur",
   "name": "Lampe avec interrupteur",
   "level": "facile",
   "materials": "Lampe de redstone, levier, poudre de redstone",
   "steps": [
    "Pose la lampe au plafond ou au mur.",
    "Place un levier à portée de main.",
    "Relie les deux avec de la poudre de redstone.",
    "Le levier allume et éteint la lumière."
   ]
  },
  {
   "id": "porte-secrete",
   "name": "Porte secrète dans un mur",
   "level": "moyen",
   "materials": "4 pistons collants, blocs du mur, levier ou bouton, répéteurs, poudre de redstone",
   "steps": [
    "Creuse un passage de 2 blocs de haut dans ton mur.",
    "Place 2 pistons collants de chaque côté, face au passage, avec les blocs du mur devant eux.",
    "Câble les pistons à un levier caché (derrière un tableau ou sous un tapis).",
    "Signal = les blocs rentrent dans le mur et ouvrent le passage."
   ]
  },
  {
   "id": "horloge-redstone",
   "name": "Horloge redstone (clignotant)",
   "level": "facile",
   "materials": "2 répéteurs, poudre de redstone, levier",
   "steps": [
    "Fais une boucle de poudre de redstone en carré.",
    "Mets un répéteur sur deux côtés opposés, dans le même sens de circulation.",
    "Donne une courte impulsion avec un levier puis retire-le.",
    "Le signal tourne en boucle : parfait pour clignoter ou alimenter un distributeur."
   ]
  },
  {
   "id": "ascenseur-eau",
   "name": "Ascenseur à bulles",
   "level": "facile",
   "materials": "Sable des âmes ou bloc de magma, varech, eau, verre",
   "steps": [
    "Creuse une colonne verticale et remplis-la d'eau (le varech transforme tout en sources).",
    "Au fond, sable des âmes = on monte ; bloc de magma = on descend.",
    "Entoure de verre pour voir le paysage.",
    "Entre dans la colonne et laisse les bulles te porter."
   ]
  },
  {
   "id": "tri-objets",
   "name": "Trieur d'objets automatique",
   "level": "avancé",
   "materials": "Entonnoirs, comparateurs, répéteurs, torches de redstone, coffres",
   "steps": [
    "Une ligne d'entonnoirs transporte les objets au-dessus de tes coffres.",
    "Pour chaque objet à trier, un entonnoir filtre avec 41 objets du type + 4 objets bouchons.",
    "Le comparateur lit l'entonnoir filtre et débloque l'entonnoir du dessous quand le bon objet passe.",
    "Teste avec quelques objets avant de tout brancher."
   ]
  },
  {
   "id": "four-automatique",
   "name": "Four automatique",
   "level": "facile",
   "materials": "Four, 3 entonnoirs, 3 coffres",
   "steps": [
    "Entonnoir au-dessus du four, relié à un coffre : c'est l'entrée des objets à cuire.",
    "Entonnoir sur le côté pour le combustible.",
    "Entonnoir sous le four vers un coffre de sortie.",
    "Remplis, pars miner, reviens chercher tes lingots."
   ]
  },
  {
   "id": "piege-tnt",
   "name": "Piège à TNT (défense)",
   "level": "moyen",
   "materials": "TNT, plaque de pression, poudre de redstone",
   "steps": [
    "Enterre la TNT sous l'entrée à protéger.",
    "Relie-la à une plaque de pression placée sur le chemin.",
    "Cache le câblage sous le sol.",
    "Attention : teste loin de ta base, et préviens tes copains !"
   ]
  },
  {
   "id": "ferme-poudre-os",
   "name": "Distributeur à poudre d'os",
   "level": "moyen",
   "materials": "Distributeur, observateur, poudre d'os, culture",
   "steps": [
    "Plante ta culture (blé, canne à sucre, bambou…).",
    "Mets un observateur face à la plante et un distributeur de poudre d'os à côté.",
    "Quand la plante pousse, l'observateur déclenche le distributeur.",
    "Combine avec un piston pour récolter automatiquement."
   ]
  },
  {
   "id": "detecteur-coffre",
   "name": "Coffre piégé / alarme",
   "level": "moyen",
   "materials": "Coffre piégé, lampe ou bloc-notes, poudre de redstone",
   "steps": [
    "Le coffre piégé émet un signal quand on l'ouvre.",
    "Relie-le à une lampe ou un bloc-notes dans ta base.",
    "Quelqu'un fouille tes affaires ? Tu le sauras."
   ]
  },
  {
   "id": "pont-piston",
   "name": "Pont rétractable",
   "level": "avancé",
   "materials": "Pistons collants, blocs, levier des deux côtés, répéteurs",
   "steps": [
    "Aligne des pistons collants sous le bord du fossé, blocs du pont devant eux.",
    "Câble avec des répéteurs en cascade pour un déploiement en vague.",
    "Mets un levier de chaque côté du fossé.",
    "Signal éteint = pont rentré, plus personne ne passe."
   ]
  }
 ],
 "farms": [
  {
   "id": "ferme-ble",
   "name": "Ferme à blé (villageois)",
   "type": "classique",
   "yield": "Blé et graines en continu, pain à volonté",
   "materials": "Villageois fermier, composter, entonnoir, coffre, champ clôturé",
   "steps": [
    "Enferme un villageois fermier dans un champ de blé avec un lit et un composter.",
    "Il récolte et replante tout seul.",
    "Mets un entonnoir sous son composter (ou un second villageois affamé au-dessus d'un entonnoir) pour récupérer le surplus."
   ],
   "img": "img/redstone/ferme-ble.png"
  },
  {
   "id": "ferme-canne",
   "name": "Ferme à canne à sucre / bambou",
   "type": "classique",
   "yield": "Papier et fusées pour élytres, en automatique",
   "materials": "Observateurs, pistons, entonnoirs, wagonnet entonnoir ou cours d'eau",
   "steps": [
    "Plante la canne au bord de l'eau, un observateur face à chaque tige.",
    "Quand elle pousse à 3 blocs, l'observateur déclenche le piston qui casse le haut.",
    "Ramasse avec un wagonnet entonnoir sous le sol ou un courant d'eau vers des entonnoirs."
   ],
   "img": "img/redstone/ferme-canne.png"
  },
  {
   "id": "ferme-fer",
   "name": "Ferme à fer",
   "type": "classique",
   "yield": "Lingots de fer en continu",
   "materials": "3 villageois, lits, zombie (optionnel), eau, lave ou feu de camp, entonnoirs",
   "steps": [
    "Installe 3 villageois avec des lits dans une pièce fermée.",
    "Un zombie visible (mais inaccessible) les effraie : ils font apparaître un golem de fer.",
    "Le golem tombe dans un courant d'eau vers un piège à lave, les lingots finissent dans des entonnoirs."
   ],
   "img": "img/redstone/ferme-fer.png"
  },
  {
   "id": "ferme-or",
   "name": "Ferme à or (Nether)",
   "type": "classique",
   "yield": "Pépites et lingots d'or, chair putréfiée",
   "materials": "Plateformes au-dessus du toit du Nether ou dans un biome de sable des âmes, entonnoirs",
   "steps": [
    "Construis de grandes plateformes sombres dans le Nether où les piglins zombifiés apparaissent.",
    "Attire-les vers un piège (chute ou entonnoirs) sans les frapper toi-même.",
    "Attention : si tu en frappes un, toute la horde devient hostile."
   ],
   "img": "img/redstone/ferme-or.png"
  },
  {
   "id": "ferme-creeper",
   "name": "Ferme à poudre à canon (creepers)",
   "type": "classique",
   "yield": "Poudre à canon pour fusées et TNT",
   "materials": "Plateformes sombres, trappes, chats, eau, entonnoirs",
   "steps": [
    "Plateformes sombres avec des trappes au plafond pour limiter la hauteur : seuls les creepers apparaissent.",
    "Des chats assis aux coins font fuir les creepers vers le trou central.",
    "Ils tombent dans un piège, la poudre à canon est collectée par entonnoirs."
   ],
   "img": "img/redstone/ferme-creeper-v2.png"
  },
  {
   "id": "ferme-lave",
   "name": "Ferme à lave (chaudrons)",
   "type": "classique",
   "yield": "Seaux de lave = combustible infini",
   "materials": "Chaudrons, stalactites (dripstone), lave",
   "steps": [
    "Pose des chaudrons au sol.",
    "Au-dessus, un bloc avec une stalactite pointée vers le bas, et de la lave au-dessus du bloc.",
    "Les gouttes remplissent lentement les chaudrons : récolte au seau."
   ],
   "img": "img/redstone/ferme-lave.png"
  },
  {
   "id": "ferme-gardien",
   "name": "Ferme à gardiens",
   "type": "classique",
   "yield": "Prismarine, cristaux, poisson et XP",
   "materials": "Monument océanique vidé ou piège à gardiens, entonnoirs",
   "steps": [
    "Vide le monument avec des éponges et du sable, ou construis un piège dans son périmètre.",
    "Les gardiens tombent dans un courant vers un piège.",
    "Butin et XP en grande quantité, mais gros chantier."
   ],
   "img": "img/redstone/ferme-gardien.png"
  },
  {
   "id": "ferme-mobs",
   "name": "Ferme à mobs classique (tour sombre)",
   "type": "xp",
   "yield": "XP, os, ficelle, poudre à canon, flèches",
   "materials": "Grande boîte sombre en hauteur, eau, entonnoirs, coffres",
   "steps": [
    "Construis une tour sombre de plateformes avec des canaux d'eau.",
    "Les monstres apparaissent, tombent dans les canaux et chutent dans un puits.",
    "Laisse-les à un demi-cœur de vie pour les finir d'un coup et prendre l'XP, ou tue-les par chute pour le butin seul."
   ],
   "img": "img/redstone/ferme-mobs.png"
  },
  {
   "id": "ferme-squelette",
   "name": "Ferme à squelettes (générateur)",
   "type": "xp",
   "yield": "XP, os et flèches en quantité",
   "materials": "Un générateur de squelettes, eau, entonnoirs",
   "steps": [
    "Trouve un générateur dans un donjon ou une mine.",
    "Éclaire-le pour le désactiver le temps des travaux, puis creuse une pièce autour.",
    "L'eau pousse les squelettes vers un ascenseur ou un couloir où tu les finis en sécurité."
   ],
   "img": "img/redstone/ferme-squelette.png"
  },
  {
   "id": "ferme-xp-enderman",
   "name": "Ferme à endermans (End)",
   "type": "xp",
   "yield": "Énorme XP et perles de l'End",
   "materials": "Île de l'End, endermite nommé dans un wagonnet, entonnoirs",
   "steps": [
    "Sur une île extérieure de l'End, construis une plateforme au-dessus du vide.",
    "Un endermite dans un wagonnet attire tous les endermans vers un puits.",
    "Ils tombent à un demi-cœur : un coup d'épée et les niveaux pleuvent."
   ],
   "img": "img/redstone/ferme-xp-enderman.png"
  },
  {
   "id": "ferme-villageois",
   "name": "Salle d'échanges (émeraudes et livres)",
   "type": "xp",
   "yield": "Émeraudes, livres enchantés, XP d'échanges",
   "materials": "Villageois, pupitres et autres blocs de métier, lits",
   "steps": [
    "Amène des villageois (bateau ou wagonnet) dans des cellules individuelles.",
    "Pose et casse le bloc de métier jusqu'à obtenir l'échange voulu (ex. Raccommodage).",
    "Échange une fois pour verrouiller ses offres, puis monte son niveau."
   ],
   "img": "img/redstone/ferme-villageois.png"
  },
  {
   "id": "ferme-bambou",
   "name": "Ferme à bambou + four auto",
   "type": "classique",
   "yield": "Combustible et échafaudages en automatique",
   "materials": "Bambou, observateurs, pistons, wagonnet entonnoir",
   "steps": [
    "Même principe que la canne à sucre : observateur + piston.",
    "Le bambou récolté alimente des fours via des entonnoirs.",
    "Idéal couplé à la ferme à fer ou à un four automatique géant."
   ],
   "img": "img/redstone/ferme-bambou.png"
  }
 ]
};
