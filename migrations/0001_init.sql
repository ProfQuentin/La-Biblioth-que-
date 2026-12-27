-- ============================================================
-- La Bibliothèque — Migration 0001 : schéma complet
-- (Cloudflare D1 / SQLite)
--
-- Idempotente : peut être relancée sans erreur
-- (CREATE TABLE / INDEX IF NOT EXISTS partout, aucun ALTER).
-- Tous les horodatages sont en millisecondes depuis l'époque Unix.
--
-- Modèle :
--   users          : comptes pseudo + PIN, liaison Discord optionnelle
--                    (pin_set = 0 pour un compte créé via Discord sans PIN).
--   sessions       : SHA-256 du token de cookie (jamais le token en clair).
--   user_state     : progression personnelle JSON {progress, edition}.
--   reviews        : un avis par compte (user_id UNIQUE), hidden = 1
--                    après 3 signalements ou modération.
--   review_reports : un signalement par compte et par avis.
--   collab_worlds  : mondes partagés, plateforme ps5 (4 membres max)
--                    ou pc (16 max), code d'invitation unique,
--                    progression partagée JSON {checked:[...]} + révision.
--   collab_members : role = 'admin' (créateur) ou 'member'.
--   collab_notes   : notes du monde ; revision détecte les conflits
--                    (jamais d'écrasement silencieux).
--   collab_messages: discussion du monde.
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id               TEXT PRIMARY KEY,
  username         TEXT NOT NULL,
  username_lower   TEXT NOT NULL UNIQUE,  -- pseudo en minuscules : unicité insensible à la casse
  pin_hash         TEXT NOT NULL,         -- PBKDF2-SHA256, hexadécimal
  pin_salt         TEXT NOT NULL,         -- sel unique de 16 octets, hexadécimal
  pin_iterations   INTEGER NOT NULL,      -- itérations utilisées pour ce compte
  pin_set          INTEGER NOT NULL DEFAULT 1,  -- 0 = compte Discord sans PIN défini
  discord_id       TEXT,
  discord_username TEXT,                  -- nom d'affichage Discord (global_name)
  discord_handle   TEXT,                  -- vrai pseudo Discord unique (ex. tintin_001)
  discord_avatar   TEXT,                  -- hash d'avatar Discord (NULL = avatar par défaut)
  failed_attempts  INTEGER NOT NULL DEFAULT 0,
  locked_until     INTEGER,               -- NULL si pas verrouillé
  created_at       INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_discord_id ON users(discord_id);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,            -- SHA-256 du token de cookie
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS user_state (
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,               -- JSON : {progress:[...], edition:'bedrock'|'java'}
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  rating     INTEGER NOT NULL,            -- 1 à 5
  comment    TEXT NOT NULL DEFAULT '',
  hidden     INTEGER NOT NULL DEFAULT 0,  -- 1 = masqué (3 signalements ou modération)
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reviews_visible ON reviews(hidden, updated_at DESC);

CREATE TABLE IF NOT EXISTS review_reports (
  review_id   TEXT NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (review_id, reporter_id)
);

CREATE INDEX IF NOT EXISTS idx_review_reports_review ON review_reports(review_id);

CREATE TABLE IF NOT EXISTS collab_worlds (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  platform          TEXT NOT NULL,        -- 'ps5' (4 membres max) ou 'pc' (16 max)
  max_members       INTEGER NOT NULL,
  invite_code       TEXT NOT NULL UNIQUE,
  owner_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  progress_data     TEXT NOT NULL DEFAULT '{"checked":[]}',
  progress_revision INTEGER NOT NULL DEFAULT 1,
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_collab_worlds_owner ON collab_worlds(owner_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS collab_members (
  world_id  TEXT NOT NULL REFERENCES collab_worlds(id) ON DELETE CASCADE,
  user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role      TEXT NOT NULL DEFAULT 'member',  -- 'admin' (créateur) ou 'member'
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (world_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_collab_members_user ON collab_members(user_id);

CREATE TABLE IF NOT EXISTS collab_notes (
  id              TEXT PRIMARY KEY,
  world_id        TEXT NOT NULL REFERENCES collab_worlds(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  text            TEXT NOT NULL DEFAULT '',
  author_id       TEXT REFERENCES users(id) ON DELETE SET NULL,
  author_name     TEXT NOT NULL DEFAULT '',
  updated_by      TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_by_name TEXT NOT NULL DEFAULT '',
  revision        INTEGER NOT NULL DEFAULT 1,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_collab_notes_world ON collab_notes(world_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS collab_messages (
  id          TEXT PRIMARY KEY,
  world_id    TEXT NOT NULL REFERENCES collab_worlds(id) ON DELETE CASCADE,
  author_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL DEFAULT '',
  body        TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_collab_messages_world ON collab_messages(world_id, created_at DESC);
