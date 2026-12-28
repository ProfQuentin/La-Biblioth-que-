// ============================================================
// Backend API — La Bibliothèque (guide Minecraft)
// Cloudflare Pages Functions + D1.
//
// Comptes pseudo + code PIN (pas d'email, pas de mot de passe),
// connexion Discord optionnelle (OAuth2, scope "identify").
// Session : cookie httpOnly, token aléatoire de 32 octets,
// seul son hachage SHA-256 est stocké en base (table `sessions`).
//
// --- Compromis de sécurité assumé (à lire) -------------------
// Un PIN de 4 à 6 chiffres n'a que 10 000 à 1 000 000 de
// combinaisons : aucun hachage ne le rendra « fort » si la base
// fuitait. Les vraies défenses ici sont :
//   1. le verrouillage après 5 échecs (15 minutes),
//   2. un sel unique de 16 octets par utilisateur,
//   3. PBKDF2-SHA256 à 50 000 itérations (lenteur relative :
//      le plan Workers Free limite à ~10 ms de CPU par requête,
//      donc on ne peut pas monter aux 600 000 itérations
//      recommandées pour de vrais mots de passe sans risquer
//      des erreurs sur /login).
// Le nombre d'itérations est stocké par utilisateur
// (pin_iterations) : on pourra l'augmenter plus tard, les anciens
// comptes continueront de fonctionner.
// Ne réutilise JAMAIS un PIN bancaire ou de téléphone ici.
//
// Les secrets Discord viennent uniquement des variables
// d'environnement Cloudflare (DISCORD_CLIENT_ID /
// DISCORD_CLIENT_SECRET), jamais du code.
// ============================================================

const PBKDF2_ITERATIONS = 50_000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000; // 15 minutes
const COOKIE_NAME = 'session';
const DISCORD_STATE_COOKIE = 'discord_state';
// Admin des avis : le compte lié au vrai pseudo Discord unique de Quentin.
const ADMIN_DISCORD_HANDLE = 'tintin_001';

// Limites de taille des corps JSON (octets), par type de requête.
const LIMIT_AUTH = 4 * 1024;
const LIMIT_STATE = 256 * 1024;
const LIMIT_REVIEW = 4 * 1024;
const LIMIT_COLLAB = 8 * 1024;
const LIMIT_NOTE = 64 * 1024;
const LIMIT_PHOTO = 720 * 1024; // photo compressée en base64 dans le JSON

const DEFAULT_STATE = { progress: [], edition: 'bedrock' };

// ------------------------------------------------------------
// Petits utilitaires
// ------------------------------------------------------------

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}

function error(code, status, extra = {}) {
  return json({ error: code, ...extra }, status);
}

const encoder = new TextEncoder();

function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Comparaison à temps constant (évite de fuiter via le timing).
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return bytesToHex(new Uint8Array(digest));
}

// Hachage du PIN : PBKDF2-SHA256, sortie 32 octets.
async function hashPin(pin, saltBytes, iterations) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

async function verifyPin(pin, user) {
  const computed = await hashPin(pin, hexToBytes(user.pin_salt), user.pin_iterations);
  return timingSafeEqual(computed, hexToBytes(user.pin_hash));
}

// ------------------------------------------------------------
// Validation des entrées
// ------------------------------------------------------------

function validUsername(username) {
  if (typeof username !== 'string') return null;
  const name = username.trim();
  if (name.length < 3 || name.length > 24) return null;
  // Lettres (accents acceptés), chiffres, espace, _ . -
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _.\-]*$/u.test(name)) return null;
  return name;
}

// Accepte le PIN en chaîne ("0123") ou, par tolérance, en nombre.
function normalizePin(pin) {
  if (typeof pin === 'number' && Number.isInteger(pin)) pin = String(pin);
  if (typeof pin !== 'string') return null;
  if (!/^\d{4,6}$/.test(pin)) return null;
  return pin;
}

const COMMON_PINS = new Set(['2580', '0852', '1212', '2121', '1122', '2211', '1010', '0101', '1004', '2000', '2020', '2024', '2025', '2026']);

// Refuse les PIN évidents : 0000, 111111, 123456, 654321, 121212, 123123…
function isWeakPin(pin) {
  if (COMMON_PINS.has(pin)) return true;
  const digits = [...pin].map(Number);
  if (digits.every((d) => d === digits[0])) return true; // tous identiques
  const ascending = digits.every((d, i) => i === 0 || d === digits[i - 1] + 1);
  const descending = digits.every((d, i) => i === 0 || d === digits[i - 1] - 1);
  if (ascending || descending) return true; // suite
  for (const block of [1, 2, 3]) { // motif répété : 1212, 123123…
    if (pin.length % block === 0 && pin === pin.slice(0, block).repeat(pin.length / block)) return true;
  }
  return false;
}

// Valide un nouveau PIN : renvoie { pin } ou { response }.
// Format invalide = INVALID_PIN, PIN évident = WEAK_PIN.
function checkNewPin(raw) {
  const pin = normalizePin(raw);
  if (!pin) return { response: error('INVALID_PIN', 400) };
  if (isWeakPin(pin)) return { response: error('WEAK_PIN', 400) };
  return { pin };
}

function isPlainObject(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

// Lit et parse le corps JSON avec limite de taille.
// Renvoie { body } ou { response } (réponse d'erreur prête à renvoyer).
async function readJson(request, limit) {
  const text = await request.text();
  if (encoder.encode(text).length > limit) {
    return { response: error('PAYLOAD_TOO_LARGE', 413) };
  }
  if (!text) return { body: {} };
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return { response: error('INVALID_JSON', 400) };
  }
  if (!isPlainObject(body)) return { response: error('INVALID_JSON', 400) };
  return { body };
}

// Rate limit best-effort en mémoire (par isolate Cloudflare).
const rateBuckets = new Map();
function rateLimited(key, max, windowMs) {
  const now = Date.now();
  const hits = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (hits.length >= max) { rateBuckets.set(key, hits); return true; }
  hits.push(now);
  rateBuckets.set(key, hits);
  if (rateBuckets.size > 5000) rateBuckets.clear();
  return false;
}
function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'inconnue';
}

// ------------------------------------------------------------
// Sessions / cookies
// Cookie : httpOnly, SameSite=Lax, Path=/, Secure si https, 30 jours.
// ------------------------------------------------------------

function isHttps(request) {
  return new URL(request.url).protocol === 'https:';
}

function sessionCookie(request, token) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const secure = isHttps(request) ? '; Secure' : '';
  return `${COOKIE_NAME}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly${secure}; SameSite=Lax`;
}

function clearedCookie(request) {
  const secure = isHttps(request) ? '; Secure' : '';
  return `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly${secure}; SameSite=Lax`;
}

function readCookie(request, wanted = COOKIE_NAME) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === wanted) return rest.join('=');
  }
  return null;
}

// Crée une session, renvoie le token en clair (uniquement pour le cookie).
async function createSession(db, userId) {
  const token = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  // Ménage opportuniste des sessions expirées de cet utilisateur.
  await db.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(userId, now).run();
  await db
    .prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(tokenHash, userId, now + SESSION_TTL_MS)
    .run();
  return token;
}

// Renvoie { user, tokenHash } si le cookie est valide, sinon null.
// user = ligne complète de la table users.
async function authenticate(db, request) {
  const token = readCookie(request);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT u.*, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }
  return { user: row, tokenHash };
}

// ------------------------------------------------------------
// Utilisateur public (contrat front)
// discordAvatar = URL CDN complète, prête à afficher (ou null).
// ------------------------------------------------------------

