(async () => {
  try {
    const response = await fetch("/api/maps/config", {cache:"no-store",signal:AbortSignal.timeout(5000)});
    const config = await response.json();
    if (!response.ok || config.embedConfigured !== true) return;
    for (const id of ["homeMap","officerMap"]) {
      const map = document.getElementById(id);
      if (!map) continue;
      const panel = document.createElement("div");
      panel.hidden = true;
      panel.style.marginTop = "12px";
      const button = document.createElement("button");
      button.type = "button"; button.className = "btn btn-outline btn-sm";
      button.textContent = "Google Maps preview";
      button.setAttribute("aria-expanded","false");
      const toolbar = map.previousElementSibling;
      if (toolbar) toolbar.append(button); else map.before(button);
      map.after(panel);
      button.addEventListener("click", () => {
        if (!panel.firstChild) {
          const frame = document.createElement("iframe");
          frame.title = "Google Maps Karachi"; frame.src = "/api/maps/embed";
          frame.width = "100%"; frame.height = "330"; frame.style.border = "0";
          frame.referrerPolicy = "strict-origin-when-cross-origin"; frame.allowFullscreen = true;
          panel.append(frame);
        }
        panel.hidden = !panel.hidden; button.setAttribute("aria-expanded", String(!panel.hidden));
      });
    }
  } catch { /* Existing map and direct Google Maps URLs remain usable. */ }
})();
