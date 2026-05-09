import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function GET() {
  const session = await auth();
  return Response.json({ user: session?.user || null });
}

export async function PATCH(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name } = await request.json();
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
