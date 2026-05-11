import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function POST(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const userRows =
      await sql`SELECT org_id, role FROM auth_users WHERE id = ${session.user.id}`;
    const user = userRows[0];

    const body = await request.json();
    const { offer_id, lot_id, description, unit_price, quantity } = body;
    if (!offer_id || !description || !unit_price) {
      return Response.json(
        { error: "offer_id, description, unit_price required" },
        { status: 400 },
      );
    }

    // Verify ownership for bidder
    const offerRows = await sql`SELECT * FROM offers WHERE id = ${offer_id}`;
    if (!offerRows.length)
      return Response.json({ error: "Offer not found" }, { status: 404 });
    const offer = offerRows[0];

    if (user.role === "bidder" && offer.bidder_org_id !== user.org_id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    if (offer.status !== "draft") {
      return Response.json(
        { error: "Cannot modify a submitted offer" },
        { status: 422 },
      );
    }

    const rows = await sql`
      INSERT INTO offer_items (offer_id, lot_id, description, unit_price, quantity)
      VALUES (${offer_id}, ${lot_id || null}, ${description}, ${unit_price}, ${quantity || 1})
      RETURNING *
    `;
    return Response.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to add item" }, { status: 500 });
  }
}

export async function DELETE(request) {
  const session = await auth();
  if (!session)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const itemId = searchParams.get("id");
  if (!itemId) return Response.json({ error: "id required" }, { status: 400 });

  try {
    await sql`DELETE FROM offer_items WHERE id = ${itemId}`;
    return Response.json({ success: true });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to delete item" }, { status: 500 });
  }
}
