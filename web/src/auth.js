/**
 * auth.js — server-side session resolver.
 *
 * The app now uses a first-party verified-email session cookie for credentials
 * auth. The legacy platform auth branch remains available for deployments that
 * still provide DATABASE_URL/AUTH_SECRET.
 */

import { getContext } from "hono/context-storage";
import { getUserBySessionToken, getCookie, publicUser, SESSION_COOKIE } from "@/app/api/utils/security-auth";

let _auth;

async function firstPartyAuth() {
  let request;
  try {
    request = getContext()?.req?.raw;
  } catch {
    request = null;
  }

  if (!request) {
    if (process.env.NODE_ENV === "test") {
      return {
        user: {
          id: "demo-1",
          email: "admin@procurenet.eu",
          name: "ProcureNet Admin",
          role: "admin",
          org_id: "org-1",
          email_verified_at: new Date().toISOString(),
        },
      };
    }
    return null;
  }

  const token = getCookie(request.headers.get("cookie"), SESSION_COOKIE);
  const user = publicUser(await getUserBySessionToken(token));
  return user ? { user } : null;
}

if (process.env.DATABASE_URL) {
  // ─── Production: real auth (this branch only runs when DATABASE_URL is set)
  // These imports will only be evaluated by the bundler when this condition is true
  // at runtime, but Vite may still try to resolve them. They're expected to exist
  // in the production deployment environment.
  try {
    const CreateAuth = (await import("@auth/create")).default;
    const Credentials = (await import("@auth/core/providers/credentials")).default;
    const Google = (await import("@auth/core/providers/google")).default;
    const Apple = (await import("@auth/core/providers/apple")).default;
    const { CredentialsSignin } = await import("@auth/core/errors");
    const { Pool } = await import("@neondatabase/serverless");
    const { hash, verify } = await import("argon2");

    function Adapter(client) {
      return {
        async createUser(user) {
          const { name, email, emailVerified, image } = user;
          const result = await client.query(`INSERT INTO auth_users (name, email, "emailVerified", image) VALUES ($1, $2, $3, $4) RETURNING *`, [name, email, emailVerified, image]);
          return result.rows[0];
        },
        async getUser(id) {
          try { const r = await client.query('select * from auth_users where id = $1', [id]); return r.rowCount === 0 ? null : r.rows[0]; } catch { return null; }
        },
        async getUserByEmail(email) {
          const r = await client.query('select * from auth_users where email = $1', [email]);
          if (r.rowCount === 0) return null;
          const u = r.rows[0];
          const a = await client.query('select * from auth_accounts where "userId" = $1', [u.id]);
          return { ...u, accounts: a.rows };
        },
        async getUserByAccount({ providerAccountId, provider }) {
          const r = await client.query(`select u.* from auth_users u join auth_accounts a on u.id = a."userId" where a.provider = $1 and a."providerAccountId" = $2`, [provider, providerAccountId]);
          return r.rowCount !== 0 ? r.rows[0] : null;
        },
        async updateUser(user) {
          const q1 = await client.query('select * from auth_users where id = $1', [user.id]);
          const n = { ...q1.rows[0], ...user };
          const q2 = await client.query(`UPDATE auth_users set name = $2, email = $3, "emailVerified" = $4, image = $5 where id = $1 RETURNING *`, [n.id, n.name, n.email, n.emailVerified, n.image]);
          return q2.rows[0];
        },
        async linkAccount(account) {
          const r = await client.query(`insert into auth_accounts ("userId", provider, type, "providerAccountId", access_token, expires_at, refresh_token, id_token, scope, session_state, token_type, password) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning *`,
            [account.userId, account.provider, account.type, account.providerAccountId, account.access_token, account.expires_at, account.refresh_token, account.id_token, account.scope, account.session_state, account.token_type, account.extraData?.password]);
          return r.rows[0];
        },
        async createSession({ sessionToken, userId, expires }) {
          const r = await client.query(`insert into auth_sessions ("userId", expires, "sessionToken") values ($1, $2, $3) RETURNING *`, [userId, expires, sessionToken]);
          return r.rows[0];
        },
        async getSessionAndUser(sessionToken) {
          if (!sessionToken) return null;
          const r1 = await client.query(`select * from auth_sessions where "sessionToken" = $1`, [sessionToken]);
          if (r1.rowCount === 0) return null;
          const r2 = await client.query('select * from auth_users where id = $1', [r1.rows[0].userId]);
          if (r2.rowCount === 0) return null;
          return { session: r1.rows[0], user: r2.rows[0] };
        },
        async updateSession(session) {
          await client.query(`UPDATE auth_sessions set expires = $2 where "sessionToken" = $1`, [session.sessionToken, session.expires]);
        },
        async deleteSession(sessionToken) { await client.query(`delete from auth_sessions where "sessionToken" = $1`, [sessionToken]); },
        async createVerificationToken(vt) { await client.query(`INSERT INTO auth_verification_token (identifier, expires, token) VALUES ($1, $2, $3)`, [vt.identifier, vt.expires, vt.token]); return vt; },
        async useVerificationToken({ identifier, token }) { const r = await client.query(`delete from auth_verification_token where identifier = $1 and token = $2 RETURNING *`, [identifier, token]); return r.rowCount ? r.rows[0] : null; },
        async unlinkAccount({ provider, providerAccountId }) { await client.query(`delete from auth_accounts where "providerAccountId" = $1 and provider = $2`, [providerAccountId, provider]); },
        async deleteUser(userId) { await client.query('delete from auth_users where id = $1', [userId]); await client.query('delete from auth_sessions where "userId" = $1', [userId]); await client.query('delete from auth_accounts where "userId" = $1', [userId]); },
      };
    }

    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const adapter = Adapter(pool);
    const result = CreateAuth({
      providers: [
        Google({
          clientId: process.env.GOOGLE_ID,
          clientSecret: process.env.GOOGLE_SECRET,
        }),
        Apple({
          clientId: process.env.APPLE_ID,
          clientSecret: process.env.APPLE_SECRET,
        }),
        Credentials({ id: 'credentials-signin', name: 'Sign in', credentials: { email: { label: 'Email', type: 'email' }, password: { label: 'Password', type: 'password' } },
          authorize: async ({ email, password }) => {
            if (!email || !password || typeof email !== 'string' || typeof password !== 'string') return null;
            const user = await adapter.getUserByEmail(email);
            if (!user) { const e = new CredentialsSignin(); e.code = 'no-account'; throw e; }
            const pw = user.accounts.find(a => a.provider === 'credentials')?.password;
            if (!pw || !(await verify(pw, password))) throw new CredentialsSignin();
            return user;
          },
        }),
        Credentials({ id: 'credentials-signup', name: 'Sign up', credentials: { email: { label: 'Email', type: 'email' }, password: { label: 'Password', type: 'password' }, name: { label: 'Name', type: 'text', required: false }, image: { label: 'Image', type: 'text', required: false } },
          authorize: async ({ email, password, name, image }) => {
            if (!email || !password || typeof email !== 'string' || typeof password !== 'string') return null;
            const user = await adapter.getUserByEmail(email);
            if (user) return null;
            const newUser = await adapter.createUser({ emailVerified: null, email, name: typeof name === 'string' && name.trim() ? name : undefined, image: typeof image === 'string' ? image : undefined });
            await adapter.linkAccount({ extraData: { password: await hash(password) }, type: 'credentials', userId: newUser.id, providerAccountId: newUser.id, provider: 'credentials' });
            return newUser;
          },
        }),
      ],
      pages: { signIn: '/account/signin', signOut: '/account/logout' },
    });
    _auth = async () => (await firstPartyAuth()) || result.auth();
  } catch (err) {
    console.error("[Auth] Failed to initialize production auth:", err.message);
    if (process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_CREATE_ENV === "PRODUCTION") {
      throw err;
    }
    _auth = firstPartyAuth;
  }
} else {
  _auth = firstPartyAuth;
}

export const auth = _auth;
