import { locales, rtlLocales, translations } from "/auth-i18n.js?v=auth3";
const $ = (selector) => document.querySelector(selector);
const get = (id) => document.getElementById(id);
const route = location.pathname.replace(/\/$/, "") || "/";
const roleLanding = route === "/" || route === "/choose-role";
const selectedRole = route === "/authority-login" || (route === "/forgot-password" && new URLSearchParams(location.search).get("role") === "authority") ? "authority" : "citizen";
const loginRoute = selectedRole === "authority" ? "/authority-login" : "/citizen-login";
const permittedDestination = (value) => value === "/officer" ? "/officer" : "/citizen";
const pages = {
  "/login": ["citizenLoginTitle", "citizenLoginSubtitle", "loginForm"],
  "/citizen-login": ["citizenLoginTitle", "citizenLoginSubtitle", "loginForm"],
  "/authority-login": ["authorityLoginTitle", "authorityLoginSubtitle", "loginForm"],
  "/signup": ["signupTitle", "signupSubtitle", "signupForm"],
  "/forgot-password": ["forgotTitle", "forgotSubtitle", "forgotForm"],
  "/reset-password": ["resetTitle", "resetSubtitle", "resetForm"],
  "/auth/callback": ["callbackTitle", "callbackSubtitle", null],
};
let storedLocale;
try { storedLocale = localStorage.getItem("sarkar_locale"); } catch { /* Storage can be restricted. */ }
let locale = locales.includes(storedLocale) ? storedLocale : "en";
let noticeKey = "";
let dashboardNoticeKey = "";
let configured = false;
const t = (key) => translations[locale][key] || translations.en[key] || "";
const routePage = pages[route] || pages["/login"];

function setLanguage(next) {
  if (!locales.includes(next)) return;
  locale = next;
  document.documentElement.lang = locale;
  document.documentElement.dir = rtlLocales.has(locale) ? "rtl" : "ltr";
  get("language").value = locale;
  get("language").setAttribute("aria-label", t("language"));
  try { localStorage.setItem("sarkar_locale", locale); } catch { /* No storage */ }
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  if (route !== "/dashboard" && !roleLanding) {
    get("formTitle").textContent = t(routePage[0]);
    get("formSubtitle").textContent = t(routePage[1]);
  }
  if (noticeKey) get("notice").textContent = t(noticeKey);
  if (dashboardNoticeKey) get("dashboardNotice").textContent = t(dashboardNoticeKey);
  document.querySelectorAll(".password-toggle").forEach((b) => b.textContent = t(b.getAttribute("aria-pressed") === "true" ? "hide" : "show"));
  get("roleTabs").setAttribute("aria-label", t("roleSubtitle"));
  document.title = `${roleLanding ? t("roleTitle") : route === "/dashboard" ? t("dashboard") : t(routePage[0])} | Sarkar Suno AI`;
}
if (selectedRole === "authority") document.querySelector(".form-head .form-kicker").dataset.t = "authorityPortal";
get("language").addEventListener("change", (event) => setLanguage(event.target.value));
get("year").textContent = String(new Date().getFullYear());
setLanguage(locale);

function notice(key, type = "error") {
  const el = get("notice");
  noticeKey = key;
  el.hidden = !key;
  el.textContent = t(key);
  el.classList.toggle("notice-error", type === "error");
}
function dashNotice(key) {
  dashboardNoticeKey = key;
  const el = get("dashboardNotice");
  el.hidden = !key;
  el.classList.add("notice-error");
  el.textContent = t(key);
}
async function request(endpoint, body) {
  const response = await fetch(`/api/auth/${endpoint}`, body === undefined ? { credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(15000) } : {
    method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(15000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.error === "string" && translations.en[data.error] ? data.error : "serviceUnavailable");
  return data;
}
function enableForms(enabled) {
  document.querySelectorAll(".auth-form button[type=submit]").forEach((b) => b.disabled = !enabled);
}
function invalid(input, key) {
  input.setAttribute("aria-invalid", "true");
  input.focus();
  notice(key);
  return false;
}
function validate(form, data) {
  for (const input of form.querySelectorAll("input")) input.removeAttribute("aria-invalid");
  if (form.elements.name && data.name.trim().length < 2) return invalid(form.elements.name, "invalidForm");
  if (form.elements.email && (!data.email || !form.elements.email.validity.valid)) return invalid(form.elements.email, "invalidEmail");
  if (form.elements.password) {
    const minimum = form.id === "loginForm" ? 1 : 8;
    if (data.password.length < minimum || data.password.length > 128) return invalid(form.elements.password, minimum === 1 ? "invalidForm" : "weakPassword");
  }
  if (form.elements.confirmation && data.password !== data.confirmation) return invalid(form.elements.confirmation, "passwordMismatch");
  return true;
}
for (const button of document.querySelectorAll(".password-toggle")) {
  button.addEventListener("click", () => {
    const input = button.parentElement.querySelector("input");
    const visible = input.type === "password";
    input.type = visible ? "text" : "password";
    button.setAttribute("aria-pressed", String(visible));
    button.textContent = t(visible ? "hide" : "show");
  });
}
for (const form of document.querySelectorAll(".auth-form")) {
  form.addEventListener("input", (event) => event.target.removeAttribute("aria-invalid"));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    notice("");
    if (!configured) { notice("notConfigured"); return; }
    const data = Object.fromEntries(new FormData(form));
    if (typeof data.email === "string") data.email = data.email.trim();
    if (typeof data.name === "string") data.name = data.name.trim();
    if (!validate(form, data)) return;
    delete data.confirmation;
    const submit = form.querySelector('button[type="submit"]');
    const label = submit.dataset.t;
    submit.dataset.t = "loading"; submit.textContent = t("loading"); submit.disabled = true;
    form.setAttribute("aria-busy", "true");
    try {
      if (form.id === "loginForm") {
        const result = await request("login", { ...data, role: selectedRole });
        location.replace(permittedDestination(result.destination));
      } else if (form.id === "signupForm") {
        const result = await request("signup", data);
        if (result.verificationRequired) { form.reset(); location.replace("/citizen-login?notice=signupCheckEmail"); }
        else location.replace("/citizen");
      } else if (form.id === "forgotForm") {
        await request("forgot-password", data);
        form.reset(); notice("resetSent", "success");
      } else {
        const result = await request("reset-password", data);
        location.replace(`${result.role === "authority" ? "/authority-login" : "/citizen-login"}?notice=passwordUpdated`);
      }
    } catch (err) { notice(err.message in translations.en ? err.message : "serviceUnavailable"); }
    finally {
      delete form.dataset.busy; form.removeAttribute("aria-busy");
      submit.dataset.t = label; submit.textContent = t(label); submit.disabled = !configured;
    }
  });
}