function discordAvatarUrl(discordId, avatar) {
  if (!discordId) return null;
  if (avatar) return `https://cdn.discordapp.com/avatars/${discordId}/${avatar}.png?size=64`;
  let index = 0;
  try { index = Number((BigInt(discordId) >> 22n) % 6n); } catch { index = 0; }
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

// ------------------------------------------------------------
// Avatars : têtes Minecraft officielles (Steve + 90 mobs).
// Le choix est stocké dans user_avatars (migration 0003), jamais
// d'URL libre : seul un identifiant de cette liste est accepté.
// ------------------------------------------------------------

const DEFAULT_AVATAR = 'steve';
const AVATAR_IDS = new Set([
  'steve',
  'zombie',
  'squelette',
  'creeper',
  'creeper-charge',
  'araignee',
  'araignee-venimeuse',
  'enderman',
  'sorciere',
  'slime',
  'phantom',
  'noye',
  'momifie',
  'vagabond',
  'embourbe',
  'desseche',
  'givre',
  'zombie-villageois',
  'poisson-argent',
  'endermite',
  'evocateur',
  'vindicateur',
  'pillard',
  'ravageur',
  'vex',
  'breeze',
  'grinceur',
  'warden',
  'shulker',
  'cochon',
  'vache',
  'mouton',
  'poule',
  'cheval',
  'ane',
  'mule',
  'cheval-squelette',
  'cheval-zombie',
  'loup',
  'chat',
  'ocelot',
  'renard',
  'lapin',
  'abeille',
  'chevre',
  'panda',
  'ours-polaire',
  'lama',
  'lama-marchand',
  'dromadaire',
  'dromadaire-momifie',
  'tatou',
  'renifleur',
  'perroquet',
  'chauve-souris',
  'mooshroom',
  'allay',
  'golem-neige',
  'cube-soufre',
  'ghast-joyeux',
  'villageois',
  'marchand-ambulant',
  'golem-fer',
  'golem-cuivre',
  'morue',
  'saumon',
  'poisson-tropical',
  'poisson-globe',
  'poulpe',
  'poulpe-luisant',
  'dauphin',
  'tortue',
  'axolotl',
  'tetard',
  'grenouille',
  'gardien',
  'grand-gardien',
  'nautile',
  'nautile-zombie',
  'blaze',
  'ghast',
  'wither-squelette',
  'piglin',
  'piglin-barbare',
  'piglin-zombifie',
  'hoglin',
  'zoglin',
  'cube-magma',
  'arpenteur',
  'ender-dragon',
  'wither',
]);

function validAvatar(value) {
  return typeof value === 'string' && AVATAR_IDS.has(value) ? value : null;
}

// Avatar actuel d'un compte (Steve par défaut). Si la migration 0003
// n'a pas encore été collée, on retombe sur Steve au lieu de casser
// tout le site ; seul le changement d'avatar signalera l'oubli.
async function avatarForUser(db, userId) {
  try {
    const row = await db.prepare('SELECT avatar FROM user_avatars WHERE user_id = ?')
      .bind(userId).first();
    return validAvatar(row && row.avatar) || DEFAULT_AVATAR;
  } catch {
    return DEFAULT_AVATAR;
  }
}

// Avatars actuels d'une liste de comptes -> Map(userId -> avatar).
// Sert aux avis, membres, messages, notes et photos : les anciens
// contenus affichent donc l'avatar actuel de leur auteur.
async function avatarMap(db, userIds) {
  const ids = [...new Set((userIds || []).filter(Boolean))];
  const map = new Map(ids.map((id) => [id, DEFAULT_AVATAR]));
  if (!ids.length) return map;
  try {
    const marks = ids.map(() => '?').join(', ');
    const { results } = await db
      .prepare(`SELECT user_id, avatar FROM user_avatars WHERE user_id IN (${marks})`)
      .bind(...ids).all();
    for (const row of results || []) {
      const avatar = validAvatar(row.avatar);
      if (avatar) map.set(row.user_id, avatar);
    }
  } catch {
    /* migration 0003 pas encore collée : Steve partout */
  }
  return map;
}

async function handleUpdateAvatar(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (rateLimited('avatar-user:' + auth.user.id, 60, 60 * 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const { body, response } = await readJson(request, LIMIT_AUTH);
  if (response) return response;
  const avatar = validAvatar(body.avatar);
  if (!avatar) return error('INVALID_AVATAR', 400);
  try {
    await db
      .prepare(`INSERT INTO user_avatars (user_id, avatar, updated_at) VALUES (?, ?, ?)
                ON CONFLICT(user_id) DO UPDATE SET avatar = excluded.avatar,
                updated_at = excluded.updated_at`)
      .bind(auth.user.id, avatar, Date.now())
      .run();
  } catch (e) {
    if (/no such table|user_avatars/i.test(String(e && e.message))) {
      return error('AVATAR_NOT_READY', 503);
    }
    throw e;
  }
  return json({ ok: true, avatar, user: publicUser(auth.user, avatar) });
}

function publicUser(user, avatar) {
  return {
    id: user.id,
    username: user.username,
    discordUsername: user.discord_username || null,
    discordHandle: user.discord_handle || null,
    discordAvatar: discordAvatarUrl(user.discord_id, user.discord_avatar),
    pinSet: user.pin_set === undefined || user.pin_set === null ? true : !!user.pin_set,
    hasDiscord: !!user.discord_id,
    avatar: validAvatar(avatar) || DEFAULT_AVATAR,
  };
}

function isAdminUser(user) {
  return !!user && user.discord_handle === ADMIN_DISCORD_HANDLE;
}

// ------------------------------------------------------------
// Verrouillage anti-brute-force
// ------------------------------------------------------------

function lockRemainingSeconds(user) {
  if (user.locked_until && user.locked_until > Date.now()) {
    return Math.ceil((user.locked_until - Date.now()) / 1000);
  }
  return 0;
}

// Enregistre un échec de PIN. Renvoie true si le compte vient d'être verrouillé.
async function registerFailure(db, user) {
  const attempts = (user.failed_attempts || 0) + 1;
  if (attempts >= MAX_FAILED_ATTEMPTS) {
    await db
      .prepare('UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?')
      .bind(0, Date.now() + LOCK_MS, user.id)
      .run();
    return true;
  }
  await db
    .prepare('UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?')
    .bind(attempts, null, user.id)
    .run();
  user.failed_attempts = attempts;
  return false;
}

async function resetFailures(db, user) {
  if (user.failed_attempts || user.locked_until) {
    await db
      .prepare('UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?')
      .bind(0, null, user.id)
      .run();
  }
}

// Vérifie un PIN pour un utilisateur connu, en appliquant le verrouillage.
// Renvoie null si OK, sinon la réponse d'erreur à renvoyer.
async function checkPinWithLockout(db, user, pin) {
  const remaining = lockRemainingSeconds(user);
  if (remaining > 0) return error('LOCKED', 423, { retryAfterSeconds: remaining });
  if (pin && (await verifyPin(pin, user))) {
    await resetFailures(db, user);
    return null;
  }
  const locked = await registerFailure(db, user);
  if (locked) return error('LOCKED', 423, { retryAfterSeconds: Math.ceil(LOCK_MS / 1000) });
  return error('INVALID_CREDENTIALS', 401, {
    attemptsRemaining: MAX_FAILED_ATTEMPTS - (user.failed_attempts || 0),
  });
}

// ------------------------------------------------------------
// Comptes : register / login / logout / me
// ------------------------------------------------------------

const INSERT_USER_SQL =
  `INSERT INTO users (id, username, username_lower, pin_hash, pin_salt, pin_iterations,
                      pin_set, discord_id, discord_username, discord_handle, discord_avatar,
                      failed_attempts, locked_until, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

async function handleRegister(db, request) {
  const { body, response } = await readJson(request, LIMIT_AUTH);
  if (response) return response;
  const username = validUsername(body.username);
  if (!username) return error('INVALID_USERNAME', 400);
  const checked = checkNewPin(body.pin);
  if (checked.response) return checked.response;

  const usernameLower = username.toLowerCase();
  const existing = await db
    .prepare('SELECT id FROM users WHERE username_lower = ?')
    .bind(usernameLower)
    .first();
  if (existing) return error('USERNAME_TAKEN', 409);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPin(checked.pin, salt, PBKDF2_ITERATIONS);
  const id = crypto.randomUUID();
  const now = Date.now();
  try {
    await db
      .prepare(INSERT_USER_SQL)
      .bind(id, username, usernameLower, bytesToHex(hash), bytesToHex(salt), PBKDF2_ITERATIONS,
        1, null, null, null, null, 0, null, now)
      .run();
  } catch (e) {
    // Course entre deux inscriptions simultanées : l'index UNIQUE tranche.
    if (String(e && e.message).includes('UNIQUE')) return error('USERNAME_TAKEN', 409);
    throw e;
  }
  const token = await createSession(db, id);
  const user = { id, username, pin_set: 1, discord_id: null, discord_username: null, discord_handle: null, discord_avatar: null };
  return json({ user: publicUser(user) }, 201, { 'Set-Cookie': sessionCookie(request, token) });
}

async function handleLogin(db, request) {
  const { body, response } = await readJson(request, LIMIT_AUTH);
  if (response) return response;
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const pin = normalizePin(body.pin);
  const user = username
    ? await db.prepare('SELECT * FROM users WHERE username_lower = ?').bind(username.toLowerCase()).first()
    : null;

  if (!user) {
    // Hachage factice : même temps de réponse que si le compte existait,
    // pour ne pas révéler quels pseudos sont inscrits.
    await hashPin(pin || '0000', new Uint8Array(16), PBKDF2_ITERATIONS);
    return error('INVALID_CREDENTIALS', 401);
  }
  // Compte Discord sans PIN : le PIN factice stocké ne doit jamais matcher.
  if (!user.pin_set) return error('INVALID_CREDENTIALS', 401);
  const failure = await checkPinWithLockout(db, user, pin);
  if (failure) return failure;
  const token = await createSession(db, user.id);
  return json({ user: publicUser(user, await avatarForUser(db, user.id)) }, 200,
    { 'Set-Cookie': sessionCookie(request, token) });
}

async function handleLogout(db, request) {
  const token = readCookie(request);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  return json({ ok: true }, 200, { 'Set-Cookie': clearedCookie(request) });
}

// GET /api/me -> { user } ou { user: null } si pas connecté (pas de 401 :
// le front s'en sert pour savoir s'il affiche « Se connecter »).
async function handleMe(db, request) {
  const auth = await authenticate(db, request);
  return json({ user: auth ? publicUser(auth.user, await avatarForUser(db, auth.user.id)) : null });
}

// ------------------------------------------------------------
// État personnel : { progress: [...], edition: 'bedrock'|'java' }
// ------------------------------------------------------------

async function handleGetState(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const row = await db
    .prepare('SELECT data, updated_at FROM user_state WHERE user_id = ?')
    .bind(auth.user.id)
    .first();
  if (!row) return json({ data: { ...DEFAULT_STATE } });
  let data;
  try {
    data = JSON.parse(row.data);
  } catch {
    data = { ...DEFAULT_STATE };
  }
  if (!isPlainObject(data)) data = { ...DEFAULT_STATE };
  return json({ data });
}

async function handlePutState(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_STATE);
  if (response) return response;
  // Contrat : { data: {...} }. Tolérance : l'objet d'état envoyé directement.
  const data = body.data !== undefined ? body.data : body;
  if (!isPlainObject(data)) return error('INVALID_STATE', 400);
  const now = Date.now();
  await db
    .prepare(
      `INSERT INTO user_state (user_id, data, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    )
    .bind(auth.user.id, JSON.stringify(data), now)
    .run();
  return json({ ok: true, data });
}

// ------------------------------------------------------------
// Changement de PIN / suppression de compte
// ------------------------------------------------------------

async function handleChangePin(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_AUTH);
  if (response) return response;
  const checked = checkNewPin(body.newPin);
  if (checked.response) return checked.response;
  // currentPin exigé seulement si un PIN existe déjà (compte Discord
  // sans PIN : on en définit un, pas de PIN actuel à vérifier).
  if (auth.user.pin_set) {
    const currentPin = normalizePin(body.currentPin !== undefined ? body.currentPin : body.pin);
    const failure = await checkPinWithLockout(db, auth.user, currentPin);
    if (failure) return failure;
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPin(checked.pin, salt, PBKDF2_ITERATIONS);
  await db
    .prepare('UPDATE users SET pin_hash = ?, pin_salt = ?, pin_iterations = ?, pin_set = 1 WHERE id = ?')
    .bind(bytesToHex(hash), bytesToHex(salt), PBKDF2_ITERATIONS, auth.user.id)
    .run();
  // Révoque toutes les autres sessions (les autres appareils devront
  // se reconnecter avec le nouveau PIN). La session courante survit.
  await db
    .prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?')
    .bind(auth.user.id, auth.tokenHash)
    .run();
  return json({ ok: true });
}

async function handleDeleteAccount(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_AUTH);
  if (response) return response;
  if (auth.user.pin_set) {
    const failure = await checkPinWithLockout(db, auth.user, normalizePin(body.pin));
    if (failure) return failure;
  } else if (body.confirm !== true) {
    // Compte Discord sans PIN : confirmation explicite exigée.
    return error('CONFIRM_REQUIRED', 400);
  }

  const userId = auth.user.id;
  // Suppression explicite des données liées, puis du compte
  // (on ne dépend pas de l'activation des clés étrangères dans D1).
  // Ses mondes partent avec le compte ; dans les mondes des autres,
  // ses notes restent, simplement sans auteur, ses messages partent.
  const owned = await db.prepare('SELECT id FROM collab_worlds WHERE owner_id = ?').bind(userId).all();
  for (const w of owned.results || []) {
    await db.prepare('DELETE FROM collab_photos WHERE world_id = ?').bind(w.id).run();
    await db.prepare('DELETE FROM collab_messages WHERE world_id = ?').bind(w.id).run();
    await db.prepare('DELETE FROM collab_notes WHERE world_id = ?').bind(w.id).run();
    await db.prepare('DELETE FROM collab_members WHERE world_id = ?').bind(w.id).run();
    await db.prepare('DELETE FROM collab_worlds WHERE id = ?').bind(w.id).run();
  }
  await db.prepare('DELETE FROM collab_photos WHERE author_id = ?').bind(userId).run();
  await db.prepare('DELETE FROM collab_messages WHERE author_id = ?').bind(userId).run();
  await db.prepare('UPDATE collab_notes SET author_id = NULL WHERE author_id = ?').bind(userId).run();
  await db.prepare('UPDATE collab_notes SET updated_by = NULL WHERE updated_by = ?').bind(userId).run();
  await db.prepare('DELETE FROM collab_members WHERE user_id = ?').bind(userId).run();
  const ownReview = await db.prepare('SELECT * FROM reviews WHERE user_id = ?').bind(userId).first();
  if (ownReview) {
    await db.prepare('DELETE FROM review_reports WHERE review_id = ?').bind(ownReview.id).run();
    await db.prepare('DELETE FROM reviews WHERE user_id = ?').bind(userId).run();
  }
  await db.prepare('DELETE FROM review_reports WHERE reporter_id = ?').bind(userId).run();
  try { await db.prepare('DELETE FROM user_avatars WHERE user_id = ?').bind(userId).run(); } catch { /* migration 0003 absente */ }
  await db.prepare('DELETE FROM user_state WHERE user_id = ?').bind(userId).run();
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run();
  await db.prepare('DELETE FROM users WHERE id = ?').bind(userId).run();
  return json({ ok: true }, 200, { 'Set-Cookie': clearedCookie(request) });
}

// ------------------------------------------------------------
// Discord (OAuth2, scope "identify" uniquement)
// Secrets uniquement via env.DISCORD_CLIENT_ID /
// env.DISCORD_CLIENT_SECRET. Redirect URI construite depuis
// l'origine de la requête + /api/auth/discord/callback
// (à déclarer telle quelle dans le portail développeur Discord).
// ------------------------------------------------------------

function discordRedirectUri(request) {
  return new URL('/api/auth/discord/callback', request.url).toString();
}

function redirectHome(request, param, extraHeaders = {}) {
  const url = new URL('/', request.url);
  const [key, value] = param.split('=');
  url.searchParams.set(key, value);
  return new Response(null, { status: 302, headers: { Location: url.toString(), 'Cache-Control': 'no-store', ...extraHeaders } });
}

function stateCookie(request, value, maxAge) {
  const secure = isHttps(request) ? '; Secure' : '';
  return `${DISCORD_STATE_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly${secure}; SameSite=Lax`;
}

async function handleDiscordStart(db, request, _param, env) {
  if (!env || !env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) {
    return error('DISCORD_NOT_CONFIGURED', 503);
  }
  const state = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(24)));
  const authorize = new URL('https://discord.com/oauth2/authorize');
  authorize.searchParams.set('client_id', env.DISCORD_CLIENT_ID);
  authorize.searchParams.set('redirect_uri', discordRedirectUri(request));
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('scope', 'identify');
  authorize.searchParams.set('state', state);
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorize.toString(),
      'Cache-Control': 'no-store',
      'Set-Cookie': stateCookie(request, state, 600),
    },
  });
}

