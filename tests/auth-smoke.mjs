// Run after npm run build. This mock never touches the user's Supabase or sends real emails.
// Optional --browser needs Playwright installed and Chromium available.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { translations, locales, rtlLocales } from "../public/auth-i18n.js";
const base = new URL("../", import.meta.url);
const user = { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "citizen@example.test", app_metadata: { provider: "email", providers: ["email"] }, user_metadata: { full_name: "Test Citizen", role: "authority" }, created_at: "2026-01-01T00:00:00Z" };
const officer = { ...user, id: "00000000-0000-4000-8000-000000000002", email: "officer@example.test", app_metadata: { ...user.app_metadata, role: "authority" }, user_metadata: { full_name: "Test Officer" } };
function token(account = user) { return [ { alg: "HS256", typ: "JWT" }, { sub: account.id, exp: Math.floor(Date.now()/1000)+3600, aud: "authenticated", role: "authenticated" } ].map(v=>Buffer.from(JSON.stringify(v)).toString("base64url")).join(".")+".mock"; }
const access = token();
const officerAccess = token(officer);
const refresh = "mock-refresh-token";
const session = { access_token: access, refresh_token: refresh, expires_in: 3600, expires_at: Math.floor(Date.now()/1000)+3600, token_type: "bearer", user };
const officerSession = { ...session, access_token: officerAccess, refresh_token: "officer-refresh-token", user: officer };
let recovered = 0; let updated = 0; let loggedOut = 0; let signedUp = 0;
const mock = createServer(async (req, res) => {
  const parts = [];
  for await (const chunk of req) parts.push(chunk);
  const body = parts.length ? JSON.parse(Buffer.concat(parts).toString()) : {};
  const path = new URL(req.url, "http://mock").pathname;
  const reply = (status, value) => { res.statusCode=status; res.setHeader("Content-Type","application/json"); res.end(value === undefined ? "" : JSON.stringify(value)); };
  if(path === "/auth/v1/token") {
    if (body.password && body.password !== "StrongPass!123") return reply(400,{message:"Invalid login credentials",code:"invalid_credentials"});
    return reply(200,body.email === officer.email || body.refresh_token === officerSession.refresh_token ? officerSession : session);
  }
  if(path === "/auth/v1/signup") { signedUp++; assert.equal(body.data.role,undefined); assert.equal(body.app_metadata,undefined); return reply(200,user); }
  if(path === "/auth/v1/recover") { recovered++; return reply(200,{}); }
  if(path === "/auth/v1/user") {
    if(![`Bearer ${access}`,`Bearer ${officerAccess}`].includes(req.headers.authorization)) return reply(401,{message:"Invalid token",code:"bad_jwt"});
    if(req.method === "PUT") { assert.equal(body.password,"NewStrongPass!123"); updated++; }
    return reply(200,req.headers.authorization === `Bearer ${officerAccess}` ? officer : user);
  }
  if(path === "/auth/v1/logout") { loggedOut++; return reply(204); }
  return reply(404,{message:"Unexpected mock endpoint"});
});
mock.listen(0,"127.0.0.1"); await once(mock,"listening");
const free = createServer(); free.listen(0,"127.0.0.1"); await once(free,"listening"); const port=free.address().port; await new Promise(r=>free.close(r));
const origin=`http://127.0.0.1:${port}`; let child;
async function start(configured=true) {
  const env = {...process.env, GEMINI_API_KEY:"", SUPABASE_SERVICE_ROLE_KEY:"", SUPABASE_SECRET_KEY:"", SUPABASE_ANON_KEY:"", SUPABASE_PUBLISHABLE_KEY:configured?"sb_publishable_mock_local_test":"", SUPABASE_URL:configured?`http://127.0.0.1:${mock.address().port}`:"", PORT:String(port), AUTH_PUBLIC_ORIGIN:origin};
  child=spawn(process.execPath,["dist/server.js"],{cwd:base,env,stdio:["ignore","ignore","inherit"]});
  for(let i=0;i<60;i++) { try { if((await fetch(`${origin}/api/auth/config`)).ok)return; } catch {} await new Promise(r=>setTimeout(r,100)); }
  throw Error("App failed to start");
}
async function stop() { if(child?.exitCode===null){child.kill();await once(child,"exit");} }
async function get(path,cookie) { return fetch(origin+path,{redirect:"manual",headers:cookie?{Cookie:cookie}:{}}); }
async function post(path,body,cookie,from=origin) {return fetch(origin+"/api/auth/"+path,{method:"POST",headers:{"Content-Type":"application/json",Origin:from,...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});}
function cookieOf(res){return res.headers.getSetCookie().map(x=>x.split(";")[0]).find(x=>/^sarkar_session=[0-9a-f]{64}$/.test(x));}
try {
  const html=await readFile(new URL("../public/auth.html",import.meta.url),"utf8");
  const keys=[...html.matchAll(/data-t="([^"]+)"/g)].map(m=>m[1]);
  for(const loc of locales) { for(const key of keys) assert.ok(translations[loc][key],`${loc}:${key}`); assert.equal(Object.keys(translations[loc]).length,Object.keys(translations.en).length); }
  assert.deepEqual([...rtlLocales],["ur","ps","sd"]);
  await start(false);
  assert.deepEqual(await (await get("/api/auth/config")).json(),{configured:false});
  assert.equal((await post("login",{email:user.email,password:"StrongPass!123",role:"citizen"})).status,503);
  assert.equal((await get("/dashboard")).headers.get("location"),"/citizen-login");
  await stop();
  await start();
  for(const path of ["/","/choose-role","/login","/citizen-login","/authority-login","/signup","/forgot-password","/reset-password","/auth/callback","/auth.css","/auth.js","/auth-i18n.js","/citizen","/portal-session.js"]) assert.equal((await get(path)).status,200,path);
  assert.equal((await get("/")).status,200);
  assert.equal((await get("/officer")).headers.get("location"),"/authority-login");
  assert.equal((await get("/officer.html")).headers.get("location"),"/authority-login");
  assert.equal((await get("/officer%2ehtml")).status,302);
  assert.equal((await get("/api/admin/complaints")).status,401);
  assert.equal((await get("/dashboard")).headers.get("location"),"/citizen-login");
  assert.equal((await post("login",{email:user.email,password:"wrong",role:"citizen"})).status,401);
  assert.equal((await post("login",{email:user.email,password:"StrongPass!123",role:"citizen"},undefined,"https://untrusted.example")).status,403);
  const badRole=await post("login",{email:user.email,password:"StrongPass!123",role:"authority"});assert.equal(badRole.status,403);assert.equal(cookieOf(badRole),undefined);
  const wrongAuthority=await post("login",{email:officer.email,password:"StrongPass!123",role:"citizen"});assert.equal(wrongAuthority.status,403);
  const login=await post("login",{email:user.email,password:"StrongPass!123",role:"citizen"}); assert.equal(login.status,200);const cookie=cookieOf(login);assert.ok(cookie);assert.ok(login.headers.getSetCookie().some(x=>x.includes("HttpOnly")&&x.includes("SameSite=Lax")));assert.deepEqual(await login.json(),{user:{name:"Test Citizen",email:user.email,role:"citizen"},destination:"/citizen"});
  assert.equal((await get("/dashboard",cookie)).status,200);
  assert.equal((await get("/api/auth/session",cookie)).status,200);
  assert.equal((await get("/",cookie)).headers.get("location"),"/citizen");
  assert.equal((await get("/officer",cookie)).headers.get("location"),"/citizen?notice=authorityOnly");
  assert.equal((await get("/officer.html",cookie)).status,302);
  assert.equal((await get("/api/admin/complaints",cookie)).status,403);
  assert.equal((await fetch(origin+"/api/admin/complaints/999999",{method:"DELETE",headers:{Cookie:cookie}})).status,403);
  const authorityLogin=await post("login",{email:officer.email,password:"StrongPass!123",role:"authority"});assert.equal(authorityLogin.status,200);const authorityCookie=cookieOf(authorityLogin);assert.ok(authorityCookie);assert.deepEqual(await authorityLogin.json(),{user:{name:"Test Officer",email:officer.email,role:"authority"},destination:"/officer"});
  assert.equal((await get("/officer",authorityCookie)).status,200);assert.equal((await get("/officer.html",authorityCookie)).status,200);assert.equal((await get("/api/admin/complaints",authorityCookie)).status,200);
  assert.equal((await get("/",authorityCookie)).headers.get("location"),"/officer");
  assert.equal((await fetch(origin+"/api/admin/complaints/999999",{method:"DELETE",headers:{Cookie:authorityCookie,Origin:"https://untrusted.example"}})).status,403);
  assert.equal((await post("logout",{},authorityCookie)).status,200);
  assert.equal((await post("reset-password",{password:"NewStrongPass!123"},cookie)).status,401);
  assert.equal((await post("signup",{name:"Test Citizen",email:user.email,password:"StrongPass!123",role:"authority",app_metadata:{role:"authority"}})).status,200);assert.equal(signedUp,1);
  assert.equal((await post("forgot-password",{email:user.email})).status,200);assert.equal(recovered,1);
  const recovery=await post("callback",{access_token:access,refresh_token:refresh,type:"recovery"});assert.equal(recovery.status,200);const recoveryCookie=cookieOf(recovery);assert.ok(recoveryCookie);assert.equal((await get("/dashboard",recoveryCookie)).headers.get("location"),"/reset-password");assert.equal((await get("/api/admin/complaints",recoveryCookie)).status,403);
  const reset=await post("reset-password",{password:"NewStrongPass!123"},recoveryCookie);assert.equal(reset.status,200);assert.equal(updated,1);assert.equal((await get("/api/auth/session",recoveryCookie)).status,401);
  assert.equal((await post("logout",{},cookie)).status,200);assert.equal((await get("/api/auth/session",cookie)).status,401);assert.ok(loggedOut>0);
  console.log("PASS: role landing and separate role pages, citizen/authority login destinations, trusted app_metadata role only (spoofed user_metadata rejected), role mismatch and signup injection denial, officer HTML and admin API denied to unauthenticated/citizen/recovery sessions, allowed to verified authority, CSRF guard, five complete locale dictionaries/RTL, signup/forgot/reset/logout (isolated mock).");
  if(process.argv.includes("--browser")){
    const {chromium}=createRequire(import.meta.url)("playwright");const executablePath=process.env.CHROMIUM_PATH||(existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined);const browser=await chromium.launch({executablePath,headless:true,args:["--no-sandbox"]});
    try{const page=await browser.newPage({viewport:{width:1280,height:800}});const faults=[];page.on("pageerror",e=>faults.push(e.message));await page.goto(origin+"/citizen-login");await page.waitForFunction(()=>!document.querySelector('#loginForm button[type="submit"]').disabled);
    for(const loc of locales){await page.selectOption("#language",loc);assert.equal(await page.locator("html").getAttribute("dir"),rtlLocales.has(loc)?"rtl":"ltr");assert.equal(await page.locator("#formTitle").innerText(),translations[loc].citizenLoginTitle);}
    await page.reload();assert.equal(await page.locator("html").getAttribute("lang"),"sd");await page.selectOption("#language","en");
    await page.locator('#loginForm input[name="email"]').fill(user.email);await page.locator('#loginForm input[name="password"]').fill("StrongPass!123");await page.locator('#loginForm .password-toggle').click();assert.equal(await page.locator('#loginForm input[name="password"]').getAttribute("type"),"text");
    await Promise.all([page.waitForURL("**/citizen"),page.locator('#loginForm button[type="submit"]').click()]);await page.goto(origin+"/dashboard");await page.locator("#dashboard").waitFor({state:"visible"});assert.equal(await page.locator("#displayName").innerText(),"Test Citizen");
    await page.setViewportSize({width:375,height:812});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
    await page.selectOption("#language","ur");assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
    await Promise.all([page.waitForURL(origin+"/"),page.locator("#logout").click()]);await page.selectOption("#language","en");await page.goto(origin+"/signup");await page.waitForFunction(()=>!document.querySelector('#signupForm button[type="submit"]').disabled);assert.ok(await page.locator("#signupForm").isVisible());
    await page.goto(origin+"/forgot-password");await page.waitForFunction(()=>!document.querySelector('#forgotForm button[type="submit"]').disabled);await page.locator('#forgotForm input[name="email"]').fill(user.email);await page.locator('#forgotForm button[type="submit"]').click();await page.locator("#notice").waitFor({state:"visible"});assert.equal(await page.locator("#notice").innerText(),translations.en.resetSent);
    assert.deepEqual(faults,[]);console.log("PASS: Chromium desktop/mobile UI, 5 languages, locale persistence, password visibility, login → dashboard → logout, forgot-password confirmation, no horizontal overflow in mobile English/Urdu.");
    }finally{await browser.close();}
  }
}finally{await stop();await new Promise(r=>mock.close(r));}
