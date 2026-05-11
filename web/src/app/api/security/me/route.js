import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { verifyPassword, hashPassword, validatePasswordPolicy } from "@/app/api/utils/security-auth";

export async function GET() {
  const session = await auth();
  if (!session?.user) return Response.json({ user: null });

  // Enrich session user with organization name
  if (session.user.org_id) {
    const rows = await sql`SELECT name FROM organizations WHERE id = ${session.user.org_id}`;
    if (rows[0]) session.user.org_name = rows[0].name;
  }

  return Response.json({ user: session.user });
}

export async function PATCH(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  // Password change
  if (body.currentPassword !== undefined || body.newPassword !== undefined) {
    const { currentPassword, newPassword } = body;
    if (!currentPassword || !newPassword) {
      return Response.json({ error: "Current and new password are required" }, { status: 400 });
    }

    const policyError = validatePasswordPolicy(newPassword, { allowAdminPassword: false });
    if (policyError) {
      return Response.json({ error: policyError }, { status: 400 });
    }

    const rows = await sql`SELECT password_hash FROM auth_users WHERE id = ${session.user.id}`;
    const user = rows[0];
    if (!user?.password_hash || !verifyPassword(currentPassword, user.password_hash)) {
      return Response.json({ error: "Current password is incorrect" }, { status: 400 });
    }

    await sql`UPDATE auth_users SET password_hash = ${hashPassword(newPassword)} WHERE id = ${session.user.id}`;
    return Response.json({ success: true });
  }

  // Name update
  const { name } = body;
  if (typeof name !== "string") {
    return Response.json({ error: "Invalid name" }, { status: 400 });
  }

  await sql`
    UPDATE auth_users
    SET name = ${name}
    WHERE id = ${session.user.id}
  `;

  return Response.json({ success: true, name });
}
