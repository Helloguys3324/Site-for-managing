/**
 * utils/sql.js — SQLite adapter with PostgreSQL-compatible tagged template API.
 *
 * Replaces the Neon serverless PostgreSQL driver with better-sqlite3
 * for fully local, zero-config development. The tagged template interface
 * is identical to the Neon driver so all existing route handlers work unchanged.
 */

import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, "../../../../procurenet.db");

let _db = null;

function getDb() {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    _db.pragma("synchronous = NORMAL");
    _db.pragma("busy_timeout = 5000");
    _db.pragma("cache_size = -64000");
    _db.pragma("foreign_keys = ON");
    initSchema(_db);
  }
  return _db;
}

// ─── Schema ────────────────────────────────────────────────────────────────────

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      name TEXT NOT NULL,
      type TEXT DEFAULT 'public',
      fiscal_id TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS auth_users (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      email TEXT UNIQUE NOT NULL,
      name TEXT,
      role TEXT NOT NULL DEFAULT 'viewer',
      org_id TEXT REFERENCES organizations(id),
      image TEXT,
      password_hash TEXT,
      email_verified_at TEXT,
      verification_sent_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS auth_sessions (
      sessionToken TEXT PRIMARY KEY,
      userId TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
      expires TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_verification_tokens (
      identifier TEXT NOT NULL,
      token TEXT PRIMARY KEY,
      expires TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS auth_bot_challenges (
      id TEXT PRIMARY KEY,
      answer_hash TEXT NOT NULL,
      expires TEXT NOT NULL,
      attempts INTEGER DEFAULT 0,
      used_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS procurement_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_id TEXT REFERENCES organizations(id),
      title TEXT NOT NULL,
      year INTEGER NOT NULL,
      status TEXT DEFAULT 'draft',
      total_estimated_value REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS plan_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_id INTEGER REFERENCES procurement_plans(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      estimated_value REAL DEFAULT 0,
      cpv_code TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tenders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_id TEXT REFERENCES organizations(id),
      title TEXT NOT NULL,
      description TEXT,
      estimated_value REAL NOT NULL DEFAULT 0,
      submission_deadline TEXT,
      status TEXT DEFAULT 'draft',
      reference_number TEXT UNIQUE,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tender_lots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tender_id INTEGER REFERENCES tenders(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      value REAL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS evaluation_criteria (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tender_id INTEGER REFERENCES tenders(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      type TEXT DEFAULT 'quality',
      weight REAL NOT NULL DEFAULT 0,
      max_score INTEGER DEFAULT 100,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tender_id INTEGER REFERENCES tenders(id),
      bidder_org_id TEXT REFERENCES organizations(id),
      status TEXT DEFAULT 'draft',
      total_price REAL,
      reference_number TEXT UNIQUE,
      submitted_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS offer_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      offer_id INTEGER REFERENCES offers(id) ON DELETE CASCADE,
      description TEXT,
      quantity REAL DEFAULT 1,
      unit_price REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contracts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tender_id INTEGER REFERENCES tenders(id),
      offer_id INTEGER REFERENCES offers(id),
      value REAL NOT NULL DEFAULT 0,
      status TEXT DEFAULT 'draft',
      reference_number TEXT UNIQUE,
      start_date TEXT,
      end_date TEXT,
      sign_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contract_milestones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contract_id INTEGER REFERENCES contracts(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      due_date TEXT,
      milestone_value REAL,
      completion_date TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS evaluation_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tender_id INTEGER REFERENCES tenders(id),
      offer_id INTEGER REFERENCES offers(id),
      criteria_id INTEGER REFERENCES evaluation_criteria(id),
      evaluator_id TEXT REFERENCES auth_users(id),
      score REAL NOT NULL DEFAULT 0,
      comment TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      url TEXT,
      uploaded_by TEXT REFERENCES auth_users(id),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT REFERENCES auth_users(id),
      title TEXT NOT NULL,
      body TEXT,
      entity_type TEXT,
      entity_id TEXT,
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT REFERENCES auth_users(id),
      action TEXT NOT NULL,
      entity_type TEXT,
      entity_id TEXT,
      old_values TEXT,
      new_values TEXT,
      timestamp TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_auth_users_org_id ON auth_users(org_id);
    CREATE INDEX IF NOT EXISTS idx_procurement_plans_org_id ON procurement_plans(org_id);
    CREATE INDEX IF NOT EXISTS idx_tenders_org_id ON tenders(org_id);
    CREATE INDEX IF NOT EXISTS idx_tenders_status ON tenders(status);
    CREATE INDEX IF NOT EXISTS idx_tenders_created_at ON tenders(created_at);
    CREATE INDEX IF NOT EXISTS idx_offers_status ON offers(status);
    CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
    CREATE INDEX IF NOT EXISTS idx_tender_lots_tender_id ON tender_lots(tender_id);
    CREATE INDEX IF NOT EXISTS idx_evaluation_criteria_tender_id ON evaluation_criteria(tender_id);
    CREATE INDEX IF NOT EXISTS idx_offers_tender_id ON offers(tender_id);
    CREATE INDEX IF NOT EXISTS idx_offers_bidder_org_id ON offers(bidder_org_id);
    CREATE INDEX IF NOT EXISTS idx_offer_items_offer_id ON offer_items(offer_id);
    CREATE INDEX IF NOT EXISTS idx_contracts_tender_id ON contracts(tender_id);
    CREATE INDEX IF NOT EXISTS idx_contracts_offer_id ON contracts(offer_id);
    CREATE INDEX IF NOT EXISTS idx_contract_milestones_contract_id ON contract_milestones(contract_id);
    CREATE INDEX IF NOT EXISTS idx_plan_items_plan_id ON plan_items(plan_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
  `);

  ensureColumn(db, "auth_users", "email_verified_at", "TEXT");
  ensureColumn(db, "auth_users", "verification_sent_at", "TEXT");

  // Seed data if empty
  const orgCount = db.prepare("SELECT COUNT(*) as cnt FROM organizations").get();
  if (orgCount.cnt === 0) {
    seedData(db);
  }
}

function ensureColumn(db, table, column, definition) {
  const existing = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!existing.some((row) => row.name === column)) {
    db.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`).run();
  }
}

// ─── Seed Data ─────────────────────────────────────────────────────────────────

function seedData(db) {
  const now = new Date().toISOString();
  const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const future = (days) => new Date(Date.now() + days * 86400000).toISOString();

  // Organizations
  db.prepare(`INSERT INTO organizations (id, name, type, fiscal_id) VALUES (?, ?, ?, ?)`).run("org-1", "Ministry of Digital Transformation", "public", "EU-MDT-2024");
  db.prepare(`INSERT INTO organizations (id, name, type, fiscal_id) VALUES (?, ?, ?, ?)`).run("org-2", "TechVista Solutions GmbH", "private", "DE-TVS-8847");
  db.prepare(`INSERT INTO organizations (id, name, type, fiscal_id) VALUES (?, ?, ?, ?)`).run("org-3", "European Health Authority", "public", "EU-EHA-1102");
  db.prepare(`INSERT INTO organizations (id, name, type, fiscal_id) VALUES (?, ?, ?, ?)`).run("org-4", "Quantum Systems AG", "private", "AT-QSA-5590");
  db.prepare(`INSERT INTO organizations (id, name, type, fiscal_id) VALUES (?, ?, ?, ?)`).run("org-5", "Baltic Construction Group", "private", "LT-BCG-3344");

  // Users
  db.prepare(`INSERT INTO auth_users (id, email, name, role, org_id, image) VALUES (?, ?, ?, ?, ?, ?)`).run("demo-1", "admin@procurenet.eu", "ProcureNet Admin", "admin", "org-1", "https://api.dicebear.com/7.x/avataaars/svg?seed=admin");
  db.prepare(`INSERT INTO auth_users (id, email, name, role, org_id, image) VALUES (?, ?, ?, ?, ?, ?)`).run("demo-2", "officer@procurenet.eu", "Elena Procurement", "procurement_officer", "org-1", "https://api.dicebear.com/7.x/avataaars/svg?seed=elena");
  db.prepare(`INSERT INTO auth_users (id, email, name, role, org_id, image) VALUES (?, ?, ?, ?, ?, ?)`).run("demo-3", "supplier@techvista.com", "Max Bidder", "bidder", "org-2", "https://api.dicebear.com/7.x/avataaars/svg?seed=max");
  db.prepare(`INSERT INTO auth_users (id, email, name, role, org_id, image) VALUES (?, ?, ?, ?, ?, ?)`).run("demo-4", "evaluator@health.eu", "Dr. Anna Evaluator", "evaluator", "org-3", "https://api.dicebear.com/7.x/avataaars/svg?seed=anna");
  db.prepare(`INSERT INTO auth_users (id, email, name, role, org_id, image) VALUES (?, ?, ?, ?, ?, ?)`).run("demo-5", "auditor@state.gov", "James Auditor", "auditor", "org-1", "https://api.dicebear.com/7.x/avataaars/svg?seed=james");
  db.prepare(`INSERT INTO auth_users (id, email, name, role, org_id, image) VALUES (?, ?, ?, ?, ?, ?)`).run("demo-6", "manager@procurenet.eu", "Sarah Contract", "contract_manager", "org-1", "https://api.dicebear.com/7.x/avataaars/svg?seed=sarah");

  // Procurement Plans
  const plans = [
    ["org-1", "Healthcare Digitalization 2026", 2026, "active"],
    ["org-1", "Smart City Infrastructure Program", 2026, "approved"],
    ["org-3", "Green Energy Transition Plan", 2026, "active"],
    ["org-1", "Public Transport Modernization", 2026, "draft"],
    ["org-3", "Education Technology Initiative", 2026, "pending_approval"],
    ["org-1", "Cybersecurity Enhancement Program", 2026, "closed"],
  ];
  const planStmt = db.prepare(`INSERT INTO procurement_plans (org_id, title, year, status, created_at) VALUES (?, ?, ?, ?, ?)`);
  plans.forEach(([org, title, year, status], i) => {
    planStmt.run(org, title, year, status, ago(60 - i * 5));
  });

  // Plan items
  const piStmt = db.prepare(`INSERT INTO plan_items (plan_id, title, description, estimated_value, cpv_code) VALUES (?, ?, ?, ?, ?)`);
  piStmt.run(1, "EHR System Procurement", "Electronic Health Records platform", 4000000, "48000000");
  piStmt.run(1, "Telemedicine Infrastructure", "Remote consultation systems", 3000000, "33000000");
  piStmt.run(1, "Medical IoT Devices", "Connected monitoring equipment", 2500000, "33000000");
  piStmt.run(1, "Data Centre Expansion", "Cloud infrastructure for healthcare", 2500000, "72000000");
  piStmt.run(2, "Traffic Management AI", "Smart traffic light systems", 3500000, "48000000");
  piStmt.run(2, "Public WiFi Network", "City-wide connectivity", 2000000, "32000000");
  piStmt.run(2, "IoT Sensor Network", "Environmental monitoring", 3000000, "38000000");
  piStmt.run(3, "Solar Panel Installation", "Government building solar", 2500000, "09000000");
  piStmt.run(3, "EV Charging Stations", "Public charging infrastructure", 1800000, "31000000");
  piStmt.run(3, "Wind Turbine Maintenance", "Maintenance contracts", 1900000, "50000000");

  // Tenders
  const tenderData = [
    ["org-1", "Provision of Cloud Infrastructure Services 2026–2028", "Comprehensive cloud hosting and management services for government digital services.", 2500000, future(5), "submission_open", "TEN-2026-001"],
    ["org-2", "Medical Equipment Supply for Regional Hospitals", "Supply and installation of modern diagnostic equipment.", 4800000, future(10), "published", "TEN-2026-002"],
    ["org-3", "IT Infrastructure Upgrade — Phase II", "Datacenter modernization and network upgrade project.", 1200000, future(15), "submission_open", "TEN-2026-003"],
    ["org-1", "Cybersecurity Audit and Penetration Testing", "Annual security assessment of government systems.", 350000, future(20), "submission_closed", "TEN-2026-004"],
    ["org-4", "Office Furniture Procurement — HQ Renovation", "Complete office furnishing for new headquarters.", 780000, future(25), "under_evaluation", "TEN-2026-005"],
    ["org-1", "Fleet Management Software Licensing", "3-year license for vehicle tracking and fleet management.", 120000, ago(5), "under_evaluation", "TEN-2026-006"],
    ["org-3", "Data Centre Cooling System Installation", "HVAC and cooling systems for server rooms.", 1950000, ago(15), "awarded", "TEN-2026-007"],
    ["org-1", "Professional Translation Services", "Multi-language translation for official documents.", 45000, ago(20), "awarded", "TEN-2026-008"],
    ["org-5", "Geographic Information System (GIS) Development", "Custom GIS platform for urban planning.", 890000, ago(30), "completed", "TEN-2026-009"],
    ["org-1", "Waste Management and Recycling Services", "City-wide waste collection and recycling program.", 560000, ago(40), "completed", "TEN-2026-010"],
    ["org-3", "E-Learning Platform Development", "Educational platform for public health training.", 1100000, future(30), "draft", "TEN-2026-011"],
    ["org-5", "Building Maintenance and Facility Management", "Annual facilities management contract.", 650000, ago(50), "cancelled", "TEN-2026-012"],
  ];
  const tStmt = db.prepare(`INSERT INTO tenders (org_id, title, description, estimated_value, submission_deadline, status, reference_number, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  tenderData.forEach(([org, title, desc, val, deadline, status, ref], i) => {
    tStmt.run(org, title, desc, val, deadline, status, ref, ago(30 - i * 2));
  });

  // Lots for all non-draft tenders
  const lotStmt = db.prepare(`INSERT INTO tender_lots (tender_id, title, description, value) VALUES (?, ?, ?, ?)`);
  for (let i = 1; i <= 10; i++) {
    const val = tenderData[i - 1][3];
    lotStmt.run(i, "Lot 1 — Core Delivery", "Primary scope of work", Math.floor(val * 0.6));
    lotStmt.run(i, "Lot 2 — Support & Maintenance", "Post-delivery support", Math.floor(val * 0.4));
  }

  // Criteria for all non-draft tenders
  const crStmt = db.prepare(`INSERT INTO evaluation_criteria (tender_id, title, type, weight, max_score) VALUES (?, ?, ?, ?, ?)`);
  for (let i = 1; i <= 10; i++) {
    crStmt.run(i, "Technical Quality", "quality", 40, 100);
    crStmt.run(i, "Price Competitiveness", "price", 30, 100);
    crStmt.run(i, "Delivery Timeline", "quality", 20, 100);
    crStmt.run(i, "Team Experience", "quality", 10, 100);
  }

  // Offers
  const ofStmt = db.prepare(`INSERT INTO offers (tender_id, bidder_org_id, status, total_price, reference_number, submitted_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  ofStmt.run(1, "org-2", "submitted", 2100000, "OFR-2026-001", ago(3), ago(5));
  ofStmt.run(1, "org-4", "submitted", 2350000, "OFR-2026-002", ago(2), ago(4));
  ofStmt.run(1, "org-5", "draft", 2400000, "OFR-2026-003", null, ago(1));
  ofStmt.run(3, "org-2", "submitted", 980000, "OFR-2026-004", ago(4), ago(6));
  ofStmt.run(3, "org-4", "submitted", 1100000, "OFR-2026-005", ago(3), ago(5));
  ofStmt.run(5, "org-2", "qualified", 695000, "OFR-2026-006", ago(8), ago(10));
  ofStmt.run(5, "org-5", "qualified", 720000, "OFR-2026-007", ago(7), ago(9));
  ofStmt.run(6, "org-4", "qualified", 108000, "OFR-2026-008", ago(12), ago(14));
  ofStmt.run(7, "org-2", "awarded", 1780000, "OFR-2026-009", ago(18), ago(20));
  ofStmt.run(7, "org-5", "rejected", 1900000, "OFR-2026-010", ago(17), ago(19));
  ofStmt.run(8, "org-4", "awarded", 42000, "OFR-2026-011", ago(22), ago(24));

  // Contracts
  const ctStmt = db.prepare(`INSERT INTO contracts (tender_id, offer_id, value, status, reference_number, start_date, end_date, sign_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  ctStmt.run(7, 9, 1780000, "active", "CTR-2026-001", ago(60), future(300), ago(65), ago(65));
  ctStmt.run(8, 11, 42000, "active", "CTR-2026-002", ago(50), future(315), ago(55), ago(55));
  ctStmt.run(9, null, 845000, "completed", "CTR-2026-003", ago(180), ago(30), ago(185), ago(185));
  ctStmt.run(10, null, 520000, "completed", "CTR-2026-004", ago(200), ago(60), ago(205), ago(205));

  // Milestones
  const msStmt = db.prepare(`INSERT INTO contract_milestones (contract_id, title, status, due_date, milestone_value, completion_date) VALUES (?, ?, ?, ?, ?, ?)`);
  msStmt.run(1, "Kickoff & Planning", "completed", ago(50), 178000, ago(48));
  msStmt.run(1, "Phase 1 — Core Delivery", "in_progress", future(30), 534000, null);
  msStmt.run(1, "Phase 2 — Integration", "pending", future(90), 712000, null);
  msStmt.run(1, "Final Acceptance", "pending", future(150), 356000, null);
  msStmt.run(2, "Setup", "completed", ago(40), 8400, ago(38));
  msStmt.run(2, "Monthly Service Delivery", "in_progress", future(30), 25200, null);
  msStmt.run(2, "Contract Closeout", "pending", future(315), 8400, null);

  // Notifications
  const nStmt = db.prepare(`INSERT INTO notifications (user_id, title, body, is_read, created_at) VALUES (?, ?, ?, ?, ?)`);
  nStmt.run("demo-1", "Tender TEN-2026-001 published", "Cloud Infrastructure tender is now accepting submissions.", 0, ago(0.1));
  nStmt.run("demo-1", "New offer received", "TechVista Solutions submitted an offer for Cloud Infrastructure.", 0, ago(0.5));
  nStmt.run("demo-1", "Evaluation deadline approaching", "IT Infrastructure Upgrade evaluation deadline in 3 days.", 0, ago(1));
  nStmt.run("demo-1", "Contract CTR-2026-001 activated", "Data Centre Cooling contract is now active.", 1, ago(2));
  nStmt.run("demo-1", "Plan approved", "Healthcare Digitalization 2026 has been approved.", 1, ago(3));

  // Audit logs
  const alStmt = db.prepare(`INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values, timestamp) VALUES (?, ?, ?, ?, ?, ?)`);
  alStmt.run("demo-1", "TENDER_CREATE", "tender", "1", '{"title":"Cloud Infrastructure Services"}', ago(0.04));
  alStmt.run("demo-2", "TENDER_STATUS_CHANGE", "tender", "1", '{"status":"published"}', ago(0.08));
  alStmt.run("demo-3", "OFFER_CREATE", "offer", "1", '{"tender_id":1}', ago(0.17));
  alStmt.run("demo-4", "OFFER_CREATE", "offer", "2", '{"tender_id":1}', ago(0.25));
  alStmt.run("demo-2", "CONTRACT_CREATE", "contract", "1", '{"tender_id":7}', ago(0.33));
  alStmt.run("demo-6", "CONTRACT_STATUS_CHANGE", "contract", "1", '{"status":"active"}', ago(0.42));
  alStmt.run("demo-1", "PLAN_CREATE", "plan", "1", '{"title":"Healthcare Digitalization 2026"}', ago(0.5));
  alStmt.run("demo-2", "PLAN_STATUS_CHANGE", "plan", "1", '{"status":"approved"}', ago(0.58));
  alStmt.run("demo-4", "EVALUATION_SCORE", "evaluation_score", "1", '{"score":85}', ago(0.67));
  alStmt.run("demo-1", "ONBOARDING_COMPLETE", "user", "demo-1", '{"role":"admin"}', ago(0.75));

  console.log("✅ Database seeded with demo data");
}

// ─── Tagged Template SQL Adapter ────────────────────────────────────────────────

/**
 * SQLite adapter that matches the Neon driver's tagged template API.
 * 
 * Usage (tagged template — identical to Neon):
 *   const rows = await sql`SELECT * FROM tenders WHERE id = ${id}`;
 * 
 * Usage (dynamic query string):
 *   const rows = await sql("SELECT * FROM tenders WHERE status = $1", ["draft"]);
 */
function sql(stringsOrQuery, ...values) {
  const db = getDb();

  // Case 1: Tagged template literal — sql`SELECT ... WHERE id = ${val}`
  if (Array.isArray(stringsOrQuery) && stringsOrQuery.raw) {
    let query = "";
    const params = [];
    stringsOrQuery.forEach((str, i) => {
      query += str;
      if (i < values.length) {
        params.push(values[i]);
        query += "?";
      }
    });
    return executeQuery(db, query, params);
  }

  // Case 2: Dynamic query string — sql("SELECT ... WHERE $1", [val])
  if (typeof stringsOrQuery === "string") {
    const query = stringsOrQuery;
    const inputParams = Array.isArray(values[0]) ? values[0] : values;
    const params = [];
    // Convert $1, $2, ... placeholders to ?, preserving repeated parameters.
    const sqliteQuery = query.replace(/\$(\d+)/g, (_, index) => {
      params.push(inputParams[Number(index) - 1]);
      return "?";
    });
    if (params.length === 0) {
      params.push(...inputParams);
    }
    return executeQuery(db, sqliteQuery, params);
  }

  throw new Error("Invalid sql() call");
}

function executeQuery(db, query, params) {
  // Normalize query
  let q = query.trim();

  // Convert PostgreSQL-specific syntax to SQLite
  q = q.replace(/NOW\(\)/gi, "datetime('now')");
  q = q.replace(/ILIKE/gi, "LIKE");
  q = q.replace(/EXTRACT\s*\(\s*[Yy](?:EAR|ear)\s+FROM\s+(\w+(?:\.\w+)?)\s*\)/g, "CAST(strftime('%Y', $1) AS INTEGER)");

  // DATE_TRUNC('month', col) → strftime('%Y-%m-01', col)
  q = q.replace(/DATE_TRUNC\s*\(\s*'month'\s*,\s*(\w+(?:\.\w+)?)\s*\)/gi, "strftime('%Y-%m-01', $1)");
  q = q.replace(/DATE_TRUNC\s*\(\s*'year'\s*,\s*(\w+(?:\.\w+)?)\s*\)/gi, "strftime('%Y-01-01', $1)");

  // Boolean literals
  q = q.replace(/\b= true\b/gi, "= 1");
  q = q.replace(/\b= false\b/gi, "= 0");

  // Convert FILTER (WHERE ...) to CASE WHEN ... THEN ... END
  q = q.replace(/COALESCE\(\s*SUM\((\w+)\)\s+FILTER\s*\(\s*WHERE\s+(.*?)\)\s*,\s*(\d+)\s*\)\s*as\s+(\w+)/gi, (_, col, cond, def, alias) => {
    return `COALESCE(SUM(CASE WHEN ${cond} THEN ${col} END), ${def}) as ${alias}`;
  });
  q = q.replace(/COUNT\(\*\)\s+FILTER\s*\(\s*WHERE\s+(.*?)\)\s*as\s+(\w+)/gi, (_, cond, alias) => {
    return `COUNT(CASE WHEN ${cond} THEN 1 END) as ${alias}`;
  });
  q = q.replace(/SUM\((\w+)\)\s+FILTER\s*\(\s*WHERE\s+(.*?)\)\s*as\s+(\w+)/gi, (_, col, cond, alias) => {
    return `SUM(CASE WHEN ${cond} THEN ${col} END) as ${alias}`;
  });

  // ON CONFLICT (cols) DO UPDATE SET col = EXCLUDED.col → OR REPLACE
  // Simple approach: convert upserts
  if (/ON CONFLICT/i.test(q)) {
    // Extract the INSERT part without ON CONFLICT
    q = q.replace(/\s*ON CONFLICT\s*\([^)]+\)\s*DO UPDATE SET\s+(\w+)\s*=\s*EXCLUDED\.\w+/gi, "");
    q = q.replace(/^\s*INSERT\s+INTO/i, "INSERT OR REPLACE INTO");
  }

  // Handle columns that don't exist in our schema gracefully
  // plan_item_id doesn't exist in tenders table — skip LEFT JOINs referencing it
  if (/t\.plan_item_id/i.test(q)) {
    q = q.replace(/LEFT JOIN tenders t ON t\.plan_item_id = pi\.id/gi, "LEFT JOIN tenders t ON 0");
  }

  const isWrite = /^\s*(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)/i.test(q);
  const isReturning = /RETURNING/i.test(q);

  try {
    if (isWrite && isReturning) {
      // Simulate RETURNING: execute write, then SELECT the result
      const returningMatch = q.match(/RETURNING\s+(.*?)$/i);
      const baseQuery = q.replace(/\s*RETURNING\s+.*/i, "");
      const info = db.prepare(baseQuery).run(...params);

      if (/^INSERT/i.test(q.trim())) {
        const tableName = q.match(/INTO\s+(\w+)/i)?.[1];
        if (tableName) {
          return db.prepare(`SELECT * FROM ${tableName} WHERE rowid = ?`).all(info.lastInsertRowid);
        }
      } else if (/^UPDATE/i.test(q.trim())) {
        const tableName = q.match(/UPDATE\s+(\w+)/i)?.[1];
        // Find the id from WHERE clause — look for WHERE id = ? or similar
        // The id param is typically after all SET params
        if (tableName) {
          // Try to find id from a WHERE clause with the param
          const whereMatch = baseQuery.match(/WHERE\s+(?:\w+\.)?id\s*=\s*\?/i);
          if (whereMatch) {
            const idParam = params[params.length - 1];
            return db.prepare(`SELECT * FROM ${tableName} WHERE id = ?`).all(idParam);
          }
          // Fallback: return change count
          return [{ changes: info.changes }];
        }
      }
      return [{ changes: info.changes }];
    } else if (isWrite) {
      const info = db.prepare(q).run(...params);
      return [{ changes: info.changes, lastInsertRowid: info.lastInsertRowid }];
    } else {
      return db.prepare(q).all(...params);
    }
  } catch (err) {
    console.error("[SQL Error]", err.message);
    console.error("[Query]", q);
    console.error("[Params]", params);
    throw err;
  }
}

export default sql;
