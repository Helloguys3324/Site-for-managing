import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import sql from "./sql";

export const ADMIN_EMAIL = "admin@procurenet.eu";
export const ADMIN_PASSWORD = "12345678";
export const DEMO_PASSWORD = "12345678";
export const SESSION_COOKIE = "pn_session";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function validatePasswordPolicy(password, { allowAdminPassword = false } = {}) {
  if (!password) return "Password is required";
  if (allowAdminPassword && password === ADMIN_PASSWORD) return null;
  if (password.length < 10) return "Password must be at least 10 characters";
  if (!/[a-z]/.test(password)) return "Password must contain a lowercase letter";
  if (!/[A-Z]/.test(password)) return "Password must contain an uppercase letter";
  if (!/[0-9]/.test(password)) return "Password must contain a number";
  if (!/[^A-Za-z0-9]/.test(password)) return "Password must contain a symbol";
  return null;
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.startsWith("scrypt:")) return false;
  const [, salt, hash] = storedHash.split(":");
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function getCookie(cookieHeader, name) {
  const cookies = String(cookieHeader || "")
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);
  for (const cookie of cookies) {
    const index = cookie.indexOf("=");
    if (index === -1) continue;
    if (cookie.slice(0, index) === name) return decodeURIComponent(cookie.slice(index + 1));
  }
  return null;
}

export function serializeSessionCookie(token, request) {
  const secure = new URL(request.url).protocol === "https:";
  return [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
    secure ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function ensureAdminAccount() {
  const email = ADMIN_EMAIL;
  const existing = await sql`SELECT * FROM auth_users WHERE email = ${email}`;
  const passwordHash = hashPassword(ADMIN_PASSWORD);
  const now = new Date().toISOString();

  if (!existing.length) {
    const rows = await sql`
      INSERT INTO auth_users (id, email, name, role, org_id, password_hash, email_verified_at, image)
      VALUES ('demo-1', ${email}, 'ProcureNet Admin', 'admin', 'org-1', ${passwordHash}, ${now}, 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin')
      RETURNING *
    `;
    return rows[0];
  }

  await sql`
    UPDATE auth_users
    SET role = 'admin',
        org_id = COALESCE(org_id, 'org-1'),
        password_hash = ${passwordHash},
        email_verified_at = COALESCE(email_verified_at, ${now})
    WHERE email = ${email}
  `;
  return (await sql`SELECT * FROM auth_users WHERE email = ${email}`)[0];
}

export async function ensureDemoAccountCredentials() {
  const passwordHash = hashPassword(DEMO_PASSWORD);
  const now = new Date().toISOString();
  await sql`
    UPDATE auth_users
    SET password_hash = COALESCE(password_hash, ${passwordHash}),
        email_verified_at = COALESCE(email_verified_at, ${now})
    WHERE email <> ${ADMIN_EMAIL}
      AND email IN (
        'officer@procurenet.eu',
        'supplier@techvista.com',
        'evaluator@health.eu',
        'auditor@state.gov',
        'manager@procurenet.eu'
      )
  `;
}

export async function createSession(userId, request) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000).toISOString();
  await sql`
    INSERT INTO auth_sessions (sessionToken, userId, expires)
    VALUES (${token}, ${userId}, ${expires})
  `;
  return {
    token,
    cookie: serializeSessionCookie(token, request),
    expires,
  };
}

export async function deleteSession(cookieHeader) {
  const token = getCookie(cookieHeader, SESSION_COOKIE);
  if (token) {
    await sql`DELETE FROM auth_sessions WHERE sessionToken = ${token}`;
  }
}

export async function getUserBySessionToken(token) {
  if (!token) return null;
  const rows = await sql`
    SELECT u.*
    FROM auth_sessions s
    JOIN auth_users u ON u.id = s.userId
    WHERE s.sessionToken = ${token}
      AND s.expires > datetime('now')
  `;
  const user = rows[0] || null;
  if (!user) return null;
  if (user.email !== ADMIN_EMAIL && !user.email_verified_at) return null;
  return user;
}

export async function userFromRequest(request) {
  return getUserBySessionToken(getCookie(request.headers.get("cookie"), SESSION_COOKIE));
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    org_id: user.org_id,
    image: user.image,
    email_verified_at: user.email_verified_at,
    isVerified: user.email === ADMIN_EMAIL || Boolean(user.email_verified_at),
    isAdmin: user.role === "admin",
  };
}

export function makeVerificationToken() {
  return randomBytes(32).toString("base64url");
}

export async function storeVerificationToken(email) {
  const token = makeVerificationToken();
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString();
  await sql`DELETE FROM auth_verification_tokens WHERE identifier = ${email}`;
  await sql`
    INSERT INTO auth_verification_tokens (identifier, token, expires)
    VALUES (${email}, ${token}, ${expires})
  `;
  return { token, expires };
}

export function getBaseUrl(request) {
  const envUrl = process.env.APP_URL || process.env.AUTH_URL;
  if (envUrl) return envUrl.replace(/\/$/, "");
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function sendVerificationEmail({ request, email, token }) {
  const verificationUrl = `${getBaseUrl(request)}/account/verify-email?token=${encodeURIComponent(token)}`;
  const subject = "Verify your ProcureNet account";
  const text = `Confirm your ProcureNet account by opening this secure link: ${verificationUrl}`;

  if (process.env.RESEND_API_KEY) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "ProcureNet <onboarding@resend.dev>",
        to: [email],
        subject,
        text,
        html: `<p>Confirm your ProcureNet account.</p><p><a href="${verificationUrl}">Verify email</a></p>`,
      }),
    });
    if (!response.ok) {
      throw new Error(`Email provider rejected verification email: ${response.status}`);
    }
  } else {
    console.info(`[Email verification] ${email}: ${verificationUrl}`);
  }

  return verificationUrl;
}

export function challengeHash(value) {
  return createHash("sha256").update(String(value)).digest("hex");
}

export function makeQrSvg(code, seed) {
  const cells = 13;
  const size = 156;
  const cell = size / cells;
  const digest = createHash("sha256").update(`${seed}:${code}`).digest("hex");
  const rects = [];
  for (let y = 0; y < cells; y += 1) {
    for (let x = 0; x < cells; x += 1) {
      const finder =
        (x < 4 && y < 4) ||
        (x > cells - 5 && y < 4) ||
        (x < 4 && y > cells - 5);
      const bit = Number.parseInt(digest[(x + y * cells) % digest.length], 16) % 2 === 0;
      if (finder || bit) {
        rects.push(`<rect x="${x * cell}" y="${y * cell}" width="${cell - 1}" height="${cell - 1}" rx="1" />`);
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" rx="10" fill="#f8fafc"/>
    <g fill="#0f172a">${rects.join("")}</g>
    <rect x="38" y="64" width="80" height="28" rx="6" fill="#f8fafc"/>
    <text x="78" y="83" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="16" font-weight="700" fill="#0f172a">${code}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
