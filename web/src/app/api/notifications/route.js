import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function GET(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const unread_only = searchParams.get("unread_only") === "true";
  const limit = Math.min(parseInt(searchParams.get("limit") || "30"), 100);

  try {
    const userRows =
      await sql`SELECT id FROM auth_users WHERE id = ${session.user.id}`;
    if (!userRows.length)
      return Response.json({ error: "User not found" }, { status: 404 });

    let query = `
      SELECT * FROM notifications
      WHERE user_id = $1
    `;
    const params = [session.user.id];

    if (unread_only) {
      query += ` AND is_read = false`;
    }

    // Count unread
    const unreadCount = await sql`
      SELECT COUNT(*) as cnt FROM notifications
      WHERE user_id = ${session.user.id} AND is_read = false
    `;

    params.push(limit);
    query += ` ORDER BY created_at DESC LIMIT $${params.length}`;

    const rows = await sql(query, params);
    return Response.json({
      items: rows,
      unread_count: parseInt(unreadCount[0].cnt),
    });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to fetch notifications" },
      { status: 500 },
    );
  }
}

export async function PATCH(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { notification_id, mark_all_read } = body;

    if (mark_all_read) {
      await sql`
        UPDATE notifications SET is_read = true
        WHERE user_id = ${session.user.id} AND is_read = false
      `;
      return Response.json({ success: true, marked_all: true });
    }

    if (notification_id) {
      const rows = await sql`
        UPDATE notifications SET is_read = true
        WHERE id = ${notification_id} AND user_id = ${session.user.id}
        RETURNING *
      `;
      return Response.json(rows[0] || { error: "Not found" });
    }

    return Response.json(
      { error: "notification_id or mark_all_read required" },
      { status: 400 },
    );
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to update notification" },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    // Only admins/officers can create notifications for other users
    const userRows =
      await sql`SELECT role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];
    if (!["admin", "procurement_officer"].includes(user?.role)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { user_id, title, body: notifBody, entity_type, entity_id } = body;
    if (!user_id || !title) {
      return Response.json(
        { error: "user_id and title required" },
        { status: 400 },
      );
    }

    const rows = await sql`
      INSERT INTO notifications (user_id, title, body, entity_type, entity_id)
      VALUES (${user_id}, ${title}, ${notifBody || null}, ${entity_type || null}, ${entity_id || null})
      RETURNING *
    `;
    return Response.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json(
      { error: "Failed to create notification" },
      { status: 500 },
    );
  }
}
