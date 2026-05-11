import { randomBytes } from "node:crypto";
import sql from "@/app/api/utils/sql";
import { challengeHash, makeQrSvg } from "@/app/api/utils/security-auth";

export async function POST() {
  const id = randomBytes(16).toString("base64url");
  const answer = String(Math.floor(100000 + Math.random() * 900000));
  const expires = new Date(Date.now() + 1000 * 60 * 10).toISOString();

  await sql`
    INSERT INTO auth_bot_challenges (id, answer_hash, expires)
    VALUES (${id}, ${challengeHash(answer)}, ${expires})
  `;

  return Response.json({
    id,
    qrImage: makeQrSvg(answer, id),
    expires,
  });
}
