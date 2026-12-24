// Small bridge for the existing citizen/officer pages; authorization stays server-side.
const signOut = document.getElementById("portalLogout");
const account = document.getElementById("portalAccountLink");
async function restorePortalSession() {
  try {
    const res = await fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) return;
    const { user, recovery } = await res.json();
    if (!user || recovery) return;
    if (signOut) { signOut.hidden = false; signOut.classList.remove("hidden"); }
    if (account) { account.href = user.role === "authority" ? "/officer" : "/dashboard"; account.textContent = "👤 My Account"; }
  } catch { /* Public citizen pages remain readable if the auth service is down. */ }
}
signOut?.addEventListener("click", async () => {
  signOut.disabled = true;
  try {
    const res = await fetch("/api/auth/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", credentials: "same-origin", cache: "no-store" });
    if (!res.ok) throw new Error();
    location.replace("/");
  } catch { signOut.textContent = "Retry sign out"; signOut.disabled = false; }
});
restorePortalSession();

if (new URLSearchParams(location.search).get("notice") === "authorityOnly") {
  const alert = document.getElementById("toast");
  if (alert) { alert.textContent = "Authority portal is restricted to approved officer accounts."; alert.className = "toast toast-error"; setTimeout(() => alert.classList.add("hidden"), 4800); }
  history.replaceState(null, "", location.pathname + location.hash);
}
