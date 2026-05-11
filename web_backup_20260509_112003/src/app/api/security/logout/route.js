import { clearSessionCookie, deleteSession } from "@/app/api/utils/security-auth";

export async function POST(request) {
  await deleteSession(request.headers.get("cookie"));
  return Response.json({ success: true }, { headers: { "Set-Cookie": clearSessionCookie() } });
}
