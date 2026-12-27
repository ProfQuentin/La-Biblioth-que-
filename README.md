# La Bibliothèque — guide Minecraft en français

Site de fan de Quentin : enchantements, potions, bestiaire, armures et armes
(crafts sur table de craft), survie en 52 étapes, minerais par couche,
redstone, fermes, mises à jour du jeu et espace collaboratif entre potes.
Bedrock par défaut, Java en un tap.

Site de fan non affilié à Mojang ni à Microsoft. Minecraft et ses images
appartiennent à Mojang/Microsoft ; les images du jeu proviennent du
Minecraft Wiki (voir la page Sources du site).

## Mise en ligne

Tout est expliqué, une action à la fois, dans
[GUIDE-MISE-EN-LIGNE.md](GUIDE-MISE-EN-LIGNE.md) :
dépôt GitHub → Cloudflare Pages → base D1 → application Discord.

## Architecture

Même architecture éprouvée que le site Satisfactory de Quentin :

- `public/` : le site statique (HTML/CSS/JS, données dans `public/js/data-*.js`,
  vraies images du jeu dans `public/img/`).
- `functions/api/` : backend Cloudflare Pages Functions
  (comptes pseudo + PIN et connexion Discord côte à côte, sessions,
  progression, mondes collaboratifs, avis).
- `migrations/0001_init.sql` : schéma D1 complet, idempotent.
- `tests/` : tests automatisés Node (`node --test tests/api.test.mjs tests/contenu.test.mjs`).
- `wrangler.toml` : configuration Pages + binding D1 `DB`
  (remplacer `database_id` par celui de ta base, voir le guide).

Les secrets Discord (`DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`) vivent
uniquement dans les variables d'environnement Cloudflare Pages.
Ils ne doivent jamais être écrits dans ce dépôt.