// Pseudo de site dérivé du nom Discord, rendu unique si besoin.
async function uniqueSiteUsername(db, discordUser) {
  let base = String(discordUser.global_name || discordUser.username || 'Mineur')
    .replace(/[^\p{L}\p{N} _.\-]/gu, '')
    .trim()
    .slice(0, 24);
  if (base.length < 3) base = (base + 'Mineur').slice(0, 24);
  let candidate = base;
  for (let n = 2; n < 100; n++) {
    const existing = await db
      .prepare('SELECT id FROM users WHERE username_lower = ?')
      .bind(candidate.toLowerCase())
      .first();
    if (!existing) return candidate;
    const suffix = '-' + n;
    candidate = base.slice(0, 24 - suffix.length) + suffix;
  }
  return base.slice(0, 16) + '-' + bytesToHex(crypto.getRandomValues(new Uint8Array(3)));
}

async function handleDiscordCallback(db, request, _param, env) {
  const fail = () => redirectHome(request, 'discord=error', { 'Set-Cookie': stateCookie(request, '', 0) });
  if (!env || !env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) return fail();
  const url = new URL(request.url);
  if (url.searchParams.get('error')) return fail();
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state') || '';
  const expected = readCookie(request, DISCORD_STATE_COOKIE) || '';
  if (!code || !state || !expected || !timingSafeEqual(encoder.encode(state), encoder.encode(expected))) {
    return fail();
  }

  let discordUser;
  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: env.DISCORD_CLIENT_ID,
        client_secret: env.DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: discordRedirectUri(request),
      }),
    });
    if (!tokenRes.ok) return fail();
    const tokenData = await tokenRes.json();
    const meRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!meRes.ok) return fail();
    discordUser = await meRes.json();
  } catch {
    return fail();
  }
  if (!discordUser || !discordUser.id) return fail();

  const discordId = String(discordUser.id);
  const discordName = String(discordUser.global_name || discordUser.username || 'Discord').slice(0, 64);
  const discordHandle = discordUser.username ? String(discordUser.username).slice(0, 64) : null;
  const discordAvatar = discordUser.avatar ? String(discordUser.avatar) : null;

  const owner = await db.prepare('SELECT * FROM users WHERE discord_id = ?').bind(discordId).first();
  const auth = await authenticate(db, request);

  if (auth) {
    // Déjà connecté en pseudo+PIN : on relie Discord au compte existant.
    if (owner && owner.id !== auth.user.id) return fail(); // déjà lié à un autre compte
    await db
      .prepare('UPDATE users SET discord_id = ?, discord_username = ?, discord_handle = ?, discord_avatar = ? WHERE id = ?')
      .bind(discordId, discordName, discordHandle, discordAvatar, auth.user.id)
      .run();
    return redirectHome(request, 'discord=ok', { 'Set-Cookie': stateCookie(request, '', 0) });
  }

  if (owner) {
    await db
      .prepare('UPDATE users SET discord_username = ?, discord_handle = ?, discord_avatar = ? WHERE id = ?')
      .bind(discordName, discordHandle, discordAvatar, owner.id)
      .run();
    const token = await createSession(db, owner.id);
    const res = redirectHome(request, 'discord=ok');
    res.headers.append('Set-Cookie', sessionCookie(request, token));
    res.headers.append('Set-Cookie', stateCookie(request, '', 0));
    return res;
  }

  // Nouveau compte Discord : PIN factice inconnu (pin_set = 0),
  // l'utilisateur pourra définir un vrai PIN depuis « Mon compte ».
  const username = await uniqueSiteUsername(db, discordUser);
  const id = crypto.randomUUID();
  const pinHash = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
  const pinSalt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  await db
    .prepare(INSERT_USER_SQL)
    .bind(id, username, username.toLowerCase(), pinHash, pinSalt, PBKDF2_ITERATIONS,
      0, discordId, discordName, discordHandle, discordAvatar, 0, null, Date.now())
    .run();
  const token = await createSession(db, id);
  const res = redirectHome(request, 'discord=ok');
  res.headers.append('Set-Cookie', sessionCookie(request, token));
  res.headers.append('Set-Cookie', stateCookie(request, '', 0));
  return res;
}

