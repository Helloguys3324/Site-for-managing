import sql from "@/app/api/utils/sql";
import {
  ADMIN_EMAIL,
  normalizeEmail,
  sendVerificationEmail,
  storeVerificationToken,
} from "@/app/api/utils/security-auth";

export async function POST(request) {
  try {
    const { email: rawEmail } = await request.json();
    const email = normalizeEmail(rawEmail);
    if (!email || email === ADMIN_EMAIL) {
      return Response.json({ error: "Valid email is required" }, { status: 400 });
    }

    const users = await sql`SELECT id, email_verified_at FROM auth_users WHERE email = ${email}`;
    if (!users.length) return Response.json({ error: "Account not found" }, { status: 404 });
    if (users[0].email_verified_at) return Response.json({ success: true, alreadyVerified: true });

    await sql`UPDATE auth_users SET verification_sent_at = datetime('now') WHERE email = ${email}`;
    const { token } = await storeVerificationToken(email);
    const verificationUrl = await sendVerificationEmail({ request, email, token });

    return Response.json({
      success: true,
      devVerificationUrl:
        process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_CREATE_ENV === "PRODUCTION"
          ? undefined
          : verificationUrl,
    });
  } catch (err) {
    console.error("POST /api/security/resend-verification error:", err);
    return Response.json({ error: "Unable to resend verification email" }, { status: 500 });
  }
}
