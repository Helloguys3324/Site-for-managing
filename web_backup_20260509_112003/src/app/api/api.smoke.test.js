import { describe, expect, it } from "vitest";
import { GET as getAudit } from "./audit/route";
import { GET as getContracts } from "./contracts/route";
import { GET as getContract } from "./contracts/[id]/route";
import { GET as getDashboard } from "./dashboard/route";
import { GET as getNotifications } from "./notifications/route";
import { GET as getOffers } from "./offers/route";
import { GET as getOffer } from "./offers/[id]/route";
import { GET as getPlans } from "./plans/route";
import { GET as getReports } from "./reports/route";
import { GET as getSearch } from "./search/route";
import { POST as signIn } from "./security/signin/route";
import { POST as signUp } from "./security/signup/route";
import { POST as verifyEmail } from "./security/verify-email/route";
import { GET as getTenders } from "./tenders/route";
import { GET as getTender } from "./tenders/[id]/route";
import sql from "./utils/sql";
import { hashPassword, storeVerificationToken } from "./utils/security-auth";

describe("API smoke checks", () => {
  const request = (url) => new Request(`http://localhost${url}`);

  it("returns dashboard metrics for the local demo session", async () => {
    const response = await getDashboard();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toHaveProperty("tenders");
    expect(body).toHaveProperty("offers");
    expect(body).toHaveProperty("contracts");
    expect(Array.isArray(body.recentActivity)).toBe(true);
  });

  it("returns tender list payloads with the expected shape", async () => {
    const response = await getTenders(request("/api/tenders?search=Cloud"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.items[0]).toHaveProperty("title");
    expect(body.items[0]).toHaveProperty("org_name");
  });

  it.each([
    ["plans", () => getPlans(request("/api/plans?search=Healthcare")), "items"],
    ["offers", () => getOffers(request("/api/offers")), "items"],
    ["contracts", () => getContracts(request("/api/contracts")), "items"],
    ["notifications", () => getNotifications(request("/api/notifications")), "items"],
    ["audit", () => getAudit(request("/api/audit")), "items"],
    ["search", () => getSearch(request("/api/search?q=Cloud")), "results"],
  ])("returns %s payloads", async (_name, call, collectionKey) => {
    const response = await call();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(body[collectionKey])).toBe(true);
  });

  it.each([
    ["overview", "tenderStats"],
    ["budget", "budgetData"],
    ["suppliers", "supplierData"],
    ["timeline", "timelineData"],
    ["audit_summary", "auditSummary"],
  ])("returns %s report payloads", async (type, key) => {
    const response = await getReports(request(`/api/reports?type=${type}`));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(body[key])).toBe(true);
  });

  it.each([
    ["tender detail", () => getTender(request("/api/tenders/1"), { params: { id: "1" } })],
    ["offer detail", () => getOffer(request("/api/offers/1"), { params: { id: "1" } })],
    ["contract detail", () => getContract(request("/api/contracts/1"), { params: { id: "1" } })],
  ])("returns %s payloads", async (_name, call) => {
    const response = await call();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toHaveProperty("id");
  });

  it("allows the seeded admin account to sign in without email verification", async () => {
    const response = await signIn(
      new Request("http://localhost/api/security/signin", {
        method: "POST",
        body: JSON.stringify({ email: "admin@procurenet.eu", password: "12345678", scope: "admin" }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("pn_session=");
    expect(body.user.role).toBe("admin");
    expect(body.redirectTo).toBe("/dashboard");
  });

  it("keeps the admin account out of regular user sign-in", async () => {
    const response = await signIn(
      new Request("http://localhost/api/security/signin", {
        method: "POST",
        body: JSON.stringify({ email: "admin@procurenet.eu", password: "12345678", scope: "user" }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.code).toBe("ADMIN_LOGIN_REQUIRED");
  });

  it("allows seeded demo users to sign in with the demo password", async () => {
    const response = await signIn(
      new Request("http://localhost/api/security/signin", {
        method: "POST",
        body: JSON.stringify({ email: "supplier@techvista.com", password: "12345678", scope: "user" }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("pn_session=");
    expect(body.user.role).toBe("bidder");
    expect(body.redirectTo).toBe("/dashboard");
  });

  it("rejects non-admin accounts on the admin sign-in path", async () => {
    const response = await signIn(
      new Request("http://localhost/api/security/signin", {
        method: "POST",
        body: JSON.stringify({ email: "supplier@techvista.com", password: "12345678", scope: "admin" }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.code).toBe("ADMIN_ACCESS_REQUIRED");
  });

  it("rejects an incorrect admin password", async () => {
    const response = await signIn(
      new Request("http://localhost/api/security/signin", {
        method: "POST",
        body: JSON.stringify({ email: "admin@procurenet.eu", password: "wrong-password", scope: "admin" }),
      }),
    );

    expect(response.status).toBe(401);
  });

  it("rejects weak signup passwords before account creation", async () => {
    const response = await signUp(
      new Request("http://localhost/api/security/signup", {
        method: "POST",
        body: JSON.stringify({
          email: "weak-password@example.com",
          password: "12345678",
          role: "bidder",
          challengeId: "missing",
          challengeAnswer: "000000",
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/Password/);
  });

  it("verifies a token and creates a signed-in session for new users", async () => {
    const email = `verify-flow-${Date.now()}@example.com`;
    await sql`
      INSERT INTO auth_users (email, name, role, password_hash)
      VALUES (${email}, 'Verify Flow', 'bidder', ${hashPassword("StrongPass1!")})
    `;
    const { token } = await storeVerificationToken(email);

    const response = await verifyEmail(
      new Request("http://localhost/api/security/verify-email", {
        method: "POST",
        body: JSON.stringify({ token }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("pn_session=");
    expect(body.user.email).toBe(email);
    expect(body.user.isVerified).toBe(true);
    expect(body.redirectTo).toBe("/onboarding");
  });
});
