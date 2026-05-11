import sql from "@/app/api/utils/sql";
import { userFromRequest } from "@/app/api/utils/security-auth";

export async function DELETE(request, { params }) {
  try {
    const { id } = params;
    const user = await userFromRequest(request);
    
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Only procurement_officer and admin can remove members
    if (!["admin", "procurement_officer"].includes(user.role)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // Don't let users delete themselves here (they should use a different account management flow if needed)
    if (user.id === id) {
      return Response.json({ error: "You cannot remove yourself from the organization." }, { status: 400 });
    }

    // Check if the user to be removed belongs to the same organization
    const targetUser = await sql`SELECT org_id FROM auth_users WHERE id = ${id}`;
    if (!targetUser.length || targetUser[0].org_id !== user.org_id) {
      return Response.json({ error: "User not found in your organization." }, { status: 404 });
    }

    // Remove user from organization
    await sql`UPDATE auth_users SET org_id = NULL, role = 'viewer' WHERE id = ${id}`;

    // Clear their sessions so they are logged out or lose access
    await sql`DELETE FROM auth_sessions WHERE userId = ${id}`;

    return Response.json({ success: true });
  } catch (err) {
    console.error("Failed to remove member:", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
