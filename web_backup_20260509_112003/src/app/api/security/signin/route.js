import sql from "@/app/api/utils/sql";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  createSession,
  ensureAdminAccount,
  ensureDemoAccountCredentials,
  normalizeEmail,
  publicUser,
  verifyPassword,
} from "@/app/api/utils/security-auth";

export async function POST(request) {
  try {
    await ensureDemoAccountCredentials();

    const { email: rawEmail, password, scope } = await request.json();
    const email = normalizeEmail(rawEmail);
    const loginScope = scope === "admin" ? "admin" : "user";

    if (!email || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }

    if (email === ADMIN_EMAIL) {
      if (loginScope !== "admin") {
        return Response.json(
          {
            error: "Use the administrator sign-in page for this account",
            code: "ADMIN_LOGIN_REQUIRED",
          },
          { status: 403 },
        );
      }

      const admin = await ensureAdminAccount();
      if (password !== ADMIN_PASSWORD) {
        return Response.json({ error: "Invalid email or password" }, { status: 401 });
      }
      const session = await createSession(admin.id, request);
      return Response.json(
        { user: publicUser(admin), redirectTo: "/dashboard" },
        { headers: { "Set-Cookie": session.cookie } },
      );
    }

    const users = await sql`SELECT * FROM auth_users WHERE email = ${email}`;
    const user = users[0];
    if (!user || !verifyPassword(password, user.password_hash)) {
      return Response.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (loginScope === "admin" && user.role !== "admin") {
      return Response.json(
        {
          error: "This account does not have administrator access",
          code: "ADMIN_ACCESS_REQUIRED",
        },
        { status: 403 },
      );
    }

    if (!user.email_verified_at) {
      return Response.json(
        {
          error: "Email verification required",
          code: "EMAIL_NOT_VERIFIED",
          email,
        },
        { status: 403 },
      );
    }

    const session = await createSession(user.id, request);
    return Response.json(
      { user: publicUser(user), redirectTo: user.org_id ? "/dashboard" : "/onboarding" },
      { headers: { "Set-Cookie": session.cookie } },
    );
  } catch (err) {
    console.error("POST /api/security/signin error:", err);
    return Response.json({ error: "Unable to sign in" }, { status: 500 });
  }
}
