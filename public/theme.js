// Shared Light / Dark mode toggle (White/Light mode is default!)
const THEME_KEY = "sarkar_suno_theme";

export function applyTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  if (next === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  localStorage.setItem(THEME_KEY, next);
  updateToggleButtons(next);
}

function updateToggleButtons(theme) {
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
    btn.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
    );
  });
}

export function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const initial = saved === "dark" ? "dark" : "light";
  applyTheme(initial);

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const current =
        document.documentElement.getAttribute("data-theme") === "dark"
          ? "dark"
          : "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });
  });
}
