-- ============================================================
-- La Bibliothèque — Migration 0003 : avatars des comptes
-- (Cloudflare D1 / SQLite)
--
-- Idempotente : peut être relancée sans erreur.
-- user_avatars : une tête Minecraft choisie par compte
-- (identifiant de la liste officielle du site, ex. 'creeper' ;
-- aucun choix = tête Steve par défaut).
-- À coller dans la console D1 AVANT de pousser le patch avatars.
-- ============================================================

CREATE TABLE IF NOT EXISTS user_avatars (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, avatar TEXT NOT NULL DEFAULT 'steve', updated_at INTEGER NOT NULL);
