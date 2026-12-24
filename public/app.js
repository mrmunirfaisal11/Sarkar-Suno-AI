import { initTheme } from "/theme.js";
import { KarachiMapController } from "/map.js";

const STATUS_MEANING = {
  Pending: "Complaint receive ho gayi",
  "In Progress": "Kaam assign ya start ho gaya",
  Resolved: "Officer ne evidence upload kiya",
  Verified: "Citizen ne confirm kiya (Ho Gaya)",
  Reopened: "Citizen ne dobara khola",
};

const state = {
  screen: "home",
  areas: [],
  publicComplaints: [],
  complaints: [],
  stats: null,
  statusFilter: "All",
  searchQuery: "",
  heatmapOn: false,
  selectedFile: null,
  lastAiClassification: null,
  activeDuplicates: [],
  lastSubmittedId: null,
};

const homeMap = new KarachiMapController("homeMap");

const els = {
  apiBanner: document.getElementById("apiBanner"),
  screens: {
    home: document.getElementById("screen-home"),
    report: document.getElementById("screen-report"),
    track: document.getElementById("screen-track"),
  },
  navBtns: document.querySelectorAll(".nav-btn[data-nav]"),

  statTotal: document.getElementById("statTotal"),
  statPending: document.getElementById("statPending"),
  statProgress: document.getElementById("statProgress"),
  statResolved: document.getElementById("statResolved"),
  statVerified: document.getElementById("statVerified"),
  heatmapToggle: document.getElementById("heatmapToggle"),

  reportForm: document.getElementById("reportForm"),
  beforePhotoInput: document.getElementById("beforePhotoInput"),
  photoUploadText: document.getElementById("photoUploadText"),
  beforePhotoPreview: document.getElementById("beforePhotoPreview"),
  aiAnalyzeBtn: document.getElementById("aiAnalyzeBtn"),
  removePhotoBtn: document.getElementById("removePhotoBtn"),
  aiResultBox: document.getElementById("aiResultBox"),
  selectedCategory: document.getElementById("selectedCategory"),
  reportDesc: document.getElementById("reportDesc"),
  reportPriority: document.getElementById("reportPriority"),
  reportArea: document.getElementById("reportArea"),
  reportLat: document.getElementById("reportLat"),
  reportLng: document.getElementById("reportLng"),
  gpsBtn: document.getElementById("gpsBtn"),
  duplicateAlert: document.getElementById("duplicateAlert"),
  citizenName: document.getElementById("citizenName"),
  citizenPhone: document.getElementById("citizenPhone"),
  submitReportBtn: document.getElementById("submitReportBtn"),

  trackSearch: document.getElementById("trackSearch"),
  statusFilterPills: document.getElementById("statusFilterPills"),
  complaintList: document.getElementById("complaintList"),

  successModal: document.getElementById("successModal"),
  successId: document.getElementById("successId"),
  successNote: document.getElementById("successNote"),
  viewSubmittedBtn: document.getElementById("viewSubmittedBtn"),
  closeSuccessBtn: document.getElementById("closeSuccessBtn"),

  toast: document.getElementById("toast"),
};

