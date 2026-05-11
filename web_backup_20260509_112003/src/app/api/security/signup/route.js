import sql from "@/app/api/utils/sql";
import {
  ADMIN_EMAIL,
  challengeHash,
  hashPassword,
  normalizeEmail,
  sendVerificationEmail,
  storeVerificationToken,
  validatePasswordPolicy,
} from "@/app/api/utils/security-auth";

const ALLOWED_ROLES = new Set(["bidder", "procurement_officer", "evaluator", "auditor"]);

async function verifyBotChallenge(challengeId, answer) {
  if (!challengeId || !answer) return false;
  const rows = await sql`
    SELECT * FROM auth_bot_challenges
    WHERE id = ${challengeId}
      AND expires > datetime('now')
      AND used_at IS NULL
  `;
  const challenge = rows[0];
  if (!challenge) return false;
  await sql`UPDATE auth_bot_challenges SET attempts = attempts + 1 WHERE id = ${challengeId}`;
  if (challenge.attempts >= 5) return false;
  const passed = challenge.answer_hash === challengeHash(String(answer).trim());
  if (passed) {
    await sql`UPDATE auth_bot_challenges SET used_at = datetime('now') WHERE id = ${challengeId}`;
  }
  return passed;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const email = normalizeEmail(body.email);
    const password = String(body.password || "");
    const role = ALLOWED_ROLES.has(body.role) ? body.role : "bidder";
    const name = String(body.name || "").trim() || email.split("@")[0];

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "Valid email is required" }, { status: 400 });
    }
    if (email === ADMIN_EMAIL) {
      return Response.json({ error: "This admin account is managed separately" }, { status: 409 });
    }
    const passwordError = validatePasswordPolicy(password);
    if (passwordError) return Response.json({ error: passwordError }, { status: 400 });
    if (!(await verifyBotChallenge(body.challengeId, body.challengeAnswer))) {
      return Response.json({ error: "Security QR code check failed" }, { status: 400 });
    }

    const existing = await sql`SELECT id, email_verified_at FROM auth_users WHERE email = ${email}`;
    if (existing.length && existing[0].email_verified_at) {
      return Response.json({ error: "This email is already registered" }, { status: 409 });
    }

    const passwordHash = hashPassword(password);
    if (existing.length) {
      await sql`
        UPDATE auth_users
        SET name = ${name}, role = ${role}, password_hash = ${passwordHash}, verification_sent_at = datetime('now')
        WHERE email = ${email}
      `;
    } else {
      await sql`
        INSERT INTO auth_users (email, name, role, password_hash, verification_sent_at)
        VALUES (${email}, ${name}, ${role}, ${passwordHash}, datetime('now'))
      `;
    }

    const { token } = await storeVerificationToken(email);
    const verificationUrl = await sendVerificationEmail({ request, email, token });

    return Response.json({
      success: true,
      message: "Verification link sent. Confirm your email before signing in.",
      devVerificationUrl:
        process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_CREATE_ENV === "PRODUCTION"
          ? undefined
          : verificationUrl,
    });
  } catch (err) {
    console.error("POST /api/security/signup error:", err);
    return Response.json({ error: "Unable to create account" }, { status: 500 });
  }
}
