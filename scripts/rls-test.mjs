#!/usr/bin/env node
/**
 * scripts/rls-test.mjs
 *
 * Boots an embedded PostgreSQL, prepares a Supabase-like environment,
 * applies all migrations, then runs multi-tenant RLS assertions:
 *
 *  1. Two companies (A, B) with owners, a sales user and a customer.
 *  2. Users only see their own company's rows.
 *  3. Sales role cannot update settings; owner can.
 *  4. Portal customer sees only own orders/bookings.
 *  5. Platform admin sees everything.
 *  6. RPCs: create_company + accept_invitation behave correctly.
 *
 * Exit code 0 = all assertions passed.
 */
import EmbeddedPostgres from "embedded-postgres";
import { readFileSync, readdirSync, rmSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash, randomBytes } from "node:crypto";
import pg from "pg";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const DATA_DIR = join("/tmp", "foschi-rls-pgdata");
const PORT = 55432;

let passed = 0;
let failed = 0;
const failures = [];

function assert(name, cond, detail = "") {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function main() {
  rmSync(DATA_DIR, { recursive: true, force: true });
  mkdirSync(DATA_DIR, { recursive: true });

  const ep = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: "postgres",
    password: "postgres",
    port: PORT,
    persistent: false,
  });

  await ep.initialise();
  await ep.start();
  await ep.createDatabase("foschi_test");

  const client = new pg.Client({
    host: "localhost",
    port: PORT,
    user: "postgres",
    password: "postgres",
    database: "foschi_test",
  });
  await client.connect();

  const sql = (text) => client.query(text);

  try {
    console.log("\n▸ Preparing Supabase-like environment");
    await sql(readFileSync(join(ROOT, "supabase/tests/supabase_env.sql"), "utf8"));

    console.log("▸ Applying migrations");
    const migDir = join(ROOT, "supabase/migrations");
    const files = readdirSync(migDir).filter((f) => f.endsWith(".sql")).sort();
    for (const f of files) {
      await sql(readFileSync(join(migDir, f), "utf8"));
      console.log(`  · ${f}`);
    }

    // ---------- helpers ----------
    // RLS only applies to non-privileged roles: we must SET ROLE to
    // `authenticated`/`anon` to genuinely exercise the policies.
    // Expected-failure statements use SAVEPOINTs so one denial doesn't
    // abort the whole test transaction.
    const asUser = async (userId, email, fn) => {
      await client.query("reset role");
      await client.query("begin");
      await client.query(
        `select set_config('request.jwt.claims', $1, true)`,
        [JSON.stringify({ sub: userId, email, role: "authenticated" })]
      );
      await client.query("set role authenticated");
      const ctx = {
        /** Run a statement that is EXPECTED to fail (RLS denial). Returns true if it failed. */
        async expectFail(stmt, params) {
          await client.query("savepoint sp_expect");
          try {
            await client.query(stmt, params);
            await client.query("release savepoint sp_expect");
            return false;
          } catch {
            await client.query("rollback to savepoint sp_expect");
            return true;
          }
        },
      };
      try {
        const out = await fn(ctx);
        await client.query("commit");
        return out;
      } catch (e) {
        await client.query("rollback");
        throw e;
      } finally {
        await client.query("reset role");
      }
    };

    const asAnon = async (fn) => {
      await client.query("reset role");
      await client.query("begin");
      await client.query(`select set_config('request.jwt.claims', '', true)`);
      await client.query("set role anon");
      try {
        const out = await fn();
        await client.query("commit");
        return out;
      } catch (e) {
        await client.query("rollback");
        throw e;
      } finally {
        await client.query("reset role");
      }
    };

    // ---------- seed users & companies ----------
    console.log("\n▸ Seeding tenants");
    const uuid = () => randomBytes(16).toString("hex").replace(
      /^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5"
    );

    const userA = uuid(), userB = uuid(), userSales = uuid(),
          userCustA = uuid(), userCustB = uuid(), userSuper = uuid();

    const mkUser = async (id, email, name, isSuper = false) => {
      await sql(`
        insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at)
        values ('${id}', '${email}', jsonb_build_object('full_name', '${name}'), now())
      `);
      await sql(`
        update public.profiles set is_platform_admin = ${isSuper}
        where id = '${id}'
      `);
    };

    await mkUser(userA, "owner-a@test.dev", "Owner A");
    await mkUser(userB, "owner-b@test.dev", "Owner B");
    await mkUser(userSales, "sales-a@test.dev", "Sales A");
    await mkUser(userCustA, "cust-a@test.dev", "Customer A");
    await mkUser(userCustB, "cust-b@test.dev", "Customer B");
    await mkUser(userSuper, "super@foschi.dev", "Super", true);

    let companyA, companyB;
    await asUser(userA, "owner-a@test.dev", async () => {
      const r = await sql(`select public.create_company('Empresa A', 'empresa-a', 'retail') as id`);
      companyA = r.rows[0].id;
    });
    await asUser(userB, "owner-b@test.dev", async () => {
      const r = await sql(`select public.create_company('Empresa B', 'empresa-b', 'barbershop') as id`);
      companyB = r.rows[0].id;
    });

    // Make sales-a a member of company A with sales role
    await asUser(userA, "owner-a@test.dev", async () => {
      await sql(`
        insert into public.company_members (company_id, user_id, role_id, status)
        values ('${companyA}', '${userSales}',
                (select id from public.roles where key = 'sales' and company_id is null),
                'active')
      `);
    });

    // ---------- 1. membership isolation ----------
    console.log("\n▸ Test 1 · Tenant isolation (SELECT)");
    await asUser(userA, "owner-a@test.dev", async () => {
      const r = await sql(`select id, name from public.companies`);
      assert("owner A sees exactly 1 company",
        r.rows.length === 1 && r.rows[0].name === "Empresa A",
        `got ${r.rows.length}`);
    });

    await asUser(userSales, "sales-a@test.dev", async () => {
      const r = await sql(`select id from public.companies`);
      assert("sales sees only company A",
        r.rows.length === 1 && r.rows[0].id === companyA,
        `got ${r.rows.length}`);
    });

    await asAnon(async () => {
      const r = await sql(`select id from public.companies`);
      assert("anon sees no companies", r.rows.length === 0, `got ${r.rows.length}`);
    });

    // ---------- 2. INSERT isolation ----------
    console.log("\n▸ Test 2 · Tenant isolation (INSERT)");
    await asUser(userA, "owner-a@test.dev", async (ctx) => {
      const before = (await sql(
        `select count(*)::int c from public.customers where company_id = '${companyB}'`
      )).rows[0].c;
      const denied = await ctx.expectFail(`
          insert into public.customers (company_id, first_name, last_name, email)
          values ('${companyB}', 'Hacker', 'Intruso', 'hack@evil.dev')
      `);
      const after = (await sql(
        `select count(*)::int c from public.customers where company_id = '${companyB}'`
      )).rows[0].c;
      assert("cannot insert customer into another company",
        denied && before === after,
        `denied=${denied}`);
    });

    // ---------- 3. UPDATE isolation ----------
    console.log("\n▸ Test 3 · Tenant isolation (UPDATE)");
    await asUser(userA, "owner-a@test.dev", async () => {
      const r = await sql(`
        update public.companies
        set name = 'Hijacked'
        where id = '${companyB}'
        returning id
      `);
      assert("cannot update another company", r.rowCount === 0, `rowCount=${r.rowCount}`);
    });

    // ---------- 4. RBAC: sales cannot manage settings ----------
    console.log("\n▸ Test 4 · RBAC permission gates");
    await asUser(userSales, "sales-a@test.dev", async () => {
      const r = await sql(`
        update public.companies
        set currency = 'USD'
        where id = '${companyA}'
        returning id
      `);
      assert("sales cannot update company settings", r.rowCount === 0);
    });

    await asUser(userA, "owner-a@test.dev", async () => {
      const r = await sql(`
        update public.companies
        set currency = 'ARS'
        where id = '${companyA}'
        returning id
      `);
      assert("owner can update company settings", r.rowCount === 1);
    });

    await asUser(userSales, "sales-a@test.dev", async () => {
      const canCreate = (await sql(
        `select public.has_permission('${companyA}', 'orders', 'create') as ok`
      )).rows[0].ok;
      const canManageTeam = (await sql(
        `select public.has_permission('${companyA}', 'team', 'manage') as ok`
      )).rows[0].ok;
      assert("sales can create orders", canCreate === true);
      assert("sales cannot manage team", canManageTeam === false);
    });

    // ---------- 5. customers CRUD by permission ----------
    console.log("\n▸ Test 5 · Customer CRUD under RLS");
    let custAId;
    await asUser(userA, "owner-a@test.dev", async () => {
      const r = await sql(`
        insert into public.customers (company_id, first_name, last_name, email)
        values ('${companyA}', 'Ana', 'Cliente', 'ana@client.dev')
        returning id
      `);
      custAId = r.rows[0].id;
      assert("owner creates customer in own company", !!custAId);
    });

    await asUser(userSales, "sales-a@test.dev", async (ctx) => {
      const r = await sql(`select id from public.customers where company_id = '${companyA}'`);
      assert("sales reads company A customers", r.rowCount >= 1);
      const cross = await sql(`select id from public.customers where company_id = '${companyB}'`);
      const denied = await ctx.expectFail(`
          insert into public.customers (company_id, first_name, last_name)
          values ('${companyB}', 'X', 'Y')
      `);
      assert("sales cannot create customer in company B", denied && cross.rowCount === 0);
    });

    // ---------- 6. Portal customer scoping ----------
    console.log("\n▸ Test 6 · Portal customer scoping");
    // Link cust-a as customer of company A, cust-b as customer of company B
    await asUser(userA, "owner-a@test.dev", async () => {
      await sql(`update public.customers set user_id = '${userCustA}' where id = '${custAId}'`);
    });
    await asUser(userB, "owner-b@test.dev", async () => {
      await sql(`
        insert into public.customers (company_id, user_id, first_name, last_name, email, status)
        values ('${companyB}', '${userCustB}', 'Benito', 'Portal', 'cust-b@test.dev', 'active')
      `);
    });

    // Create orders for both — as the portal customers themselves (source=portal)
    let orderA, orderB;
    await asUser(userCustA, "cust-a@test.dev", async () => {
      const r = await sql(`
        insert into public.orders (company_id, customer_id, status, source, total, currency)
        values ('${companyA}', '${custAId}', 'pending', 'portal', 100, 'ARS')
        returning id
      `);
      orderA = r.rows[0].id;
    });
    await asUser(userCustB, "cust-b@test.dev", async () => {
      const custB = (await sql(
        `select id from public.customers where company_id = '${companyB}' and user_id = '${userCustB}'`
      )).rows[0].id;
      const r = await sql(`
        insert into public.orders (company_id, customer_id, status, source, total, currency)
        values ('${companyB}', '${custB}', 'pending', 'portal', 200, 'ARS')
        returning id
      `);
      orderB = r.rows[0].id;
    });

    await asUser(userCustA, "cust-a@test.dev", async () => {
      const r = await sql(`select id from public.orders`);
      assert("portal customer A sees only own order",
        r.rowCount === 1 && r.rows[0].id === orderA,
        `got ${r.rowCount}`);
      // Cannot see company B customers at all
      const c = await sql(`select id from public.customers`);
      const onlyOwn = c.rows.every((row) => row.id === custAId);
      assert("portal customer A sees only own customer row", onlyOwn && c.rowCount === 1);
    });

    await asUser(userCustB, "cust-b@test.dev", async () => {
      const r = await sql(`select id from public.orders`);
      assert("portal customer B sees only own order",
        r.rowCount === 1 && r.rows[0].id === orderB);
    });

    // ---------- 7. Platform admin visibility ----------
    console.log("\n▸ Test 7 · Platform admin");
    await asUser(userSuper, "super@foschi.dev", async () => {
      const r = await sql(`select id from public.companies order by name`);
      assert("platform admin sees both companies", r.rowCount === 2, `got ${r.rowCount}`);
      const p = await sql(`select public.is_platform_admin() as ok`);
      assert("is_platform_admin() true for super", p.rows[0].ok === true);
    });

    // ---------- 8. Invitations ----------
    console.log("\n▸ Test 8 · Invitation flow");
    const rawToken = randomBytes(24).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    const inviteEmail = "newbie@test.dev";
    const newUser = uuid();
    await mkUser(newUser, inviteEmail, "Newbie");

    await asUser(userA, "owner-a@test.dev", async () => {
      await sql(`
        insert into public.invitations (company_id, email, kind, role_id, token_hash, invited_by)
        values ('${companyA}', '${inviteEmail}', 'member',
                (select id from public.roles where key = 'manager' and company_id is null),
                '${tokenHash}', '${userA}')
      `);
    });

    // Wrong user cannot accept
    await asUser(userSales, "sales-a@test.dev", async (ctx) => {
      const err = await ctx.expectFail(
        `select public.accept_invitation('${rawToken}')`
      );
      assert("invitation rejected for wrong email", err);
    });

    await asUser(newUser, inviteEmail, async (ctx) => {
      const r = await sql(`select public.accept_invitation('${rawToken}') as cid`);
      assert("invitation accepted by invited user", r.rows[0].cid === companyA);
      const m = await sql(`
        select 1 from public.company_members
        where company_id = '${companyA}' and user_id = '${newUser}' and status = 'active'
      `);
      assert("invited user is now an active member", m.rowCount === 1);
      // replay must fail
      const replay = await ctx.expectFail(
        `select public.accept_invitation('${rawToken}')`
      );
      assert("invitation token cannot be reused", replay);
    });

    // ---------- 9. Slug conflict ----------
    console.log("\n▸ Test 9 · create_company validations");
    await asUser(userB, "owner-b@test.dev", async (ctx) => {
      const took = await ctx.expectFail(
        `select public.create_company('Dup', 'empresa-a')`
      );
      assert("duplicate slug rejected", took);
    });

    // ---------- 10. Automation idempotency ----------
    console.log("\n▸ Test 10 · Automation event idempotency");
    await asUser(userA, "owner-a@test.dev", async () => {
      await sql(`select public.emit_automation_event('${companyA}', 'order.created', '{"n":1}', 'dedupe-1')`);
      await sql(`select public.emit_automation_event('${companyA}', 'order.created', '{"n":2}', 'dedupe-1')`);
      const r = await sql(
        `select count(*)::int c from public.automation_events where dedupe_key = 'dedupe-1'`
      );
      assert("duplicate dedupe_key stored once", r.rows[0].c === 1, `got ${r.rows[0].c}`);
    });

    // ---------- 11. Module gating ----------
    console.log("\n▸ Test 11 · Module gating");
    await asUser(userA, "owner-a@test.dev", async () => {
      // disable 'crm' module if present, ensure can_access_module respects it
      await sql(`
        insert into public.company_modules (company_id, module_key, enabled)
        values ('${companyA}', 'crm', false)
        on conflict (company_id, module_key) do update set enabled = false
      `);
      const crm = (await sql(
        `select public.can_access_module('${companyA}', 'crm') as ok`
      )).rows[0].ok;
      const dash = (await sql(
        `select public.can_access_module('${companyA}', 'dashboard') as ok`
      )).rows[0].ok;
      assert("disabled module not accessible", crm === false);
      assert("enabled module accessible", dash === true);
    });

    // ---------- 12. Audit trail ----------
    console.log("\n▸ Test 12 · Audit logs");
    const auditCount = (await sql(
      `select count(*)::int c from public.audit_logs where company_id = '${companyA}'`
    )).rows[0].c;
    assert("audit log written on company creation/join", auditCount >= 1, `got ${auditCount}`);

    await asUser(userSales, "sales-a@test.dev", async () => {
      const r = await sql(`select id from public.audit_logs where company_id = '${companyA}'`);
      assert("sales with no audit.read sees no audit rows", r.rowCount === 0);
    });

    // ---------- summary ----------
    console.log(`\n${"=".repeat(50)}`);
    console.log(`RLS test results: ${passed} passed, ${failed} failed`);
    if (failures.length) {
      console.log("Failures:");
      failures.forEach((f) => console.log(`  - ${f}`));
    }
    console.log("=".repeat(50));
  } finally {
    await client.end();
    await ep.stop();
  }

  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