let toastTimer = null;
function showToast(msg, type = "info") {
  els.toast.textContent = msg;
  els.toast.className = `toast ${type === "error" ? "toast-error" : type === "success" ? "toast-success" : ""}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 4800);
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString([], {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function statusClass(status) {
  return `status-${status.replace(/\s+/g, "")}`;
}

function showScreen(name) {
  state.screen = name;
  Object.entries(els.screens).forEach(([key, el]) => {
    el.classList.toggle("hidden", key !== name);
  });
  els.navBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.nav === name);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (name === "home") {
    renderHomeMap();
  } else if (name === "track") {
    loadCitizenComplaints();
  }
}

function setCategory(cat) {
  els.selectedCategory.value = cat;
  document.querySelectorAll("#categoryPicker .cat-pick").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cat === cat);
  });
  checkDuplicates();
}

function renderStats(stats) {
  if (!stats) return;
  els.statTotal.textContent = String(stats.total);
  els.statPending.textContent = String(stats.pending);
  els.statProgress.textContent = String(stats.inProgress);
  els.statResolved.textContent = String(stats.resolved);
  els.statVerified.textContent = String(stats.verified);
}

function renderHomeMap() {
  homeMap.render(state.publicComplaints, {
    heatmap: state.heatmapOn,
    onSelect: (c) => {
      state.searchQuery = c.displayId;
      els.trackSearch.value = c.displayId;
      showScreen("track");
    },
  });
}

async function initStatus() {
  const res = await fetch("/api/status");
  const data = await res.json();
  els.apiBanner.classList.toggle("hidden", Boolean(data.apiKeyConfigured));
  state.areas = Array.isArray(data.areas) ? data.areas : [];
  renderStats(data.stats);

  els.reportArea.innerHTML = "";
  for (const area of state.areas) {
    const opt = document.createElement("option");
    opt.value = area.name;
    opt.textContent = area.name;
    els.reportArea.appendChild(opt);
  }
  if (state.areas[0]) {
    els.reportLat.value = state.areas[0].lat.toFixed(4);
    els.reportLng.value = state.areas[0].lng.toFixed(4);
  }
}

async function loadPublicMap() {
  const res = await fetch("/api/public/complaints");
  const data = await res.json();
  state.publicComplaints = Array.isArray(data.complaints) ? data.complaints : [];
  renderStats(data.stats);
  renderHomeMap();
}

async function loadCitizenComplaints() {
  const params = new URLSearchParams();
  if (state.statusFilter !== "All") params.set("status", state.statusFilter);
  if (state.searchQuery.trim()) params.set("q", state.searchQuery.trim());

  const res = await fetch(`/api/complaints?${params.toString()}`);
  const data = await res.json();
  state.complaints = Array.isArray(data.complaints) ? data.complaints : [];
  renderStats(data.stats);
  renderComplaintList();
}

function renderComplaintList() {
  els.complaintList.innerHTML = "";
  if (state.complaints.length === 0) {
    const empty = document.createElement("div");
    empty.className = "card";
    empty.innerHTML = `<p class="muted-text" style="margin:0;">Koi shikayat nahi mili. Filter clear karein ya nayi shikayat bhejein.</p>`;
    els.complaintList.appendChild(empty);
    return;
  }

  for (const c of state.complaints) {
    const card = document.createElement("article");
    card.className = "complaint-card";

    const head = document.createElement("div");
    head.className = "complaint-head";

    const left = document.createElement("div");
    const idLine = document.createElement("div");
    idLine.style.display = "flex";
    idLine.style.alignItems = "center";
    idLine.style.gap = "8px";
    idLine.style.flexWrap = "wrap";

    const idSpan = document.createElement("span");
    idSpan.className = "complaint-id";
    idSpan.textContent = `${c.displayId} • ${c.category}`;

    const prio = document.createElement("span");
    prio.className = `badge prio-${c.priority}`;
    prio.textContent = `${c.priority} Priority`;

    idLine.append(idSpan, prio);

    if (c.duplicateGroupId) {
      const grp = document.createElement("span");
      grp.className = "chip";
      grp.textContent = `Grouped with #${c.duplicateGroupId}`;
      idLine.appendChild(grp);
    }

    const meta = document.createElement("div");
    meta.className = "complaint-meta";
    meta.textContent = [
      `📍 ${c.area}`,
      `🕒 ${formatDate(c.createdAt)}`,
      c.assignedOfficer ? `👷 ${c.assignedOfficer}` : "Officer pending",
    ].join("  •  ");

    left.append(idLine, meta);

    const statusBadge = document.createElement("span");
    statusBadge.className = `badge ${statusClass(c.status)}`;
    statusBadge.title = STATUS_MEANING[c.status] || "";
    statusBadge.textContent = c.status;

    head.append(left, statusBadge);

    const desc = document.createElement("p");
    desc.className = "complaint-desc";
    desc.textContent = c.description;

    // Status explanation in plain words
    const meaning = document.createElement("div");
    meaning.className = "muted-text";
    meaning.style.fontSize = "0.8rem";
    meaning.textContent = `Status: ${STATUS_MEANING[c.status] || c.status}  •  Department: ${c.department}`;

    // Before / After photos
    const photosGrid = document.createElement("div");
    photosGrid.className = "photos-grid";

    const beforeSlot = document.createElement("div");
    beforeSlot.className = "photo-slot";
    if (c.beforePhoto) {
      const img = document.createElement("img");
      img.src = c.beforePhoto;
      img.alt = `Before photo for ${c.displayId}`;
      beforeSlot.appendChild(img);
    } else {
      const empty = document.createElement("div");
      empty.className = "photo-empty";
      empty.textContent = "Before photo upload nahi hua.";
      beforeSlot.appendChild(empty);
    }
    const beforeCap = document.createElement("div");
    beforeCap.className = "photo-caption";
    beforeCap.textContent = "BEFORE (Citizen Photo)";
    beforeSlot.appendChild(beforeCap);

    const afterSlot = document.createElement("div");
    afterSlot.className = "photo-slot";
    if (c.afterPhoto) {
      const img = document.createElement("img");
      img.src = c.afterPhoto;
      img.alt = `After resolution photo for ${c.displayId}`;
      afterSlot.appendChild(img);
    } else {
      const empty = document.createElement("div");
      empty.className = "photo-empty";
      empty.textContent = "Officer abhi resolution photo upload karega.";
      afterSlot.appendChild(empty);
    }
    const afterCap = document.createElement("div");
    afterCap.className = "photo-caption";
    afterCap.textContent = "AFTER (Officer Evidence)";
    afterSlot.appendChild(afterCap);

    photosGrid.append(beforeSlot, afterSlot);
    card.append(head, meaning, desc, photosGrid);

    // AI Before / After Comparison box
    if (c.aiVerification) {
      const v = c.aiVerification;
      const aiBox = document.createElement("div");
      aiBox.className = "ai-verdict";
      const top = document.createElement("div");
      top.innerHTML = `<strong>✨ Gemini AI Photo Comparison: ${escapeHtml(v.recommendation)} (${v.resolutionScore}%)</strong>`;
      const sum = document.createElement("div");
      sum.style.marginTop = "4px";
      sum.textContent = v.summary;
      aiBox.append(top, sum);
      if (Array.isArray(v.visibleChanges) && v.visibleChanges.length > 0) {
        const ul = document.createElement("ul");
        for (const ch of v.visibleChanges) {
          const li = document.createElement("li");
          li.textContent = ch;
          ul.appendChild(li);
        }
        aiBox.appendChild(ul);
      }
      card.appendChild(aiBox);
    }

    // Confirm / Reopen controls when Resolved
    if (c.status === "Resolved") {
      const actions = document.createElement("div");
      actions.className = "action-row";

      const promptLabel = document.createElement("span");
      promptLabel.className = "muted-text";
      promptLabel.style.fontWeight = "600";
      promptLabel.textContent = "Kya aapki gali mein kaam ho gaya?";

      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "btn btn-primary btn-sm";
      confirmBtn.textContent = "✓ Haan, Kaam Ho Gaya (Confirm)";
      confirmBtn.addEventListener("click", () =>
        citizenAction(c.id, "confirm"),
      );

      const reopenBtn = document.createElement("button");
      reopenBtn.type = "button";
      reopenBtn.className = "btn btn-danger btn-sm";
      reopenBtn.textContent = "↺ Nahi Hua (Reopen)";
      reopenBtn.addEventListener("click", () =>
        citizenAction(c.id, "reopen"),
      );

      actions.append(promptLabel, confirmBtn, reopenBtn);
      card.appendChild(actions);
    }

    // Timeline details
    const timeline = document.createElement("details");
    timeline.className = "timeline";
    const summary = document.createElement("summary");
    summary.textContent = `Status History (${c.statusHistory.length} updates)`;
    const list = document.createElement("div");
    list.className = "timeline-list";
    for (const entry of c.statusHistory) {
      const item = document.createElement("div");
      item.className = "timeline-item";
      const strong = document.createElement("strong");
      strong.textContent = `${entry.status} (${entry.actor}): `;
      const txt = document.createElement("span");
      txt.textContent = `${entry.note} — ${formatDate(entry.at)}`;
      item.append(strong, txt);
      list.appendChild(item);
    }
    timeline.append(summary, list);
    card.appendChild(timeline);

    els.complaintList.appendChild(card);
  }
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function citizenAction(id, action) {
  const note =
    action === "reopen"
      ? window.prompt("Mukhtasir wajah likhein (optional):", "Safai / repair abhi baqi hai.") ?? undefined
      : undefined;

  const res = await fetch(`/api/complaints/${id}/citizen-action`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, note }),
  });
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || "Update failed.", "error");
    return;
  }
  showToast(
    action === "confirm"
      ? `Shukriya! #${id} Verified mark ho gaya.`
      : `#${id} dobara khol diya gaya (Reopened).`,
    "success",
  );
  await Promise.all([loadCitizenComplaints(), loadPublicMap()]);
}

