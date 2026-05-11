import sql from "@/app/api/utils/sql";
import { createSession, publicUser } from "@/app/api/utils/security-auth";

export async function POST(request) {
  try {
    const { token } = await request.json();
    if (!token) return Response.json({ error: "Verification token is required" }, { status: 400 });

    const rows = await sql`
      SELECT * FROM auth_verification_tokens
      WHERE token = ${token}
        AND expires > datetime('now')
    `;
    const verification = rows[0];
    if (!verification) {
      return Response.json({ error: "Verification link is invalid or expired" }, { status: 400 });
    }

    await sql`
      UPDATE auth_users
      SET email_verified_at = datetime('now')
      WHERE email = ${verification.identifier}
    `;
    await sql`DELETE FROM auth_verification_tokens WHERE token = ${token}`;

    const users = await sql`SELECT * FROM auth_users WHERE email = ${verification.identifier}`;
    const user = users[0];
    if (!user) {
      return Response.json({ error: "Account not found" }, { status: 404 });
    }

    const session = await createSession(user.id, request);
    const redirectTo = user.org_id ? "/dashboard" : "/onboarding";

    return Response.json(
      { success: true, email: verification.identifier, user: publicUser(user), redirectTo },
      { headers: { "Set-Cookie": session.cookie } },
    );
  } catch (err) {
    console.error("POST /api/security/verify-email error:", err);
    return Response.json({ error: "Unable to verify email" }, { status: 500 });
  }
}
