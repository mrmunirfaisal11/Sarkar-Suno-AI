import { initTheme } from "/theme.js";
import { KarachiMapController } from "/map.js";

const state = {
  complaints: [],
  selectedId: null,
  statusFilter: "All",
  heatmapOn: false,
};

const officerMap = new KarachiMapController("officerMap");

const els = {
  admTotal: document.getElementById("admTotal"),
  admPending: document.getElementById("admPending"),
  admProgress: document.getElementById("admProgress"),
  admResolved: document.getElementById("admResolved"),
  admVerified: document.getElementById("admVerified"),
  admStatusFilter: document.getElementById("admStatusFilter"),
  admHeatmapBtn: document.getElementById("admHeatmapBtn"),
  queueBody: document.getElementById("queueBody"),

  inspectorEmpty: document.getElementById("inspectorEmpty"),
  inspectorContent: document.getElementById("inspectorContent"),
  insTitle: document.getElementById("insTitle"),
  insMeta: document.getElementById("insMeta"),
  insStatusBadge: document.getElementById("insStatusBadge"),
  insDesc: document.getElementById("insDesc"),
  insCitizen: document.getElementById("insCitizen"),
  insBeforeImg: document.getElementById("insBeforeImg"),
  insBeforeEmpty: document.getElementById("insBeforeEmpty"),
  insAfterImg: document.getElementById("insAfterImg"),
  insAfterEmpty: document.getElementById("insAfterEmpty"),
  insAiBox: document.getElementById("insAiBox"),

  form: document.getElementById("officerActionForm"),
  insStatus: document.getElementById("insStatus"),
  insPriority: document.getElementById("insPriority"),
  insOfficer: document.getElementById("insOfficer"),
  insAfterFile: document.getElementById("insAfterFile"),
  insNote: document.getElementById("insNote"),
  saveOfficerBtn: document.getElementById("saveOfficerBtn"),
  aiCompareBtn: document.getElementById("aiCompareBtn"),
  deleteBtn: document.getElementById("deleteBtn"),

  toast: document.getElementById("toast"),
};