async function checkDuplicates() {
  const lat = Number(els.reportLat.value);
  const lng = Number(els.reportLng.value);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

  try {
    const res = await fetch("/api/complaints/check-duplicates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: els.selectedCategory.value,
        latitude: lat,
        longitude: lng,
      }),
    });
    const data = await res.json();
    state.activeDuplicates = Array.isArray(data.duplicates) ? data.duplicates : [];
    if (state.activeDuplicates.length > 0) {
      const top = state.activeDuplicates[0];
      els.duplicateAlert.innerHTML = `<strong>⚠️ Qareebi Duplicate Mila:</strong> Isi jagah (~${top.distanceMeters}m) pehle se <strong>${escapeHtml(top.displayId)} (${escapeHtml(top.category)} — ${escapeHtml(top.status)})</strong> maujood hai. Agar aap phir bhi bhejein ge to ye uske saath group ho jayegi.`;
      els.duplicateAlert.classList.remove("hidden");
    } else {
      els.duplicateAlert.classList.add("hidden");
    }
  } catch {
    els.duplicateAlert.classList.add("hidden");
  }
}

// ─── Event Wiring ─────────────────────────────────────────────────────────────

document.querySelectorAll("[data-nav]").forEach((el) => {
  el.addEventListener("click", (e) => {
    e.preventDefault();
    showScreen(el.dataset.nav);
  });
});