// ------------------------------------------------------------
// Avis des joueurs
// Un avis par compte, note 1-5, commentaire public optionnel.
// GET est public ; les écritures exigent une session.
// 3 signalements => avis masqué (hidden = 1). L'admin
// (discord_handle 'tintin_001') voit les avis masqués, peut
// les restaurer ou supprimer n'importe quel avis.
// ------------------------------------------------------------

const REVIEW_MAX_COMMENT = 500;
const REVIEW_REPORTS_TO_HIDE = 3;
const REVIEW_LIST_LIMIT = 200;

// Validation du commentaire : longueur, pas de liens, anti-spam grossier.
function validateReviewComment(raw) {
  if (raw === undefined || raw === null) return { comment: '' };
  if (typeof raw !== 'string') return { error: 'INVALID_REVIEW' };
  const comment = raw.trim().replace(/\s+/g, ' ');
  if (comment.length > REVIEW_MAX_COMMENT) return { error: 'REVIEW_TOO_LONG' };
  if (/(https?:\/\/|www\.|\b[a-z0-9][a-z0-9-]*\.(com|fr|net|org|io|gg|dev|xyz|top|info|me|co|be|eu|site|online|link)\b)/i.test(comment)) {
    return { error: 'REVIEW_LINK' };
  }
  if (/(.)\1{12,}/.test(comment)) return { error: 'REVIEW_SPAM' };
  const words = comment.toLowerCase().split(' ').filter(Boolean);
  const counts = Object.create(null);
  for (const w of words) {
    counts[w] = (counts[w] || 0) + 1;
    if (counts[w] > 8) return { error: 'REVIEW_SPAM' };
  }
  return { comment };
}

function reviewToJson(row, viewerId) {
  return {
    id: row.id,
    username: row.username,
    avatar: validAvatar(row.avatar) || DEFAULT_AVATAR,
    rating: row.rating,
    comment: row.comment || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    mine: !!viewerId && row.user_id === viewerId,
    hidden: !!row.hidden,
    reports: row.reports || 0,
  };
}

async function handleListReviews(db, request) {
  const auth = await authenticate(db, request).catch(() => null);
  const viewer = auth ? auth.user : null;
  const admin = isAdminUser(viewer);
  const { results } = await db
    .prepare(
      `SELECT r.*, u.username AS username,
              (SELECT COUNT(*) FROM review_reports rr WHERE rr.review_id = r.id) AS reports
       FROM reviews r JOIN users u ON u.id = r.user_id
       ORDER BY r.updated_at DESC LIMIT ?`,
    )
    .bind(REVIEW_LIST_LIMIT)
    .all();
  const rows = results || [];
  // Moyenne / nombre : tous les avis visibles (pas seulement la page listée).
  const stats = await db
    .prepare('SELECT rating, COUNT(*) AS c, SUM(rating) AS total FROM reviews WHERE hidden = 0 GROUP BY rating')
    .bind()
    .all();
  let count = 0, total = 0;
  for (const row of stats.results || []) { count += row.c; total += row.total || 0; }
  const average = count ? Math.round((total / count) * 10) / 10 : null;
  // Liste : avis visibles pour tout le monde ; l'admin voit aussi les
  // masqués (modération), l'auteur voit le sien même masqué.
  const listed = rows.filter((r) => !r.hidden || admin || (viewer && r.user_id === viewer.id));
  const avatars = await avatarMap(db, listed.map((r) => r.user_id));
  for (const r of listed) r.avatar = avatars.get(r.user_id) || DEFAULT_AVATAR;
  return json({
    reviews: listed.map((r) => reviewToJson(r, viewer ? viewer.id : null)),
    average,
    count,
    isAdmin: admin,
  });
}

