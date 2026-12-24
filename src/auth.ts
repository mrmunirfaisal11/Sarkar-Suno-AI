import { randomBytes } from "node:crypto";
import { createClient, type Session, type User } from "@supabase/supabase-js";
import type { Express, Request, Response } from "express";
import { z } from "zod";

const cookieName = "sarkar_session";
const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
const sessions = new Map<string, { session: Session; expires: number; recovery: boolean }>();
const attempts = new Map<string, { count: number; until: number }>();

function configuration() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.SUPABASE_ANON_KEY?.trim();
  if (!url || !key || /your[-_]|placeholder|^</i.test(url) || /your[-_]|placeholder|^</i.test(key)) return null;
  // A secret or service-role key must never be used for ordinary citizen auth.
  if (key.startsWith("sb_secret_") || key === process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || key === process.env.SUPABASE_SECRET_KEY?.trim()) return null;
  try {
    const payload = key.split(".")[1];
    if (payload && JSON.parse(Buffer.from(payload, "base64url").toString()).role === "service_role") return null;
  } catch { /* Publishable keys are not JWTs. */ }
  return { url, key };
}

function client() {
  const config = configuration();
  if (!config) return null;
  return createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, flowType: "implicit" },
  });
}

function publicOrigin(port: number): string {
  const value = process.env.AUTH_PUBLIC_ORIGIN?.trim() || `http://localhost:${port}`;
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("Invalid AUTH_PUBLIC_ORIGIN");
  return url.origin;
}
function cookieOptions(origin: string) {
  return { httpOnly: true, sameSite: "lax" as const, secure: origin.startsWith("https:"), path: "/" };
}
function sessionId(req: Request): string | undefined {
  const raw = req.headers.cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  return raw && /^[a-f0-9]{64}$/.test(raw) ? raw : undefined;
}
function clearSession(req: Request, res: Response, origin: string) {
  const id = sessionId(req);
  if (id) sessions.delete(id);
  res.clearCookie(cookieName, cookieOptions(origin));
}
function issueSession(req: Request, res: Response, origin: string, session: Session, recovery = false) {
  clearSession(req, res, origin);
  const now = Date.now();
  for (const [id, value] of sessions) if (value.expires <= now) sessions.delete(id);
  while (sessions.size >= 5000) sessions.delete(sessions.keys().next().value!);
  const id = randomBytes(32).toString("hex");
  sessions.set(id, { session, expires: now + sessionLifetime, recovery });
  res.cookie(cookieName, id, { ...cookieOptions(origin), maxAge: sessionLifetime });
}
async function currentSession(req: Request, res: Response, origin: string) {
  const id = sessionId(req);
  const record = id ? sessions.get(id) : undefined;
  const auth = client();
  if (!record || record.expires <= Date.now() || !auth) {
    clearSession(req, res, origin);
    return null;
  }
  if (!record.session.expires_at || record.session.expires_at * 1000 <= Date.now() + 30_000) {
    const { data, error } = await auth.auth.refreshSession({ refresh_token: record.session.refresh_token });
    if (error || !data.session) { clearSession(req, res, origin); return null; }
    record.session = data.session;
  }
  const { data, error } = await auth.auth.getUser(record.session.access_token);
  if (error || !data.user) { clearSession(req, res, origin); return null; }
  return { ...record, user: data.user };
}
type AccountRole = "citizen" | "authority";
// This authorization decision uses only Supabase server-controlled app_metadata.
// Do not use user_metadata, signup form fields or a client-selected role as proof.
function accountRole(user: User): AccountRole {
  return user.app_metadata?.role === "authority" ? "authority" : "citizen";
}
function destination(user: User): string {
  return accountRole(user) === "authority" ? "/officer" : "/citizen";
}
function safeUser(user: User) {
  return { name: typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "", email: user.email ?? "", role: accountRole(user) };
}
function providerError(error: { code?: string; status?: number } | null): string {
  if (error?.code === "email_not_confirmed") return "emailUnconfirmed";
  if (error?.status === 429 || error?.code?.includes("rate_limit")) return "rateLimit";
  if (error?.code === "weak_password") return "weakPassword";
  if (error?.code === "user_already_exists" || error?.code === "email_exists") return "signupCheckEmail";
  if (!error?.status || error.status >= 500) return "serviceUnavailable";
  return "invalidCredentials";
}
function failure(res: Response, code: string, status = 400) { res.status(status).json({ error: code }); }
const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const password = z.string().min(8).max(128);
const loginSchema = z.object({ email, password: z.string().min(1).max(128), role: z.enum(["citizen", "authority"]) });
const signupSchema = z.object({ email, password, name: z.string().trim().min(2).max(80) });

