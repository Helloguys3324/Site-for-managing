import sql from "@/app/api/utils/sql";
import { userFromRequest, publicUser } from "@/app/api/utils/security-auth";

export async function GET(request) {
  try {
    const user = await userFromRequest(request);
    if (!user || !user.org_id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Only procurement_officer and admin can see members
    if (!["admin", "procurement_officer"].includes(user.role)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const members = await sql`
      SELECT id, email, name, role, image, email_verified_at
      FROM auth_users
      WHERE org_id = ${user.org_id}
      ORDER BY name ASC, email ASC
    `;

    return Response.json(members.map(publicUser));
  } catch (err) {
    console.error("Failed to fetch members:", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
