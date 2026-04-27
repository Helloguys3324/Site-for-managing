import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function POST(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();
    const { orgName, orgType, fiscalId, role } = body;

    if (!orgName || !orgType || !fiscalId || !role) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // 1. Create Organization
    const orgResult = await sql`
      INSERT INTO organizations (name, type, fiscal_id)
      VALUES (${orgName}, ${orgType}, ${fiscalId})
      ON CONFLICT (fiscal_id) DO UPDATE SET name = EXCLUDED.name
      RETURNING id
    `;
    const orgId = orgResult[0].id;

    // 2. Update User with orgId and role
    await sql`
      UPDATE auth_users
      SET org_id = ${orgId}, role = ${role}
      WHERE id = ${userId}
    `;

    // 3. Audit log
    await sql`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values)
      VALUES (${userId}, 'ONBOARDING_COMPLETE', 'user', ${userId}, ${JSON.stringify({ orgId, role })})
    `;

    return Response.json({ success: true, orgId, role });
  } catch (err) {
    console.error("Onboarding API error:", err);
    return Response.json(
      { error: "Internal Server Error", message: err.message },
      { status: 500 },
    );
  }
}
