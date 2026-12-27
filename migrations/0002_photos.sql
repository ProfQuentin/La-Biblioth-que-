-- ============================================================
-- La Bibliothèque — Migration 0002 : photos des mondes
-- (Cloudflare D1 / SQLite)
--
-- Idempotente : peut être relancée sans erreur.
-- collab_photos : galerie photo de chaque monde collaboratif.
-- L'image compressée (JPEG, 400 Ko max) est stockée en base64.
-- Limites appliquées par l'API : 60 photos et 20 Mo par monde
-- (D1 gratuit : 500 Mo par base, 2 Mo max par ligne).
-- ============================================================

CREATE TABLE IF NOT EXISTS collab_photos (
  id          TEXT PRIMARY KEY,
  world_id    TEXT NOT NULL REFERENCES collab_worlds(id) ON DELETE CASCADE,
  author_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL DEFAULT '',
  caption     TEXT NOT NULL DEFAULT '',
  mime        TEXT NOT NULL,        -- image/jpeg, image/png ou image/webp
  data_base64 TEXT NOT NULL,        -- image compressée encodée en base64
  size_bytes  INTEGER NOT NULL,     -- taille réelle de l'image en octets
  created_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_collab_photos_world ON collab_photos(world_id, created_at DESC);
