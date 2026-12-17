import { useSession as readSession } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { hashAdmin, newSalt, normEmail, sha256Hex, verifyAdmin } from "./admin-crypto";

type AdminSession = { emailHash?: string };
const DUMMY = { pbkdf2_hash: "", double_hash: "", salt: "no-such-admin" };

// Built per call: env is injected per request on the server runtime.
function sessionConfig() {
  return { password: process.env["ADMIN_SESSION_SECRET"]!, name: "shamp2p-admin", maxAge: 60 * 30,
    cookie: { sameSite: "none" as const, secure: true, httpOnly: true, path: "/" } };
}

async function adminCount() {
  const { count, error } = await supabaseAdmin.from("admin_security").select("email_hash", { count: "exact", head: true });
  if (error) throw new Error("Admin lookup failed");
  return count ?? 0;
}

async function isAdmin() {
  const session = await readSession<AdminSession>(sessionConfig());
  const emailHash = session.data.emailHash;
  if (!emailHash) return false;
  const { data } = await supabaseAdmin.from("admin_security").select("email_hash").eq("email_hash", emailHash).maybeSingle();
  return Boolean(data);
}

async function panel() {
  const [settings, users, attempts] = await Promise.all([
    supabaseAdmin.from("market_settings").select("accounts_frozen,withdrawals_paused,daily_withdraw_limit").eq("id", "main").maybeSingle(),
    supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("admin_attempts").select("id,email,success,created_at").order("created_at", { ascending: false }).order("id").limit(8),
  ]);
  if (settings.error || !settings.data) throw new Error("Settings lookup failed");
  return {
    frozen: settings.data.accounts_frozen, paused: settings.data.withdrawals_paused, limit: settings.data.daily_withdraw_limit,
    users: users.count ?? 0,
    attempts: (attempts.data ?? []).map((a) => ({ id: a.id, email: a.email, success: a.success, at: a.created_at })),
  };
}

export async function getState() {
  if (await isAdmin()) return { status: "ok" as const, panel: await panel() };
  return { status: (await adminCount()) === 0 ? ("setup" as const) : ("login" as const) };
}

export async function login(email: string, password: string) {
  const mail = normEmail(email);
  const gate = await supabaseAdmin.rpc("admin_begin_attempt", { p_email: mail });
  if (gate.error) throw new Error("Admin gate failed");
  const slot = gate.data?.[0];
  if (!slot?.attempt_id) return { ok: false as const, lockedSeconds: slot?.locked_seconds ?? 60 };
  const emailHash = await sha256Hex(mail);
  const { data: row } = await supabaseAdmin.from("admin_security").select("pbkdf2_hash,double_hash,salt").eq("email_hash", emailHash).maybeSingle();
  // Always derive, so a wrong email takes as long as a wrong password.
  const good = (await verifyAdmin(password, row ?? DUMMY)) && Boolean(row);
  if (!good) return { ok: false as const, lockedSeconds: 0 };
  await supabaseAdmin.from("admin_attempts").update({ success: true }).eq("id", slot.attempt_id);
  const session = await readSession<AdminSession>(sessionConfig());
  await session.update({ emailHash });
  return { ok: true as const, lockedSeconds: 0 };
}

/** First-time setup: only while no admin exists, and only by the app's first registered account. */
export async function setup(userId: string, email: string, password: string) {
  if ((await adminCount()) > 0) return { ok: false as const, reason: "exists" as const };
  const { data: first } = await supabaseAdmin.from("profiles").select("id").order("created_at").order("id").limit(1).maybeSingle();
  if (!first || first.id !== userId) return { ok: false as const, reason: "not-owner" as const };
  const row = await hashAdmin(email, password, newSalt());
  const { error } = await supabaseAdmin.from("admin_security").insert(row);
  if (error) return { ok: false as const, reason: "exists" as const };
  const session = await readSession<AdminSession>(sessionConfig());
  await session.update({ emailHash: row.email_hash });
  return { ok: true as const, reason: null };
}

export async function logout() {
  const session = await readSession<AdminSession>(sessionConfig());
  await session.clear();
}

export async function setControls(patch: { frozen?: boolean; paused?: boolean }) {
  if (!(await isAdmin())) throw new Error("Unauthorized");
  const update: { accounts_frozen?: boolean; withdrawals_paused?: boolean } = {};
  if (patch.frozen !== undefined) update.accounts_frozen = patch.frozen;
  if (patch.paused !== undefined) update.withdrawals_paused = patch.paused;
  const { error } = await supabaseAdmin.from("market_settings").update(update).eq("id", "main");
  if (error) throw new Error("Update failed");
  return panel();
}
