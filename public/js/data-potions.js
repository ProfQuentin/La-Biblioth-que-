window.BIBLIO = window.BIBLIO || {};
/* Recettes et durées vérifiées sur le Minecraft Wiki (Bedrock par défaut,
   différences Java indiquées dans les durées prolongées/renforcées). */
window.BIBLIO.potions = [
 {
  "id": "soin",
  "name": "Potion de soin",
  "effect": "Rend instantanément 2 cœurs (4 PV). Blesse les morts-vivants.",
  "duration": "Instantanée (renforcée : 4 cœurs)",
  "img": "img/potions/soin.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/pasteque-scintillante.png",
    "label": "Tranche de pastèque scintillante"
   },
   {
    "img": "img/potions/soin.png",
    "label": "Potion de soin"
   }
  ],
  "mods": [
   {
    "type": "strong",
    "label": "Puissance II",
    "dur": "4 cœurs"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ]
 },
 {
  "id": "force",
  "name": "Potion de force",
  "effect": "Augmente fortement les dégâts de mêlée.",
  "duration": "3:00 (8:00 prolongée, 1:30 renforcée)",
  "img": "img/potions/force.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/poudre-blaze.png",
    "label": "Poudre de blaze"
   },
   {
    "img": "img/potions/force.png",
    "label": "Potion de force"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "8:00"
   },
   {
    "type": "strong",
    "label": "Puissance II",
    "dur": "1:30"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ]
 },
 {
  "id": "resistance-feu",
  "name": "Potion de résistance au feu",
  "effect": "Immunise contre le feu, la lave et les boules de feu.",
  "duration": "3:00 (8:00 prolongée)",
  "img": "img/potions/resistance-feu.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/creme-magma.png",
    "label": "Crème de magma"
   },
   {
    "img": "img/potions/resistance-feu.png",
    "label": "Résistance au feu"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "8:00"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ]
 },
 {
  "id": "rapidite",
  "name": "Potion de rapidité",
  "effect": "Court et marche plus vite, saute un peu plus loin.",
  "duration": "3:00 (8:00 prolongée, 1:30 renforcée)",
  "img": "img/potions/rapidite.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/sucre.png",
    "label": "Sucre"
   },
   {
    "img": "img/potions/rapidite.png",
    "label": "Potion de rapidité"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "8:00"
   },
   {
    "type": "strong",
    "label": "Puissance II",
    "dur": "1:30"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ]
 },
 {
  "id": "regeneration",
  "name": "Potion de régénération",
  "effect": "Régénère la vie petit à petit.",
  "duration": "0:45",
  "img": "img/potions/regeneration.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/larme-ghast.png",
    "label": "Larme de ghast"
   },
   {
    "img": "img/potions/regeneration.png",
    "label": "Régénération"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": {
     "bedrock": "2:00",
     "java": "1:30"
    }
   },
   {
    "type": "strong",
    "label": "Puissance II",
    "dur": "0:22"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ],
  "brewNote": "Durée prolongée différente selon l'édition : 2:00 en Bedrock, 1:30 en Java."
 },
 {
  "id": "vision-nocturne",
  "name": "Potion de vision nocturne",
  "effect": "Voit parfaitement dans le noir et sous l'eau.",
  "duration": "3:00 (8:00 prolongée)",
  "img": "img/potions/vision-nocturne.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/carotte-doree.png",
    "label": "Carotte dorée"
   },
   {
    "img": "img/potions/vision-nocturne.png",
    "label": "Vision nocturne"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "8:00"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ]
 },
 {
  "id": "invisibilite",
  "name": "Potion d'invisibilité",
  "effect": "Rend invisible (l'armure portée reste visible).",
  "duration": "3:00 (8:00 prolongée)",
  "img": "img/potions/invisibilite.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/carotte-doree.png",
    "label": "Carotte dorée"
   },
   {
    "img": "img/potions/vision-nocturne.png",
    "label": "Vision nocturne"
   },
   {
    "img": "img/brassage/oeil-fermente.png",
    "label": "Œil d'araignée fermenté"
   },
   {
    "img": "img/potions/invisibilite.png",
    "label": "Invisibilité"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "8:00"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ]
 },
 {
  "id": "respiration-aquatique",
  "name": "Potion de respiration aquatique",
  "effect": "Respire sous l'eau sans limite et voit mieux.",
  "duration": "3:00 (8:00 prolongée)",
  "img": "img/potions/respiration-aquatique.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/poisson-globe.png",
    "label": "Poisson-globe"
   },
   {
    "img": "img/potions/respiration-aquatique.png",
    "label": "Respiration aquatique"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "8:00"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ]
 },
 {
  "id": "saut",
  "name": "Potion de saut",
  "effect": "Saute plus haut et tombe de moins haut sans dégâts.",
  "duration": "3:00 (8:00 prolongée, 1:30 renforcée)",
  "img": "img/potions/saut.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/patte-lapin.png",
    "label": "Patte de lapin"
   },
   {
    "img": "img/potions/saut.png",
    "label": "Potion de saut"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "8:00"
   },
   {
    "type": "strong",
    "label": "Puissance II",
    "dur": "1:30"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ]
 },
 {
  "id": "chute-lente",
  "name": "Potion de chute lente",
  "effect": "Tombe lentement, sans dégâts de chute.",
  "duration": "1:30 (4:00 prolongée)",
  "img": "img/potions/chute-lente.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/membrane-phantom.png",
    "label": "Membrane de phantom"
   },
   {
    "img": "img/potions/chute-lente.png",
    "label": "Chute lente"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "4:00"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ]
 },
 {
  "id": "tortue",
  "name": "Potion du maître tortue",
  "effect": "Très grosse résistance aux dégâts, mais déplacements très lents.",
  "duration": "0:20 (0:40 prolongée, 0:20 renforcée)",
  "img": "img/potions/tortue.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/carapace-tortue.png",
    "label": "Carapace de tortue"
   },
   {
    "img": "img/potions/tortue.png",
    "label": "Maître tortue"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "0:40"
   },
   {
    "type": "strong",
    "label": "Puissance II",
    "dur": "0:20, plus forte"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ]
 },
 {
  "id": "degats",
  "name": "Potion de dégâts jetable",
  "effect": "Inflige instantanément 3 cœurs de dégâts (soigne les morts-vivants).",
  "duration": "Instantanée (renforcée : 6 cœurs)",
  "img": "img/potions/degats.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/pasteque-scintillante.png",
    "label": "Tranche de pastèque scintillante"
   },
   {
    "img": "img/potions/soin.png",
    "label": "Potion de soin"
   },
   {
    "img": "img/brassage/oeil-fermente.png",
    "label": "Œil d'araignée fermenté"
   },
   {
    "img": "img/potions/degats.png",
    "label": "Dégâts jetable"
   }
  ],
  "mods": [
   {
    "type": "strong",
    "label": "Puissance II",
    "dur": "6 cœurs"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ],
  "brewNote": "Marche aussi à partir d'une potion de poison + œil d'araignée fermenté. La poudre à canon la rend jetable."
 },
 {
  "id": "poison",
  "name": "Potion de poison jetable",
  "effect": "Empoisonne : la vie baisse petit à petit, sans descendre sous un demi-cœur.",
  "duration": "0:45",
  "img": "img/potions/poison.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/oeil-araignee.png",
    "label": "Œil d'araignée"
   },
   {
    "img": "img/potions/poison.png",
    "label": "Poison"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": {
     "bedrock": "2:00",
     "java": "1:30"
    }
   },
   {
    "type": "strong",
    "label": "Puissance II",
    "dur": {
     "bedrock": "0:22",
     "java": "0:21"
    }
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ],
  "brewNote": "La poudre à canon la rend jetable (forme montrée). Durées différentes selon l'édition : prolongée 2:00 Bedrock / 1:30 Java, puissance II 0:22 Bedrock / 0:21 Java."
 },
 {
  "id": "lenteur",
  "name": "Potion de lenteur jetable",
  "effect": "Ralentit fortement les déplacements de la cible.",
  "duration": "1:30 (4:00 prolongée, 0:20 renforcée)",
  "img": "img/potions/lenteur.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/verrue-nether.png",
    "label": "Verrue du Nether"
   },
   {
    "img": "img/brassage/potion-etrange.png",
    "label": "Potion étrange"
   },
   {
    "img": "img/brassage/sucre.png",
    "label": "Sucre"
   },
   {
    "img": "img/potions/rapidite.png",
    "label": "Potion de rapidité"
   },
   {
    "img": "img/brassage/oeil-fermente.png",
    "label": "Œil d'araignée fermenté"
   },
   {
    "img": "img/potions/lenteur.png",
    "label": "Lenteur jetable"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "4:00"
   },
   {
    "type": "strong",
    "label": "Puissance II",
    "dur": "Lenteur IV, 0:20"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ],
  "brewNote": "Marche aussi à partir d'une potion de saut + œil d'araignée fermenté. La poudre à canon la rend jetable."
 },
 {
  "id": "faiblesse",
  "name": "Potion de faiblesse jetable",
  "effect": "Réduit les dégâts de mêlée. Sert aussi à soigner un zombie villageois avec une pomme dorée.",
  "duration": "1:30 (4:00 prolongée)",
  "img": "img/potions/faiblesse.png",
  "brew": [
   {
    "img": "img/brassage/fiole-eau.png",
    "label": "Fiole d'eau"
   },
   {
    "img": "img/brassage/oeil-fermente.png",
    "label": "Œil d'araignée fermenté"
   },
   {
    "img": "img/potions/faiblesse.png",
    "label": "Faiblesse jetable"
   }
  ],
  "mods": [
   {
    "type": "long",
    "label": "Prolongée",
    "dur": "4:00"
   },
   {
    "type": "splash",
    "label": "Jetable"
   },
   {
    "type": "lingering",
    "label": "Persistante"
   }
  ],
  "brewNote": "La seule potion à effet sans verrue du Nether : fiole d'eau directe. La poudre à canon la rend jetable."
 }
];