async function handleUpsertReview(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (rateLimited('review-user:' + auth.user.id, 30, 60 * 60 * 1000) ||
      rateLimited('review-ip:' + clientIp(request), 60, 60 * 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const { body, response } = await readJson(request, LIMIT_REVIEW);
  if (response) return response;
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return error('INVALID_RATING', 400);
  const checked = validateReviewComment(body.comment);
  if (checked.error) return error(checked.error, 400);
  const now = Date.now();
  const existing = await db.prepare('SELECT * FROM reviews WHERE user_id = ?').bind(auth.user.id).first();
  if (existing) {
    await db
      .prepare('UPDATE reviews SET rating = ?, comment = ?, updated_at = ? WHERE id = ?')
      .bind(rating, checked.comment, now, existing.id)
      .run();
    return json({
      review: {
        id: existing.id, username: auth.user.username,
        avatar: await avatarForUser(db, auth.user.id), rating, comment: checked.comment,
        createdAt: existing.created_at, updatedAt: now, mine: true,
        hidden: !!existing.hidden, reports: 0,
      },
    });
  }
  const id = crypto.randomUUID();
  await db
    .prepare('INSERT INTO reviews (id, user_id, rating, comment, hidden, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?)')
    .bind(id, auth.user.id, rating, checked.comment, now, now)
    .run();
  return json({
    review: {
      id, username: auth.user.username, avatar: await avatarForUser(db, auth.user.id),
      rating, comment: checked.comment,
      createdAt: now, updatedAt: now, mine: true, hidden: false, reports: 0,
    },
  }, 201);
}

// DELETE /api/reviews (le sien) et DELETE /api/reviews/:id (admin,
// ou l'auteur lui-même). Supprime aussi ses signalements.
async function handleDeleteReview(db, request, reviewId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const row = reviewId
    ? await db.prepare('SELECT * FROM reviews WHERE id = ?').bind(reviewId).first()
    : await db.prepare('SELECT * FROM reviews WHERE user_id = ?').bind(auth.user.id).first();
  if (!row) return error('NOT_FOUND', 404);
  if (row.user_id !== auth.user.id && !isAdminUser(auth.user)) return error('FORBIDDEN', 403);
  await db.prepare('DELETE FROM review_reports WHERE review_id = ?').bind(row.id).run();
  await db.prepare('DELETE FROM reviews WHERE id = ?').bind(row.id).run();
  return json({ ok: true });
}

async function handleReportReview(db, request, reviewId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (rateLimited('report-user:' + auth.user.id, 20, 60 * 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const row = await db.prepare('SELECT * FROM reviews WHERE id = ?').bind(reviewId).first();
  if (!row) return error('NOT_FOUND', 404);
  if (row.user_id === auth.user.id) return error('CANNOT_REPORT_OWN', 400);
  let already = false;
  try {
    await db
      .prepare('INSERT INTO review_reports (review_id, reporter_id, created_at) VALUES (?, ?, ?)')
      .bind(reviewId, auth.user.id, Date.now())
      .run();
  } catch (e) {
    if (/UNIQUE|PRIMARY KEY/i.test(String(e && e.message))) already = true;
    else throw e;
  }
  const countRow = await db
    .prepare('SELECT COUNT(*) AS c FROM review_reports WHERE review_id = ?')
    .bind(reviewId)
    .first();
  const reports = countRow ? countRow.c : 0;
  let hidden = !!row.hidden;
  if (reports >= REVIEW_REPORTS_TO_HIDE && !hidden) {
    await db.prepare('UPDATE reviews SET hidden = 1 WHERE id = ?').bind(reviewId).run();
    hidden = true;
  }
  return json({ ok: true, reports, hidden, alreadyReported: already });
}

// Restauration par l'admin : démasque et efface les signalements.
async function handleRestoreReview(db, request, reviewId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (!isAdminUser(auth.user)) return error('FORBIDDEN', 403);
  const row = await db.prepare('SELECT * FROM reviews WHERE id = ?').bind(reviewId).first();
  if (!row) return error('NOT_FOUND', 404);
  await db.prepare('DELETE FROM review_reports WHERE review_id = ?').bind(reviewId).run();
  await db.prepare('UPDATE reviews SET hidden = 0 WHERE id = ?').bind(reviewId).run();
  return json({ ok: true });
}

// ------------------------------------------------------------
// Espace collaboratif : mondes partagés
//
//   collab_worlds   : monde nommé, plateforme ps5 ou pc (info
//     seulement, places ILLIMITÉES), code d'invitation unique,
//     progression partagée JSON {checked:[ids]} + révision.
//   collab_members  : role 'admin' (créateur, seul à pouvoir virer
//     un membre, régénérer le code, supprimer le monde) ou 'member'.
//   collab_notes    : notes du monde, revision anti-conflit : une
//     sauvegarde basée sur une révision périmée est refusée (409),
//     jamais d'écrasement silencieux. Tout membre peut créer et
//     modifier les notes (espace collaboratif).
//   collab_messages : discussion du monde ; GET renvoie les 200
//     derniers messages, ordre chronologique ; 500 conservés.
// Appartenance vérifiée côté serveur sur CHAQUE route de monde.
// Non-membre = 404 : on ne révèle même pas que le monde existe.
// ------------------------------------------------------------

const COLLAB_MAX_CREATED = 20;    // mondes créés par utilisateur
const COLLAB_MAX_JOINED = 50;     // mondes rejoints au total
const COLLAB_MAX_NOTES = 100;     // notes par monde
const COLLAB_MESSAGES_KEPT = 500; // messages conservés par monde
const COLLAB_MESSAGES_PAGE = 200; // messages renvoyés par GET
const COLLAB_MSG_MAX_LEN = 1000;
const COLLAB_NOTE_MAX_LEN = 20000;
const COLLAB_PLATFORMS = ['ps5', 'pc']; // info seulement : places illimitées
// Photos du monde (base64 en D1). D1 gratuit : 500 Mo par base,
// 2 Mo max par ligne. On protège le gratuit : 400 Ko max par photo
// compressée, 60 photos et 20 Mo max par monde.
const COLLAB_PHOTO_MAX_BYTES = 400 * 1024;
const COLLAB_PHOTOS_MAX = 60;
const COLLAB_PHOTOS_MAX_BYTES = 20 * 1024 * 1024;
const COLLAB_PHOTO_CAPTION_MAX = 200;

// Code d'invitation : 8 caractères sans ambiguïté (pas de 0/O/1/I/L),
// affichés XXXX-XXXX. Non devinable, adhésions limitées en rythme.
const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newInviteCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let code = '';
  for (const b of bytes) code += INVITE_ALPHABET[b % INVITE_ALPHABET.length];
  return code.slice(0, 4) + '-' + code.slice(4);
}
function normalizeInviteCode(raw) {
  if (typeof raw !== 'string') return null;
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length !== 8) return null;
  return clean.slice(0, 4) + '-' + clean.slice(4);
}

function validWorldName(name) {
  if (typeof name !== 'string') return null;
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2 || trimmed.length > 40) return null;
  return trimmed;
}

function validNoteName(name) {
  if (typeof name !== 'string') return null;
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 1 || trimmed.length > 80) return null;
  return trimmed;
}

// Progression partagée propre : {checked: [ids uniques]}.
function sanitizeChecked(raw) {
  const seen = new Set();
  const checked = [];
  if (Array.isArray(raw)) {
    for (const id of raw) {
      const s = String(id == null ? '' : id).slice(0, 80);
      if (s && !seen.has(s)) { seen.add(s); checked.push(s); }
      if (checked.length >= 1000) break;
    }
  }
  return checked;
}
function parseProgress(text) {
  try {
    const parsed = JSON.parse(text);
    return { checked: sanitizeChecked(isPlainObject(parsed) ? parsed.checked : []) };
  } catch {
    return { checked: [] };
  }
}

function worldToJson(row) {
  return {
    id: row.id,
    name: row.name,
    platform: row.platform,
    maxMembers: null, // places illimitées
    inviteCode: row.invite_code,
    memberCount: row.member_count != null ? row.member_count : undefined,
    role: row.role || 'member',
    ownerName: row.owner_name || null,
    ownerAvatar: validAvatar(row.owner_avatar) || DEFAULT_AVATAR,
    updatedAt: row.updated_at,
  };
}

async function attachNoteAvatars(db, note) {
  if (!note) return;
  const avatars = await avatarMap(db, [note.author_id, note.updated_by]);
  note.author_avatar = avatars.get(note.author_id) || DEFAULT_AVATAR;
  note.updated_by_avatar = avatars.get(note.updated_by) || DEFAULT_AVATAR;
}