export function installAuth(app: Express, port: number, publicDir: string) {
  const origin = publicOrigin(port);
  app.use("/api/auth", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    // Refuse cross-site form posts and require JSON. Same-origin fetch works locally.
    if (req.method !== "GET") {
      const requestOrigin = req.get("Origin");
      const sameRequestOrigin = `${req.protocol}://${req.get("host")}`;
      if ((requestOrigin && requestOrigin !== origin && requestOrigin !== sameRequestOrigin) || !req.is("application/json")) {
        failure(res, "invalidRequest", 403); return;
      }
      const now = Date.now();
      const ip = req.ip || "unknown";
      for (const [key, v] of attempts) if (v.until < now) attempts.delete(key);
      if (attempts.size > 5000 && !attempts.has(ip)) { failure(res, "rateLimit", 429); return; }
      const rate = attempts.get(ip) || { count: 0, until: now + 10 * 60_000 };
      if (++rate.count > 30) { failure(res, "rateLimit", 429); return; }
      attempts.set(ip, rate);
      if (!configuration()) { failure(res, "notConfigured", 503); return; }
    }
    next();
  });
  app.get("/api/auth/config", (_req, res) => res.json({ configured: Boolean(configuration()) }));
  app.get("/api/auth/session", async (req, res) => {
    try {
      const record = await currentSession(req, res, origin);
      if (!record) { failure(res, "notSignedIn", 401); return; }
      res.json({ user: safeUser(record.user), recovery: record.recovery });
    } catch { failure(res, "serviceUnavailable", 503); }
  });
  app.post("/api/auth/login", async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) { failure(res, "invalidForm"); return; }
    try {
      const auth = client()!;
      const { email, password, role } = parsed.data;
      const { data, error } = await auth.auth.signInWithPassword({ email, password });
      if (error || !data.session || !data.user) { failure(res, providerError(error), 401); return; }
      const { data: verified, error: verifyError } = await auth.auth.getUser(data.session.access_token);
      if (verifyError || !verified.user) { failure(res, "invalidCredentials", 401); return; }
      if (accountRole(verified.user) !== role) { await auth.auth.signOut({ scope: "local" }).catch(() => undefined); failure(res, "roleMismatch", 403); return; }
      issueSession(req, res, origin, data.session);
      res.json({ user: safeUser(verified.user), destination: destination(verified.user) });
    } catch { failure(res, "serviceUnavailable", 503); }
  });
  app.post("/api/auth/signup", async (req, res) => {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) { failure(res, "invalidForm"); return; }
    try {
      const { name, email, password } = parsed.data;
      const { data, error } = await client()!.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: `${origin}/auth/callback` } });
      if (error) { failure(res, providerError(error)); return; }
      if (data.session && data.user) {
        if (accountRole(data.user) !== "citizen") { failure(res, "roleMismatch", 403); return; }
        issueSession(req, res, origin, data.session);
        res.json({ user: safeUser(data.user), destination: "/citizen" });
      } else res.json({ verificationRequired: true });
    } catch { failure(res, "serviceUnavailable", 503); }
  });
  app.post("/api/auth/forgot-password", async (req, res) => {
    const value = email.safeParse(req.body?.email);
    if (!value.success) { failure(res, "invalidForm"); return; }
    try {
      const { error } = await client()!.auth.resetPasswordForEmail(value.data, { redirectTo: `${origin}/auth/callback` });
      if (error && (error.status === 429 || !error.status || error.status >= 500)) { failure(res, providerError(error), error.status === 429 ? 429 : 503); return; }
      // Do not reveal whether an account exists.
      res.json({ sent: true });
    } catch { failure(res, "serviceUnavailable", 503); }
  });
  app.post("/api/auth/callback", async (req, res) => {
    const schema = z.object({ access_token: z.string().min(1).max(8192), refresh_token: z.string().min(1).max(8192), type: z.enum(["recovery", "signup", "email", "magiclink", "invite", "email_change"]).optional() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) { failure(res, "badLink"); return; }
    try {
      const { access_token, refresh_token, type } = parsed.data;
      const auth = client()!;
      const { data, error } = await auth.auth.setSession({ access_token, refresh_token });
      if (error || !data.session || !data.user) { failure(res, "badLink", 401); return; }
      const { data: verified, error: verifyError } = await auth.auth.getUser(data.session.access_token);
      if (verifyError || !verified.user) { failure(res, "badLink", 401); return; }
      issueSession(req, res, origin, data.session, type === "recovery");
      res.json({ recovery: type === "recovery", destination: destination(verified.user), role: accountRole(verified.user) });
    } catch { failure(res, "serviceUnavailable", 503); }
  });
  app.post("/api/auth/reset-password", async (req, res) => {
    const parsed = password.safeParse(req.body?.password);
    if (!parsed.success) { failure(res, "invalidForm"); return; }
    try {
      const record = await currentSession(req, res, origin);
      if (!record?.recovery) { failure(res, "badLink", 401); return; }
      const auth = client()!;
      const { error: setError } = await auth.auth.setSession({ access_token: record.session.access_token, refresh_token: record.session.refresh_token });
      if (setError) { failure(res, "badLink", 401); return; }
      const { error } = await auth.auth.updateUser({ password: parsed.data });
      if (error) { failure(res, providerError(error)); return; }
      await auth.auth.signOut({ scope: "local" }).catch(() => undefined);
      clearSession(req, res, origin);
      res.json({ updated: true, role: accountRole(record.user) });
    } catch { failure(res, "serviceUnavailable", 503); }
  });
  app.post("/api/auth/logout", async (req, res) => {
    const id = sessionId(req);
    const record = id && sessions.get(id);
    clearSession(req, res, origin);
    if (record) {
      try {
        const auth = client()!;
        const { error } = await auth.auth.setSession({ access_token: record.session.access_token, refresh_token: record.session.refresh_token });
        if (!error) await auth.auth.signOut({ scope: "local" });
      } catch { /* Local session has already been destroyed. */ }
    }
    res.json({ ok: true });
  });
  // Protect privileged officer APIs BEFORE the complaint-admin handlers are registered.
  app.use("/api/admin", async (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      const record = await currentSession(req, res, origin);
      if (!record) { failure(res, "notSignedIn", 401); return; }
      if (record.recovery || accountRole(record.user) !== "authority") { failure(res, "authorityOnly", 403); return; }
      if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
        const requestOrigin = req.get("Origin");
        const sameRequestOrigin = `${req.protocol}://${req.get("host")}`;
        if (requestOrigin && requestOrigin !== origin && requestOrigin !== sameRequestOrigin) { failure(res, "invalidRequest", 403); return; }
      }
      next();
    } catch { failure(res, "serviceUnavailable", 503); }
  });
  app.get(["/officer", "/officer.html"], async (req, res) => {
    try {
      const record = await currentSession(req, res, origin);
      if (!record || record.recovery) { res.redirect("/authority-login"); return; }
      if (accountRole(record.user) !== "authority") { res.redirect("/citizen?notice=authorityOnly"); return; }
      res.setHeader("Cache-Control", "no-store");
      res.sendFile(`${publicDir}/officer.html`);
    } catch { res.redirect("/authority-login"); }
  });
  app.get(["/login", "/citizen-login", "/authority-login", "/choose-role", "/signup", "/forgot-password", "/reset-password", "/auth/callback"], (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.sendFile(`${publicDir}/auth.html`);
  });
  app.get("/dashboard", async (req, res) => {
    try {
      const record = await currentSession(req, res, origin);
      if (!record) { res.redirect("/citizen-login"); return; }
      if (record.recovery) { res.redirect("/reset-password"); return; }
      if (accountRole(record.user) === "authority") { res.redirect("/officer"); return; }
      res.setHeader("Cache-Control", "no-store");
      res.sendFile(`${publicDir}/auth.html`);
    } catch { res.redirect("/login"); }
  });
  app.get("/", async (req, res) => {
    try {
      const record = await currentSession(req, res, origin);
      if (record) { res.redirect(record.recovery ? "/reset-password" : destination(record.user)); return; }
      res.setHeader("Cache-Control", "no-store");
      res.sendFile(`${publicDir}/auth.html`);
    } catch { res.setHeader("Cache-Control", "no-store"); res.sendFile(`${publicDir}/auth.html`); }
  });
  app.get("/citizen", (_req, res) => res.sendFile(`${publicDir}/index.html`));
}