document.querySelectorAll("[data-start-category]").forEach((btn) => {
  btn.addEventListener("click", () => {
    setCategory(btn.dataset.startCategory);
    showScreen("report");
  });
});

document.querySelectorAll("#categoryPicker .cat-pick").forEach((btn) => {
  btn.addEventListener("click", () => setCategory(btn.dataset.cat));
});

els.heatmapToggle.addEventListener("click", () => {
  state.heatmapOn = !state.heatmapOn;
  els.heatmapToggle.textContent = state.heatmapOn ? "🔥 Heatmap: ON" : "🔥 Heatmap: OFF";
  els.heatmapToggle.classList.toggle("btn-soft", state.heatmapOn);
  renderHomeMap();
});

els.beforePhotoInput.addEventListener("change", () => {
  const file = els.beforePhotoInput.files?.[0] ?? null;
  if (!file) return;
  state.selectedFile = file;
  state.lastAiClassification = null;
  const reader = new FileReader();
  reader.onload = () => {
    els.beforePhotoPreview.src = reader.result;
    els.beforePhotoPreview.classList.remove("hidden");
    els.photoUploadText.classList.add("hidden");
    els.removePhotoBtn.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
});

els.removePhotoBtn.addEventListener("click", () => {
  state.selectedFile = null;
  state.lastAiClassification = null;
  els.beforePhotoInput.value = "";
  els.beforePhotoPreview.classList.add("hidden");
  els.photoUploadText.classList.remove("hidden");
  els.removePhotoBtn.classList.add("hidden");
  els.aiResultBox.classList.add("hidden");
});

els.aiAnalyzeBtn.addEventListener("click", async () => {
  if (!state.selectedFile) {
    showToast("Pehle maslay ki photo select karein.", "error");
    return;
  }

  els.aiAnalyzeBtn.disabled = true;
  els.aiAnalyzeBtn.innerHTML = `<span class="spinner"></span> AI Analyze kar raha hai...`;

  try {
    const fd = new FormData();
    fd.append("photo", state.selectedFile);
    const res = await fetch("/api/ai/classify", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "AI analysis failed.");

    const ai = data.classification;
    state.lastAiClassification = ai;
    setCategory(ai.category);
    els.reportDesc.value = ai.description;
    els.reportPriority.value = ai.suggestedPriority;

    els.aiResultBox.innerHTML = `<strong>✨ Gemini AI Suggestion (${ai.confidence}% confidence):</strong> ${escapeHtml(ai.category)} • Priority: <strong>${escapeHtml(ai.suggestedPriority)}</strong> • Dept: ${escapeHtml(ai.department)}<br/><span class="muted-text">${escapeHtml(ai.aiNote)}</span>`;
    els.aiResultBox.classList.remove("hidden");
    showToast("AI ne form auto-fill kar diya — review karke submit karein!", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    els.aiAnalyzeBtn.disabled = false;
    els.aiAnalyzeBtn.textContent = "✨ Gemini AI se Auto-Fill Karein";
  }
});

els.reportArea.addEventListener("change", () => {
  const area = state.areas.find((a) => a.name === els.reportArea.value);
  if (area) {
    els.reportLat.value = area.lat.toFixed(4);
    els.reportLng.value = area.lng.toFixed(4);
    checkDuplicates();
  }
});

document.getElementById("reportGoogleMaps")?.addEventListener("click", () => {
  const latText = els.reportLat.value.trim();
  const lngText = els.reportLng.value.trim();
  const lat = Number(latText), lng = Number(lngText);
  if (!latText || !lngText || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180) {
    showToast("Pehle valid latitude aur longitude select karein.", "error");
    return;
  }
  window.open("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(lat + "," + lng), "_blank", "noopener,noreferrer");
});

els.reportLat.addEventListener("change", checkDuplicates);
els.reportLng.addEventListener("change", checkDuplicates);

els.gpsBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showToast("Aapke browser mein GPS available nahi hai.", "error");
    return;
  }
  els.gpsBtn.disabled = true;
  els.gpsBtn.textContent = "GPS dhoond raha hai...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      els.reportLat.value = pos.coords.latitude.toFixed(5);
      els.reportLng.value = pos.coords.longitude.toFixed(5);
      els.gpsBtn.disabled = false;
      els.gpsBtn.textContent = "✓ GPS Mil Gaya";
      checkDuplicates();
      showToast("GPS location set ho gayi!", "success");
    },
    () => {
      els.gpsBtn.disabled = false;
      els.gpsBtn.textContent = "📍 Mera GPS Lo";
      showToast("GPS permission nahi mili — area dropdown se manual select karein.", "error");
    },
    { enableHighAccuracy: true, timeout: 8000 },
  );
});