async function boot() {
  enableForms(false);
  if (roleLanding) { get("roleLanding").hidden = false; return; }
  if (route !== "/dashboard") get("authLayout").hidden = false;
  const isLogin = routePage[2] === "loginForm";
  get("roleTabs").hidden = !isLogin;
  for (const link of get("roleTabs").querySelectorAll("[data-role]")) {
    if (link.dataset.role === selectedRole) link.setAttribute("aria-current", "page");
  }
  get("forgotLink").href = `/forgot-password?role=${selectedRole}`;
  document.querySelectorAll("[data-back-login]").forEach((link) => link.href = loginRoute);
  get("signUpSwitch").hidden = selectedRole === "authority";
  get("authorityNote").hidden = !(selectedRole === "authority" && isLogin);
  get("guestArea").hidden = selectedRole === "authority";
  // The recovery/confirmation email carries tokens only in a fragment. Remove it
  // from history immediately before any network operation; do not persist tokens.
  if (route === "/auth/callback") {
    get("loginForm").hidden = true;
    const fragment = new URLSearchParams(location.hash.substring(1));
    const query = new URLSearchParams(location.search);
    history.replaceState(null, "", "/auth/callback");
    get("callbackActions").hidden = false;
    if (fragment.has("error") || query.has("error") || !fragment.has("access_token") || !fragment.has("refresh_token")) { notice("badLink"); return; }
    try {
      const data = await request("callback", {
        access_token: fragment.get("access_token"), refresh_token: fragment.get("refresh_token"), type: fragment.get("type") || "email",
      });
      location.replace(data.recovery ? "/reset-password" : permittedDestination(data.destination));
    } catch (err) { notice(err.message in translations.en ? err.message : "badLink"); }
    return;
  }
  if (route === "/dashboard") {
    get("authLayout").hidden = true;
    try {
      const { user, recovery } = await request("session");
      if (recovery) { location.replace("/reset-password"); return; }
      if (user.role === "authority") { location.replace("/officer"); return; }
      const name = user.name || user.email || t("accountFallback");
      get("displayName").textContent = name;
      get("profileName").textContent = name;
      get("profileEmail").textContent = user.email;
      get("avatar").textContent = Array.from(name)[0]?.toUpperCase() || "U";
      get("authLayout").hidden = true; get("dashboard").hidden = false; get("logout").hidden = false; get("headerGuest").hidden = true;
      get("logout").addEventListener("click", async () => {
        const button = get("logout"); button.disabled = true; dashNotice("");
        try { await request("logout", {}); location.replace("/"); }
        catch { dashNotice("logoutFailed"); } finally { button.disabled = false; }
      });
    } catch { location.replace("/"); }
    return;
  }
  for (const form of document.querySelectorAll(".auth-form")) form.hidden = form.id !== routePage[2];
  try { configured = (await request("config")).configured === true; }
  catch { notice("serviceUnavailable"); }
  get("configuration").hidden = configured;
  if (!configured) return;
  if (route === "/reset-password") {
    try {
      const session = await request("session");
      if (!session.recovery) { notice("badLink"); return; }
    } catch { notice("badLink"); return; }
  }
  enableForms(true);
  if (isLogin) {
    const message = new URLSearchParams(location.search).get("notice");
    if (["signupCheckEmail", "passwordUpdated"].includes(message)) {
      notice(message, "success"); history.replaceState(null, "", loginRoute);
    }
  }
}
boot();