function noteToJson(row, withText) {
  const out = {
    id: row.id,
    name: row.name,
    authorName: row.author_name,
    authorAvatar: validAvatar(row.author_avatar) || DEFAULT_AVATAR,
    updatedByName: row.updated_by_name,
    updatedByAvatar: validAvatar(row.updated_by_avatar) || DEFAULT_AVATAR,
    revision: row.revision,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (withText) out.text = row.text;
  return out;
}

// Ligne monde + rôle du demandeur + nom du créateur + nombre de membres,
// seulement si le demandeur est membre (sinon null -> 404).
async function collabMembership(db, worldId, userId) {
  const row = await db
    .prepare(
      `SELECT w.*, m.role AS role, o.username AS owner_name,
              (SELECT COUNT(*) FROM collab_members cm WHERE cm.world_id = w.id) AS member_count
       FROM collab_worlds w
       JOIN collab_members m ON m.world_id = w.id
       JOIN users o ON o.id = w.owner_id
       WHERE w.id = ? AND m.user_id = ?`,
    )
    .bind(worldId, userId)
    .first();
  return row || null;
}

async function collabWorldDetail(db, row) {
  const membersRes = await db
    .prepare(
      `SELECT m.user_id, m.role, m.joined_at, u.username
       FROM collab_members m JOIN users u ON u.id = m.user_id
       WHERE m.world_id = ? ORDER BY m.joined_at ASC`,
    )
    .bind(row.id)
    .all();
  const notesRes = await db
    .prepare(
      `SELECT id, world_id, name, author_id, author_name, updated_by, updated_by_name,
              revision, created_at, updated_at
       FROM collab_notes WHERE world_id = ? ORDER BY updated_at DESC`,
    )
    .bind(row.id)
    .all();
  const members = membersRes.results || [];
  const notes = notesRes.results || [];
  const avatars = await avatarMap(db, [
    row.owner_id,
    ...members.map((m) => m.user_id),
    ...notes.flatMap((n) => [n.author_id, n.updated_by]),
  ]);
  row.owner_avatar = avatars.get(row.owner_id) || DEFAULT_AVATAR;
  for (const n of notes) {
    n.author_avatar = avatars.get(n.author_id) || DEFAULT_AVATAR;
    n.updated_by_avatar = avatars.get(n.updated_by) || DEFAULT_AVATAR;
  }
  return {
    ...worldToJson(row),
    members: members.map((m) => ({
      userId: m.user_id, username: m.username, role: m.role,
      avatar: avatars.get(m.user_id) || DEFAULT_AVATAR,
    })),
    progress: parseProgress(row.progress_data),
    progressRevision: row.progress_revision,
    notes: notes.map((n) => noteToJson(n, false)),
  };
}

async function touchWorld(db, worldId, now) {
  await db.prepare('UPDATE collab_worlds SET updated_at = ? WHERE id = ?').bind(now, worldId).run();
}

async function handleListWorlds(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { results } = await db
    .prepare(
      `SELECT w.*, m.role AS role, o.username AS owner_name,
              (SELECT COUNT(*) FROM collab_members cm WHERE cm.world_id = w.id) AS member_count
       FROM collab_worlds w
       JOIN collab_members m ON m.world_id = w.id
       JOIN users o ON o.id = w.owner_id
       WHERE m.user_id = ? ORDER BY w.updated_at DESC, w.created_at DESC`,
    )
    .bind(auth.user.id)
    .all();
  const worlds = results || [];
  const avatars = await avatarMap(db, worlds.map((w) => w.owner_id));
  for (const w of worlds) w.owner_avatar = avatars.get(w.owner_id) || DEFAULT_AVATAR;
  return json({ worlds: worlds.map((r) => worldToJson(r)) });
}

async function handleCreateWorld(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (rateLimited('collab-create:' + auth.user.id, 20, 60 * 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const { body, response } = await readJson(request, LIMIT_COLLAB);
  if (response) return response;
  const name = validWorldName(body.name);
  if (!name) return error('INVALID_WORLD_NAME', 400);
  const platform = body.platform === 'pc' ? 'pc' : body.platform === 'ps5' ? 'ps5' : null;
  if (!platform) return error('INVALID_PLATFORM', 400);
  const owned = await db.prepare('SELECT COUNT(*) AS c FROM collab_worlds WHERE owner_id = ?')
    .bind(auth.user.id).first();
  if (owned && owned.c >= COLLAB_MAX_CREATED) return error('WORLD_LIMIT', 409);
  const joined = await db.prepare('SELECT COUNT(*) AS c FROM collab_members WHERE user_id = ?')
    .bind(auth.user.id).first();
  if (joined && joined.c >= COLLAB_MAX_JOINED) return error('WORLD_LIMIT', 409);

  const id = crypto.randomUUID();
  const now = Date.now();
  let inviteCode = null;
  for (let attempt = 0; attempt < 5 && !inviteCode; attempt++) {
    const candidate = newInviteCode();
    try {
      await db
        .prepare('INSERT INTO collab_worlds (id, name, platform, max_members, invite_code, owner_id, progress_data, progress_revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)')
        .bind(id, name, platform, 0, candidate, auth.user.id, // max_members=0 : illimité
          JSON.stringify({ checked: [] }), now, now)
        .run();
      inviteCode = candidate;
    } catch (e) {
      if (!/UNIQUE/i.test(String(e && e.message))) throw e;
      /* collision de code (rarissime) : on retire un code */
    }
  }
  if (!inviteCode) return error('INTERNAL', 500);
  await db.prepare('INSERT INTO collab_members (world_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)')
    .bind(id, auth.user.id, 'admin', now).run();
  const row = await collabMembership(db, id, auth.user.id);
  return json({ world: await collabWorldDetail(db, row) }, 201);
}

// POST /api/collab/join {code} OU {owner} (pseudo du créateur).
// Par pseudo : si le créateur a plusieurs mondes, on rejoint le plus
// récemment actif où l'on n'est pas déjà membre (places illimitées).
async function handleJoinWorld(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (rateLimited('collab-join:' + auth.user.id, 20, 10 * 60 * 1000) ||
      rateLimited('collab-join-ip:' + clientIp(request), 100, 10 * 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const { body, response } = await readJson(request, LIMIT_COLLAB);
  if (response) return response;

  let candidates = [];
  if (body.code !== undefined && body.code !== null && body.code !== '') {
    const code = normalizeInviteCode(body.code);
    if (!code) return error('NOT_FOUND', 404);
    const world = await db.prepare('SELECT * FROM collab_worlds WHERE invite_code = ?').bind(code).first();
    if (!world) return error('NOT_FOUND', 404);
    candidates = [world];
  } else if (typeof body.owner === 'string' && body.owner.trim()) {
    const owner = await db
      .prepare('SELECT * FROM users WHERE username_lower = ?')
      .bind(body.owner.trim().toLowerCase())
      .first();
    if (!owner) return error('NOT_FOUND', 404);
    const { results } = await db
      .prepare('SELECT * FROM collab_worlds WHERE owner_id = ? ORDER BY updated_at DESC, created_at DESC')
      .bind(owner.id)
      .all();
    candidates = results || [];
    if (candidates.length === 0) return error('NOT_FOUND', 404);
  } else {
    return error('NOT_FOUND', 404);
  }

  let sawAlready = false;
  for (const world of candidates) {
    const existing = await db
      .prepare('SELECT * FROM collab_members WHERE world_id = ? AND user_id = ?')
      .bind(world.id, auth.user.id)
      .first();
    if (existing) { sawAlready = true; continue; }
    // Places illimitées : aucun plafond de membres.
    const joined = await db.prepare('SELECT COUNT(*) AS c FROM collab_members WHERE user_id = ?')
      .bind(auth.user.id).first();
    if (joined && joined.c >= COLLAB_MAX_JOINED) return error('WORLD_LIMIT', 409);
    const now = Date.now();
    await db.prepare('INSERT INTO collab_members (world_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)')
      .bind(world.id, auth.user.id, 'member', now).run();
    await touchWorld(db, world.id, now);
    const row = await collabMembership(db, world.id, auth.user.id);
    return json({ world: await collabWorldDetail(db, row) });
  }
  return error('ALREADY_MEMBER', 409);
}

async function handleGetWorld(db, request, worldId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  return json({ world: await collabWorldDetail(db, row) });
}

async function handleDeleteWorld(db, request, worldId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  if (row.role !== 'admin') return error('FORBIDDEN', 403);
  await db.prepare('DELETE FROM collab_photos WHERE world_id = ?').bind(worldId).run();
  await db.prepare('DELETE FROM collab_messages WHERE world_id = ?').bind(worldId).run();
  await db.prepare('DELETE FROM collab_notes WHERE world_id = ?').bind(worldId).run();
  await db.prepare('DELETE FROM collab_members WHERE world_id = ?').bind(worldId).run();
  await db.prepare('DELETE FROM collab_worlds WHERE id = ?').bind(worldId).run();
  return json({ ok: true });
}

async function handleRegenerateCode(db, request, worldId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  if (row.role !== 'admin') return error('FORBIDDEN', 403);
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = newInviteCode();
    try {
      await db.prepare('UPDATE collab_worlds SET invite_code = ?, updated_at = ? WHERE id = ?')
        .bind(candidate, Date.now(), worldId).run();
      return json({ ok: true, inviteCode: candidate });
    } catch (e) {
      if (!/UNIQUE/i.test(String(e && e.message))) throw e;
    }
  }
  return error('INTERNAL', 500);
}

async function handleLeaveWorld(db, request, worldId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  // Le créateur ne « quitte » pas son monde : il le supprime.
  if (row.role === 'admin') return error('ADMIN_CANNOT_LEAVE', 400);
  await db.prepare('DELETE FROM collab_members WHERE world_id = ? AND user_id = ?')
    .bind(worldId, auth.user.id).run();
  await touchWorld(db, worldId, Date.now());
  return json({ ok: true });
}

async function handleKickMember(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const worldId = decodeURIComponent(match[1]);
  const targetId = decodeURIComponent(match[2]);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  if (row.role !== 'admin') return error('FORBIDDEN', 403);
  if (targetId === auth.user.id || targetId === row.owner_id) return error('CANNOT_KICK_ADMIN', 400);
  const result = await db.prepare('DELETE FROM collab_members WHERE world_id = ? AND user_id = ?')
    .bind(worldId, targetId).run();
  if (!result.meta || result.meta.changes === 0) return error('NOT_FOUND', 404);
  await touchWorld(db, worldId, Date.now());
  return json({ ok: true });
}

// PUT .../progress {checked:[ids], revision}
// Révision périmée => 409 {error:'CONFLICT', progress, progressRevision}
// avec l'état actuel, pour que le front fusionne et réessaie.
async function handlePutWorldProgress(db, request, worldId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_COLLAB);
  if (response) return response;
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const revision = parseInt(body.revision, 10);
  if (!Number.isInteger(revision)) return error('REVISION_REQUIRED', 400);
  const progress = { checked: sanitizeChecked(body.checked) };
  const now = Date.now();
  // Écriture conditionnée à la révision : si un pote a sauvegardé
  // entre-temps, changes = 0 et on renvoie son état (409).
  const result = await db
    .prepare('UPDATE collab_worlds SET progress_data = ?, progress_revision = progress_revision + 1, updated_at = ? WHERE id = ? AND progress_revision = ?')
    .bind(JSON.stringify(progress), now, worldId, revision)
    .run();
  if (!result.meta || result.meta.changes === 0) {
    const current = await db.prepare('SELECT * FROM collab_worlds WHERE id = ?').bind(worldId).first();
    return error('CONFLICT', 409, {
      progress: current ? parseProgress(current.progress_data) : { checked: [] },
      progressRevision: current ? current.progress_revision : revision,
    });
  }
  return json({ ok: true, progress, progressRevision: revision + 1 });
}

// ------------------------------------------------------------
// Notes du monde
// ------------------------------------------------------------

async function handleCreateNote(db, request, worldId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_NOTE);
  if (response) return response;
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const name = validNoteName(body.name);
  const text = typeof body.text === 'string' ? body.text : '';
  if (!name || text.length > COLLAB_NOTE_MAX_LEN) return error('INVALID_NOTE', 400);
  const count = await db.prepare('SELECT COUNT(*) AS c FROM collab_notes WHERE world_id = ?')
    .bind(worldId).first();
  if (count && count.c >= COLLAB_MAX_NOTES) return error('NOTE_LIMIT', 409);
  const id = crypto.randomUUID();
  const now = Date.now();
  await db
    .prepare('INSERT INTO collab_notes (id, world_id, name, text, author_id, author_name, updated_by, updated_by_name, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)')
    .bind(id, worldId, name, text, auth.user.id, auth.user.username, auth.user.id, auth.user.username, now, now)
    .run();
  await touchWorld(db, worldId, now);
  const note = await db.prepare('SELECT * FROM collab_notes WHERE id = ? AND world_id = ?')
    .bind(id, worldId).first();
  await attachNoteAvatars(db, note);
  return json({ note: noteToJson(note, true) }, 201);
}

async function handleGetNote(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const worldId = decodeURIComponent(match[1]);
  const noteId = decodeURIComponent(match[2]);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const note = await db.prepare('SELECT * FROM collab_notes WHERE id = ? AND world_id = ?')
    .bind(noteId, worldId).first();
  if (!note) return error('NOT_FOUND', 404);
  await attachNoteAvatars(db, note);
  return json({ note: noteToJson(note, true) });
}

// PUT .../notes/:noteId {name, text, revision} ; 409 si conflit.
async function handleUpdateNote(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const worldId = decodeURIComponent(match[1]);
  const noteId = decodeURIComponent(match[2]);
  const { body, response } = await readJson(request, LIMIT_NOTE);
  if (response) return response;
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const existing = await db.prepare('SELECT * FROM collab_notes WHERE id = ? AND world_id = ?')
    .bind(noteId, worldId).first();
  if (!existing) return error('NOT_FOUND', 404);
  let name = existing.name;
  if (body.name !== undefined) {
    name = validNoteName(body.name);
    if (!name) return error('INVALID_NOTE', 400);
  }
  let text = existing.text;
  if (body.text !== undefined) {
    if (typeof body.text !== 'string' || body.text.length > COLLAB_NOTE_MAX_LEN) {
      return error('INVALID_NOTE', 400);
    }
    text = body.text;
  }
  const revision = parseInt(body.revision, 10);
  if (!Number.isInteger(revision)) return error('REVISION_REQUIRED', 400);
  const now = Date.now();
  const result = await db
    .prepare('UPDATE collab_notes SET name = ?, text = ?, updated_by = ?, updated_by_name = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND world_id = ? AND revision = ?')
    .bind(name, text, auth.user.id, auth.user.username, now, noteId, worldId, revision)
    .run();
  if (!result.meta || result.meta.changes === 0) {
    const current = await db.prepare('SELECT * FROM collab_notes WHERE id = ? AND world_id = ?')
      .bind(noteId, worldId).first();
    if (current) await attachNoteAvatars(db, current);
    return error('CONFLICT', 409, { note: current ? noteToJson(current, true) : null });
  }
  await touchWorld(db, worldId, now);
  const note = await db.prepare('SELECT * FROM collab_notes WHERE id = ? AND world_id = ?')
    .bind(noteId, worldId).first();
  await attachNoteAvatars(db, note);
  return json({ ok: true, note: noteToJson(note, true) });
}

// Suppression d'une note : tout membre (espace collaboratif, comme
// la modification). Les messages, eux, sont auteur-ou-admin.
async function handleDeleteNote(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const worldId = decodeURIComponent(match[1]);
  const noteId = decodeURIComponent(match[2]);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const result = await db.prepare('DELETE FROM collab_notes WHERE id = ? AND world_id = ?')
    .bind(noteId, worldId).run();
  if (!result.meta || result.meta.changes === 0) return error('NOT_FOUND', 404);
  await touchWorld(db, worldId, Date.now());
  return json({ ok: true });
}

// ------------------------------------------------------------
// Discussion du monde
// ------------------------------------------------------------

function messageToJson(row, viewerId) {
  return {
    id: row.id,
    authorName: row.author_name,
    authorAvatar: validAvatar(row.author_avatar) || DEFAULT_AVATAR,
    body: row.body,
    createdAt: row.created_at,
    mine: row.author_id === viewerId,
  };
}

// GET .../messages : 200 derniers, ordre chronologique.
async function handleListMessages(db, request, worldId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const { results } = await db
    .prepare('SELECT * FROM collab_messages WHERE world_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?')
    .bind(worldId, COLLAB_MESSAGES_PAGE)
    .all();
  const messages = (results || []).slice().reverse();
  const avatars = await avatarMap(db, messages.map((m) => m.author_id));
  for (const m of messages) m.author_avatar = avatars.get(m.author_id) || DEFAULT_AVATAR;
  return json({ messages: messages.map((m) => messageToJson(m, auth.user.id)) });
}

async function handlePostMessage(db, request, worldId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (rateLimited('collab-msg:' + auth.user.id, 15, 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const { body, response } = await readJson(request, LIMIT_COLLAB);
  if (response) return response;
  const text = typeof body.body === 'string'
    ? body.body.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    : '';
  if (!text) return error('INVALID_MESSAGE', 400);
  if (text.length > COLLAB_MSG_MAX_LEN) return error('MESSAGE_TOO_LONG', 400);
  if (/(.)\1{20,}/.test(text)) return error('MESSAGE_SPAM', 400);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const id = crypto.randomUUID();
  const now = Date.now();
  await db
    .prepare('INSERT INTO collab_messages (id, world_id, author_id, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, worldId, auth.user.id, auth.user.username, text, now)
    .run();
  // Plafond : seuls les 500 derniers messages du monde sont conservés.
  await db
    .prepare('DELETE FROM collab_messages WHERE world_id = ? AND id IN (SELECT id FROM collab_messages WHERE world_id = ? ORDER BY created_at DESC, rowid DESC LIMIT -1 OFFSET ?)')
    .bind(worldId, worldId, COLLAB_MESSAGES_KEPT)
    .run();
  await touchWorld(db, worldId, now);
  const msg = await db.prepare('SELECT * FROM collab_messages WHERE id = ?').bind(id).first();
  if (msg) msg.author_avatar = await avatarForUser(db, auth.user.id);
  return json({ message: messageToJson(msg, auth.user.id) }, 201);
}

// DELETE .../messages/:messageId : auteur ou admin du monde.
async function handleDeleteMessage(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const worldId = decodeURIComponent(match[1]);
  const messageId = decodeURIComponent(match[2]);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const msg = await db.prepare('SELECT * FROM collab_messages WHERE id = ? AND world_id = ?')
    .bind(messageId, worldId).first();
  if (!msg) return error('NOT_FOUND', 404);
  if (msg.author_id !== auth.user.id && row.role !== 'admin') return error('FORBIDDEN', 403);
  await db.prepare('DELETE FROM collab_messages WHERE id = ?').bind(messageId).run();
  return json({ ok: true });
}


// ------------------------------------------------------------
// Photos du monde (galerie du groupe)
// Stockées en base64 dans collab_photos (migration 0002).
// Seuls les membres voient les photos ; suppression par l'auteur
// ou l'admin du monde. Limites affichées dans l'interface :
// 400 Ko max par photo compressée, 60 photos / 20 Mo par monde.
// ------------------------------------------------------------

function photoToJson(row, viewerId) {
  return {
    id: row.id,
    authorName: row.author_name,
    authorAvatar: validAvatar(row.author_avatar) || DEFAULT_AVATAR,
    caption: row.caption || '',
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
    mine: row.author_id === viewerId,
  };
}

// Valide une data URL image (jpeg/png/webp) et renvoie
// {mime, base64, bytes} ou {error}.
function parsePhotoDataUrl(raw) {
  if (typeof raw !== 'string') return { error: 'INVALID_PHOTO' };
  const m = raw.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return { error: 'INVALID_PHOTO' };
  const base64 = m[2];
  const bytes = Math.floor(base64.length * 3 / 4);
  if (bytes > COLLAB_PHOTO_MAX_BYTES) return { error: 'PHOTO_TOO_LARGE' };
  // Signature réelle du fichier (pas seulement le type annoncé).
  let head;
  try { head = atob(base64.slice(0, 24)); } catch { return { error: 'INVALID_PHOTO' }; }
  const b = [...head].map((c) => c.charCodeAt(0));
  const isJpeg = b[0] === 0xff && b[1] === 0xd8;
  const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const isWebp = head.slice(0, 4) === 'RIFF' && head.slice(8, 12) === 'WEBP';
  if ((m[1] === 'image/jpeg' && !isJpeg) ||
      (m[1] === 'image/png' && !isPng) ||
      (m[1] === 'image/webp' && !isWebp)) return { error: 'INVALID_PHOTO' };
  return { mime: m[1], base64, bytes };
}

async function handleListPhotos(db, request, worldId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const { results } = await db
    .prepare('SELECT id, world_id, author_id, author_name, caption, mime, size_bytes, created_at FROM collab_photos WHERE world_id = ? ORDER BY created_at DESC')
    .bind(worldId).all();
  const photos = results || [];
  const avatars = await avatarMap(db, photos.map((ph) => ph.author_id));
  for (const ph of photos) ph.author_avatar = avatars.get(ph.author_id) || DEFAULT_AVATAR;
  return json({
    photos: photos.map((ph) => photoToJson(ph, auth.user.id)),
    quota: {
      count: photos.length, maxCount: COLLAB_PHOTOS_MAX,
      bytes: photos.reduce((n, ph) => n + (ph.size_bytes || 0), 0),
      maxBytes: COLLAB_PHOTOS_MAX_BYTES, maxPhotoBytes: COLLAB_PHOTO_MAX_BYTES,
    },
  });
}

// GET .../photos/:photoId : l'image elle-même (membres seulement).
async function handleGetPhoto(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const worldId = decodeURIComponent(match[1]);
  const photoId = decodeURIComponent(match[2]);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const photo = await db.prepare('SELECT * FROM collab_photos WHERE id = ? AND world_id = ?')
    .bind(photoId, worldId).first();
  if (!photo) return error('NOT_FOUND', 404);
  const bin = atob(photo.data_base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, {
    headers: {
      'Content-Type': photo.mime,
      'Cache-Control': 'private, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function handlePostPhoto(db, request, worldId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (rateLimited('collab-photo:' + auth.user.id, 30, 60 * 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const { body, response } = await readJson(request, LIMIT_PHOTO);
  if (response) return response;
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const parsed = parsePhotoDataUrl(body.image);
  if (parsed.error) return error(parsed.error, parsed.error === 'PHOTO_TOO_LARGE' ? 413 : 400);
  const caption = typeof body.caption === 'string'
    ? body.caption.replace(/\s+/g, ' ').trim().slice(0, COLLAB_PHOTO_CAPTION_MAX) : '';
  const usage = await db
    .prepare('SELECT COUNT(*) AS c, COALESCE(SUM(size_bytes), 0) AS total FROM collab_photos WHERE world_id = ?')
    .bind(worldId).first();
  if (usage && usage.c >= COLLAB_PHOTOS_MAX) return error('PHOTO_LIMIT', 409);
  if (usage && usage.total + parsed.bytes > COLLAB_PHOTOS_MAX_BYTES) return error('PHOTO_QUOTA', 409);
  const id = crypto.randomUUID();
  const now = Date.now();
  await db
    .prepare('INSERT INTO collab_photos (id, world_id, author_id, author_name, caption, mime, data_base64, size_bytes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, worldId, auth.user.id, auth.user.username, caption, parsed.mime, parsed.base64, parsed.bytes, now)
    .run();
  await touchWorld(db, worldId, now);
  const photo = await db.prepare('SELECT id, world_id, author_id, author_name, caption, mime, size_bytes, created_at FROM collab_photos WHERE id = ? AND world_id = ?')
    .bind(id, worldId).first();
  if (photo) photo.author_avatar = await avatarForUser(db, auth.user.id);
  return json({ photo: photoToJson(photo, auth.user.id) }, 201);
}

// DELETE .../photos/:photoId : auteur ou admin du monde.
async function handleDeletePhoto(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const worldId = decodeURIComponent(match[1]);
  const photoId = decodeURIComponent(match[2]);
  const row = await collabMembership(db, worldId, auth.user.id);
  if (!row) return error('NOT_FOUND', 404);
  const photo = await db.prepare('SELECT * FROM collab_photos WHERE id = ? AND world_id = ?')
    .bind(photoId, worldId).first();
  if (!photo) return error('NOT_FOUND', 404);
  if (photo.author_id !== auth.user.id && row.role !== 'admin') return error('FORBIDDEN', 403);
  await db.prepare('DELETE FROM collab_photos WHERE id = ?').bind(photoId).run();
  await touchWorld(db, worldId, Date.now());
  return json({ ok: true });
}

// ------------------------------------------------------------
// Routeur principal (appelé par [[path]].js)
// ------------------------------------------------------------

const ROUTES = [
  { method: 'POST', pattern: /^\/api\/register$/, handler: handleRegister },
  { method: 'POST', pattern: /^\/api\/login$/, handler: handleLogin },
  { method: 'POST', pattern: /^\/api\/logout$/, handler: handleLogout },
  { method: 'GET', pattern: /^\/api\/me$/, handler: handleMe },
  { method: 'PUT', pattern: /^\/api\/avatar$/, handler: handleUpdateAvatar },
  { method: 'GET', pattern: /^\/api\/state$/, handler: handleGetState },
  { method: 'PUT', pattern: /^\/api\/state$/, handler: handlePutState },
  { method: 'POST', pattern: /^\/api\/change-pin$/, handler: handleChangePin },
  { method: 'POST', pattern: /^\/api\/delete-account$/, handler: handleDeleteAccount },
  { method: 'GET', pattern: /^\/api\/auth\/discord\/start$/, handler: handleDiscordStart },
  { method: 'GET', pattern: /^\/api\/auth\/discord\/callback$/, handler: handleDiscordCallback },
  { method: 'GET', pattern: /^\/api\/reviews$/, handler: handleListReviews },
  { method: 'POST', pattern: /^\/api\/reviews$/, handler: handleUpsertReview },
  { method: 'PUT', pattern: /^\/api\/reviews$/, handler: handleUpsertReview },
  { method: 'DELETE', pattern: /^\/api\/reviews$/, handler: handleDeleteReview },
  { method: 'DELETE', pattern: /^\/api\/reviews\/([\w-]{1,64})$/, handler: handleDeleteReview },
  { method: 'POST', pattern: /^\/api\/reviews\/([\w-]{1,64})\/report$/, handler: handleReportReview },
  { method: 'POST', pattern: /^\/api\/reviews\/([\w-]{1,64})\/restore$/, handler: handleRestoreReview },
  { method: 'GET', pattern: /^\/api\/collab\/worlds$/, handler: handleListWorlds },
  { method: 'POST', pattern: /^\/api\/collab\/worlds$/, handler: handleCreateWorld },
  { method: 'POST', pattern: /^\/api\/collab\/join$/, handler: handleJoinWorld },
  { method: 'GET', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})$/, handler: handleGetWorld },
  { method: 'DELETE', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})$/, handler: handleDeleteWorld },
  { method: 'POST', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/regenerate-code$/, handler: handleRegenerateCode },
  { method: 'POST', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/leave$/, handler: handleLeaveWorld },
  { method: 'DELETE', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/members\/([\w-]{1,64})$/, handler: handleKickMember },
  { method: 'PUT', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/progress$/, handler: handlePutWorldProgress },
  { method: 'POST', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/notes$/, handler: handleCreateNote },
  { method: 'GET', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/notes\/([\w-]{1,64})$/, handler: handleGetNote },
  { method: 'PUT', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/notes\/([\w-]{1,64})$/, handler: handleUpdateNote },
  { method: 'DELETE', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/notes\/([\w-]{1,64})$/, handler: handleDeleteNote },
  { method: 'GET', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/messages$/, handler: handleListMessages },
  { method: 'POST', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/messages$/, handler: handlePostMessage },
  { method: 'DELETE', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/messages\/([\w-]{1,64})$/, handler: handleDeleteMessage },
  { method: 'GET', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/photos$/, handler: handleListPhotos },
  { method: 'POST', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/photos$/, handler: handlePostPhoto },
  { method: 'GET', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/photos\/([\w-]{1,64})$/, handler: handleGetPhoto },
  { method: 'DELETE', pattern: /^\/api\/collab\/worlds\/([\w-]{1,64})\/photos\/([\w-]{1,64})$/, handler: handleDeletePhoto },
];

export async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
  if (!env || !env.DB) return error('DB_NOT_CONFIGURED', 500);

  const pathMatches = ROUTES.filter((r) => r.pattern.test(path));
  if (pathMatches.length === 0) return error('NOT_FOUND', 404);
  const route = pathMatches.find((r) => r.method === request.method);
  if (!route) {
    return json(
      { error: 'METHOD_NOT_ALLOWED' },
      405,
      { Allow: pathMatches.map((r) => r.method).join(', ') },
    );
  }
  try {
    const match = path.match(route.pattern);
    return await route.handler(
      env.DB, request,
      match && match[1] ? decodeURIComponent(match[1]) : undefined,
      env, ctx, match,
    );
  } catch (e) {
    console.error('API error:', e);
    return error('INTERNAL', 500);
  }
}