els.reportForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  els.submitReportBtn.disabled = true;
  els.submitReportBtn.textContent = "Bhej raha hai...";

  try {
    const fd = new FormData();
    fd.append("category", els.selectedCategory.value);
    fd.append("description", els.reportDesc.value.trim());
    fd.append("priority", els.reportPriority.value);
    fd.append("area", els.reportArea.value);
    fd.append("latitude", els.reportLat.value);
    fd.append("longitude", els.reportLng.value);
    fd.append("citizenName", els.citizenName.value.trim());
    fd.append("citizenPhone", els.citizenPhone.value.trim());
    if (state.selectedFile) fd.append("beforePhoto", state.selectedFile);
    if (state.lastAiClassification) {
      fd.append("aiClassification", JSON.stringify(state.lastAiClassification));
    }
    if (state.activeDuplicates[0]) {
      fd.append("duplicateGroupId", String(state.activeDuplicates[0].duplicateGroupId ?? state.activeDuplicates[0].id));
    }

    const res = await fetch("/api/complaints", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Submit failed.");

    state.lastSubmittedId = data.complaint.displayId;
    els.successId.textContent = data.complaint.displayId;
    els.successNote.textContent = data.groupedWith
      ? `Aapki shikayat qareebi complaint ${data.groupedWith} ke saath group ki gayi hai.`
      : `${data.complaint.category} • ${data.complaint.area} • Status: Pending`;
    els.successModal.classList.remove("hidden");

    // Reset form
    els.reportForm.reset();
    els.removePhotoBtn.click();
    els.duplicateAlert.classList.add("hidden");
    state.activeDuplicates = [];
    if (state.areas[0]) {
      els.reportLat.value = state.areas[0].lat.toFixed(4);
      els.reportLng.value = state.areas[0].lng.toFixed(4);
    }
    await loadPublicMap();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    els.submitReportBtn.disabled = false;
    els.submitReportBtn.textContent = "BHEJO (Submit Complaint)";
  }
});

els.viewSubmittedBtn.addEventListener("click", () => {
  els.successModal.classList.add("hidden");
  if (state.lastSubmittedId) {
    state.searchQuery = state.lastSubmittedId;
    els.trackSearch.value = state.lastSubmittedId;
  }
  state.statusFilter = "All";
  showScreen("track");
});

els.closeSuccessBtn.addEventListener("click", () => {
  els.successModal.classList.add("hidden");
});

els.trackSearch.addEventListener("input", () => {
  state.searchQuery = els.trackSearch.value;
  loadCitizenComplaints();
});

els.statusFilterPills.querySelectorAll(".filter-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    state.statusFilter = pill.dataset.status;
    els.statusFilterPills
      .querySelectorAll(".filter-pill")
      .forEach((p) => p.classList.toggle("active", p === pill));
    loadCitizenComplaints();
  });
});

// Boot
initTheme();
initStatus().then(() => {
  loadPublicMap();
  checkDuplicates();
  const requestedScreen = window.location.hash.slice(1);
  if (["home", "report", "track"].includes(requestedScreen)) showScreen(requestedScreen);
});
