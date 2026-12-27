# La Bibliothèque — guide de mise en ligne

Quentin, on fait ça **une seule action à la fois**, comme pour Satisfactory.
À chaque étape : tu fais l'action, tu envoies une capture à John, il vérifie,
et seulement après on passe à la suivante. Ne saute aucune étape.

Ce qu'on va créer, dans l'ordre :

1. Un nouveau dépôt GitHub `la-bibliotheque` (ton code).
2. Un projet Cloudflare Pages `la-bibliotheque` (ton site, adresse proposée :
   **https://la-bibliotheque.pages.dev**).
3. Une base de données D1 `la-bibliotheque` (comptes, progression, mondes, avis).
4. Une application Discord « La Bibliothèque » (connexion Discord).

> **Le seul point qui dépend de toi** : l'adresse du site. Si
> `la-bibliotheque.pages.dev` est déjà prise par quelqu'un d'autre, Cloudflare
> ajoutera un suffixe (par exemple `la-bibliotheque-abc.pages.dev`).
> Dans ce cas, dis-le à John tout de suite : l'adresse de retour Discord
> (étape 4) devra utiliser TON adresse réelle, sinon la connexion Discord
> ne marchera pas. Tout le reste ne change pas.

---

## Étape 1 — Le dépôt GitHub

**Action 1.** Va sur github.com, connecte-toi avec ton compte ProfQuentin,
clique sur le **+** en haut à droite, puis **New repository**. Capture.

**Action 2.** Dans « Repository name », écris exactement : `la-bibliotheque`
Laisse **Public**, ne coche **aucune** case (pas de README, pas de .gitignore),
clique **Create repository**. Capture.

**Action 3.** Ouvre **GitHub Desktop** sur ton Mac. Menu **File → Clone
repository**, onglet GitHub.com, choisis `ProfQuentin/la-bibliotheque`,
clique **Clone**. Capture.

**Action 4.** Décompresse le zip `la-bibliotheque-cloudflare.zip` que John t'a
donné. Ouvre le dossier décompressé, sélectionne **tout ce qu'il contient**
(pas le dossier lui-même : `public`, `functions`, `migrations`, `tests`,
`wrangler.toml`, `README.md`, ce guide…), copie, et colle dans le dossier du
dépôt cloné à l'action 3. Capture du Finder montrant le contenu collé.

**Action 5.** Retourne dans GitHub Desktop. En bas à gauche, dans « Summary »,
écris exactement : `La Bibliothèque — première version`
Clique **Commit to main**. Capture.

**Action 6.** Clique **Push origin** en haut. Capture quand c'est terminé.

## Étape 2 — Le projet Cloudflare Pages

**Action 7.** Va sur dash.cloudflare.com, connecte-toi, menu de gauche
**Workers & Pages**, bouton **Create**, onglet **Pages**,
**Connect to Git**. Capture.

**Action 8.** Choisis ton compte GitHub, puis le dépôt `la-bibliotheque`,
clique **Begin setup**. Capture.

**Action 9.** Remplis exactement :
- Project name : `la-bibliotheque`
- Production branch : `main`
- Framework preset : `None`
- Build command : *(laisser vide)*
- Build output directory : `public`

Clique **Save and Deploy**. Capture.

**Action 10.** Attends la fin du déploiement, clique sur l'adresse du site
(normalement `https://la-bibliotheque.pages.dev`) et vérifie que la page
s'affiche (le portail du Nether, puis le sommaire). **Si l'adresse n'est pas
exactement `la-bibliotheque.pages.dev`, envoie-la à John avant de continuer.**
Capture du site ouvert.

> À ce stade, le site s'affiche et tout le contenu marche, mais les comptes
> ne marchent pas encore : il manque la base de données (étape 3). C'est normal.

## Étape 3 — La base de données D1

**Action 11.** Dans Cloudflare, menu de gauche **Workers & Pages → D1**
(ou **Storage & databases → D1**), bouton **Create database**. Capture.

**Action 12.** Nom de la base, exactement : `la-bibliotheque`
Clique **Create**. Capture.

**Action 13.** Sur la page de la base, copie son **identifiant** (le long code
affiché en haut, du genre `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`) et
envoie-le à John. Ce n'est pas un secret. Capture.

**Action 14.** John te renverra le fichier `wrangler.toml` avec ton identifiant
dedans. Remplace l'ancien fichier dans le dossier du dépôt par celui-là,
puis dans GitHub Desktop : Summary `Branchement base D1`, **Commit to main**,
**Push origin**. Capture.

**Action 15.** Dans Cloudflare, retourne sur ta base `la-bibliotheque`,
onglet **Console**. C'est là qu'on va coller les phrases SQL, **une par une**,
dans l'ordre ci-dessous. Pour chaque phrase : colle-la, clique **Execute**,
vérifie qu'il n'y a pas d'erreur rouge, puis passe à la suivante.
Envoie une capture à John après la phrase 1, puis à la toute fin.

**Phrase 1 sur 17 :**

```sql
CREATE TABLE IF NOT EXISTS users ( id TEXT PRIMARY KEY, username TEXT NOT NULL, username_lower TEXT NOT NULL UNIQUE, pin_hash TEXT NOT NULL, pin_salt TEXT NOT NULL, pin_iterations INTEGER NOT NULL, pin_set INTEGER NOT NULL DEFAULT 1, discord_id TEXT, discord_username TEXT, discord_handle TEXT, discord_avatar TEXT, failed_attempts INTEGER NOT NULL DEFAULT 0, locked_until INTEGER, created_at INTEGER NOT NULL );
```

**Phrase 2 sur 17 :**

```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_discord_id ON users(discord_id);
```

**Phrase 3 sur 17 :**

```sql
CREATE TABLE IF NOT EXISTS sessions ( token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL );
```

**Phrase 4 sur 17 :**

```sql
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
```

**Phrase 5 sur 17 :**

```sql
CREATE TABLE IF NOT EXISTS user_state ( user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL, updated_at INTEGER NOT NULL );
```

**Phrase 6 sur 17 :**

```sql
CREATE TABLE IF NOT EXISTS reviews ( id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, rating INTEGER NOT NULL, comment TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL );
```

**Phrase 7 sur 17 :**

```sql
CREATE INDEX IF NOT EXISTS idx_reviews_visible ON reviews(hidden, updated_at DESC);
```

**Phrase 8 sur 17 :**

```sql
CREATE TABLE IF NOT EXISTS review_reports ( review_id TEXT NOT NULL REFERENCES reviews(id) ON DELETE CASCADE, reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, PRIMARY KEY (review_id, reporter_id) );
```

**Phrase 9 sur 17 :**

```sql
CREATE INDEX IF NOT EXISTS idx_review_reports_review ON review_reports(review_id);
```

**Phrase 10 sur 17 :**

```sql
CREATE TABLE IF NOT EXISTS collab_worlds ( id TEXT PRIMARY KEY, name TEXT NOT NULL, platform TEXT NOT NULL, max_members INTEGER NOT NULL, invite_code TEXT NOT NULL UNIQUE, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, progress_data TEXT NOT NULL DEFAULT '{"checked":[]}', progress_revision INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL );
```

**Phrase 11 sur 17 :**

```sql
CREATE INDEX IF NOT EXISTS idx_collab_worlds_owner ON collab_worlds(owner_id, updated_at DESC);
```

**Phrase 12 sur 17 :**

```sql
CREATE TABLE IF NOT EXISTS collab_members ( world_id TEXT NOT NULL REFERENCES collab_worlds(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, role TEXT NOT NULL DEFAULT 'member', joined_at INTEGER NOT NULL, PRIMARY KEY (world_id, user_id) );
```

**Phrase 13 sur 17 :**

```sql
CREATE INDEX IF NOT EXISTS idx_collab_members_user ON collab_members(user_id);
```

**Phrase 14 sur 17 :**

```sql
CREATE TABLE IF NOT EXISTS collab_notes ( id TEXT PRIMARY KEY, world_id TEXT NOT NULL REFERENCES collab_worlds(id) ON DELETE CASCADE, name TEXT NOT NULL, text TEXT NOT NULL DEFAULT '', author_id TEXT REFERENCES users(id) ON DELETE SET NULL, author_name TEXT NOT NULL DEFAULT '', updated_by TEXT REFERENCES users(id) ON DELETE SET NULL, updated_by_name TEXT NOT NULL DEFAULT '', revision INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL );
```

**Phrase 15 sur 17 :**

```sql
CREATE INDEX IF NOT EXISTS idx_collab_notes_world ON collab_notes(world_id, updated_at DESC);
```

**Phrase 16 sur 17 :**

```sql
CREATE TABLE IF NOT EXISTS collab_messages ( id TEXT PRIMARY KEY, world_id TEXT NOT NULL REFERENCES collab_worlds(id) ON DELETE CASCADE, author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, author_name TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, created_at INTEGER NOT NULL );
```

**Phrase 17 sur 17 :**

```sql
CREATE INDEX IF NOT EXISTS idx_collab_messages_world ON collab_messages(world_id, created_at DESC);
```


**Action 16.** Quand les 17 phrases sont passées, retourne sur ton site,
crée un compte pseudo + PIN de test, coche une étape de survie, recharge la
page : ta progression doit être toujours là. Capture.

## Étape 4 — L'application Discord

**Action 17.** Va sur discord.com/developers/applications, connecte-toi,
bouton **New Application**, nom exactement : `La Bibliothèque`, **Create**.
Capture.

**Action 18.** Menu de gauche **OAuth2**. Dans « Redirects », clique
**Add Redirect** et colle exactement (avec TON adresse réelle si elle diffère) :

```
https://la-bibliotheque.pages.dev/api/auth/discord/callback
```

Clique **Save Changes**. Capture.

**Action 19.** Menu de gauche **General Information**. Remplis :
- Terms of Service URL : `https://la-bibliotheque.pages.dev/conditions.html`
- Privacy Policy URL : `https://la-bibliotheque.pages.dev/confidentialite.html`

Clique **Save Changes**. Capture.

**Action 20.** Toujours dans **OAuth2**, copie le **Client ID** et envoie-le à
John (ce n'est pas un secret). Puis clique **Reset Secret** / **Copy** pour le
**Client Secret** : **ne l'envoie à personne, pas même à John, jamais dans le
chat.** Tu le colleras toi-même à l'action suivante. Capture (sans le secret visible).

**Action 21.** Dans Cloudflare : **Workers & Pages → la-bibliotheque →
Settings → Variables and Secrets** (environnement **Production**).
Ajoute deux variables, une par une :
- Nom `DISCORD_CLIENT_ID`, valeur : le Client ID copié.
- Nom `DISCORD_CLIENT_SECRET`, valeur : le Client Secret copié, type **Secret**.

Clique **Save**. Capture (valeurs masquées, c'est normal).

**Action 22.** Toujours dans Settings, redéploie le site pour que les variables
prennent effet : onglet **Deployments**, menu **…** du dernier déploiement,
**Retry deployment**. Capture quand c'est vert.

## Étape 5 — Vérifications finales

**Action 23.** Sur ton site, va dans **Mon compte**, clique le bouton Discord,
autorise : tu dois revenir connecté avec ton pseudo Discord, sans repasser par
l'animation du portail. Capture.

**Action 24.** Crée un monde dans l'**Espace collaboratif** (PS5 ou PC),
note le code d'invitation, poste un message dans la discussion. Capture.

**Action 25.** Laisse un avis 5 étoiles sur la page Avis. Capture.

C'est en ligne, cowboy. Pour les prochaines mises à jour, ce sera comme
Satisfactory : John prépare un patch, tu copies, tu commit, tu push,
Cloudflare redéploie tout seul.