let toastTimer = null;
function showToast(msg, type = "info") {
  els.toast.textContent = msg;
  els.toast.className = `toast ${type === "error" ? "toast-error" : type === "success" ? "toast-success" : ""}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 5000);
}

function statusClass(status) {
  return `status-${status.replace(/\s+/g, "")}`;
}

function getSelected() {
  return state.complaints.find((c) => c.id === state.selectedId) ?? null;
}

async function loadQueue() {
  const res = await fetch("/api/admin/complaints");
  const data = await res.json();
  state.complaints = Array.isArray(data.complaints) ? data.complaints : [];
  const s = data.stats;
  if (s) {
    els.admTotal.textContent = String(s.total);
    els.admPending.textContent = String(s.pending);
    els.admProgress.textContent = String(s.inProgress);
    els.admResolved.textContent = String(s.resolved);
    els.admVerified.textContent = `${s.verified} / ${s.reopened}`;
  }
  if (!state.selectedId && state.complaints.length > 0) {
    state.selectedId = state.complaints[0].id;
  }
  renderQueue();
  renderInspector();
  renderMap();
}

function renderMap() {
  officerMap.render(state.complaints, {
    heatmap: state.heatmapOn,
    onSelect: (c) => {
      state.selectedId = c.id;
      renderQueue();
      renderInspector();
    },
  });
}

function renderQueue() {
  els.queueBody.innerHTML = "";
  const rows =
    state.statusFilter === "All"
      ? state.complaints
      : state.complaints.filter((c) => c.status === state.statusFilter);

  for (const c of rows) {
    const tr = document.createElement("tr");
    tr.className = `queue-row ${c.id === state.selectedId ? "selected" : ""}`;
    tr.addEventListener("click", () => {
      state.selectedId = c.id;
      renderQueue();
      renderInspector();
    });

    const cells = [
      c.displayId,
      c.category,
      c.area,
      `<span class="badge prio-${c.priority}">${c.priority}</span>`,
      `<span class="badge ${statusClass(c.status)}">${c.status}</span>`,
      c.assignedOfficer || "—",
    ];

    cells.forEach((content, idx) => {
      const td = document.createElement("td");
      if (idx === 3 || idx === 4) {
        td.innerHTML = content;
      } else {
        td.textContent = content;
      }
      tr.appendChild(td);
    });

    els.queueBody.appendChild(tr);
  }
}

function renderInspector() {
  const c = getSelected();
  if (!c) {
    els.inspectorEmpty.classList.remove("hidden");
    els.inspectorContent.classList.add("hidden");
    return;
  }

  els.inspectorEmpty.classList.add("hidden");
  els.inspectorContent.classList.remove("hidden");

  els.insTitle.textContent = `${c.displayId} • ${c.category}`;
  els.insMeta.textContent = `${c.area} (${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}) • ${c.department}`;
  els.insStatusBadge.className = `badge ${statusClass(c.status)}`;
  els.insStatusBadge.textContent = c.status;
  els.insDesc.textContent = c.description;
  els.insCitizen.textContent = `${c.citizenName} • ${c.citizenPhone}`;

  if (c.beforePhoto) {
    els.insBeforeImg.src = c.beforePhoto;
    els.insBeforeImg.classList.remove("hidden");
    els.insBeforeEmpty.classList.add("hidden");
  } else {
    els.insBeforeImg.classList.add("hidden");
    els.insBeforeEmpty.classList.remove("hidden");
  }

  if (c.afterPhoto) {
    els.insAfterImg.src = c.afterPhoto;
    els.insAfterImg.classList.remove("hidden");
    els.insAfterEmpty.classList.add("hidden");
  } else {
    els.insAfterImg.classList.add("hidden");
    els.insAfterEmpty.classList.remove("hidden");
  }

  if (c.aiVerification) {
    const v = c.aiVerification;
    els.insAiBox.classList.remove("hidden");
    els.insAiBox.innerHTML = "";
    const title = document.createElement("strong");
    title.textContent = `✨ Gemini AI: ${v.recommendation} (${v.resolutionScore}%)`;
    const body = document.createElement("div");
    body.style.marginTop = "4px";
    body.textContent = v.summary;
    els.insAiBox.append(title, body);
  } else {
    els.insAiBox.classList.add("hidden");
  }

  els.insStatus.value = c.status;
  els.insPriority.value = c.priority;
  els.insOfficer.value = c.assignedOfficer || "";
  els.insNote.value = "";
  els.insAfterFile.value = "";
}

els.admStatusFilter.addEventListener("change", () => {
  state.statusFilter = els.admStatusFilter.value;
  renderQueue();
});

els.admHeatmapBtn.addEventListener("click", () => {
  state.heatmapOn = !state.heatmapOn;
  els.admHeatmapBtn.textContent = state.heatmapOn ? "🔥 Heatmap: ON" : "🔥 Heatmap: OFF";
  els.admHeatmapBtn.classList.toggle("btn-soft", state.heatmapOn);
  renderMap();
});

els.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const c = getSelected();
  if (!c) return;

  els.saveOfficerBtn.disabled = true;
  els.saveOfficerBtn.textContent = "Saving...";

  try {
    const fd = new FormData();
    fd.append("status", els.insStatus.value);
    fd.append("priority", els.insPriority.value);
    fd.append("assignedOfficer", els.insOfficer.value.trim());
    fd.append("note", els.insNote.value.trim());
    const file = els.insAfterFile.files?.[0];
    if (file) fd.append("afterPhoto", file);

    const res = await fetch(`/api/admin/complaints/${c.id}`, {
      method: "PATCH",
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Save failed.");
    showToast(`${c.displayId} updated!`, "success");
    await loadQueue();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    els.saveOfficerBtn.disabled = false;
    els.saveOfficerBtn.textContent = "Save Update";
  }
});

els.aiCompareBtn.addEventListener("click", async () => {
  const c = getSelected();
  if (!c) return;
  els.aiCompareBtn.disabled = true;
  els.aiCompareBtn.textContent = "Comparing...";
  try {
    const res = await fetch(`/api/admin/complaints/${c.id}/compare`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "AI comparison failed.");
    showToast(`AI comparison ready for ${c.displayId}!`, "success");
    await loadQueue();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    els.aiCompareBtn.disabled = false;
    els.aiCompareBtn.textContent = "✨ AI Compare";
  }
});

els.deleteBtn.addEventListener("click", async () => {
  const c = getSelected();
  if (!c) return;
  if (!confirm(`Delete ${c.displayId} (${c.category})?`)) return;
  const res = await fetch(`/api/admin/complaints/${c.id}`, { method: "DELETE" });
  if (!res.ok) {
    showToast("Delete failed.", "error");
    return;
  }
  state.selectedId = null;
  showToast(`${c.displayId} deleted.`, "info");
  await loadQueue();
});

initTheme();
loadQueue();
