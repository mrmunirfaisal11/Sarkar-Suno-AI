import "dotenv/config";
import path from "node:path";
import express from "express";
import multer from "multer";
import { z } from "zod";
import { installAuth } from "./auth.js";
import {
  VISION_MODEL,
  classifyComplaintPhoto,
  compareBeforeAfterPhotos,
  isApiKeyConfigured,
} from "./gemini.js";
import {
  computeStats,
  createComplaint,
  deleteComplaint,
  findNearbyDuplicates,
  getComplaintById,
  getStorageMode,
  isSupabaseConfigured,
  listComplaints,
  readPhotoAsBuffer,
  resolveUploadPath,
  saveUploadedPhoto,
  toCitizenView,
  toPublicMapComplaint,
  updateComplaint,
} from "./store.js";
import {
  CATEGORY_DEPARTMENTS,
  KARACHI_AREAS,
  type AIClassificationResult,
  type ComplaintCategory,
  type ComplaintPriority,
  type ComplaintStatus,
} from "./types.js";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "2mb" }));
const publicDir = path.resolve(process.cwd(), "public");
installAuth(app, PORT, publicDir);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per photo
  },
  fileFilter: (_req, file, cb) => {
    const ok = ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(
      file.mimetype.toLowerCase(),
    );
    if (ok) {
      cb(null, true);
    } else {
      cb(new Error("Sirf JPG, PNG, ya WEBP photo upload karein."));
    }
  },
});

const categoryEnum = z.enum([
  "Kachra",
  "Paani / Gutter",
  "Street Light",
  "Road Tooti Hai",
]);
const priorityEnum = z.enum(["High", "Medium", "Low"]);
const statusEnum = z.enum([
  "Pending",
  "In Progress",
  "Resolved",
  "Verified",
  "Reopened",
]);

function normalizeMime(mime: string): "image/jpeg" | "image/png" | "image/webp" {
  const lower = mime.toLowerCase();
  if (lower === "image/png") return "image/png";
  if (lower === "image/webp") return "image/webp";
  return "image/jpeg";
}

function parseId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return null;
  const cleaned = value.replace(/^#/, "").trim();
  const num = Number(cleaned);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

// ─── Status & Config ──────────────────────────────────────────────────────────

function mapsEmbedKey() {
  // This key is intentionally browser-visible; use a dedicated HTTP-referrer restricted Maps Embed key only.
  const key = process.env.GOOGLE_MAPS_EMBED_API_KEY?.trim() || "";
  return key && key !== process.env.GEMINI_API_KEY?.trim() && key.startsWith("AIza") ? key : "";
}
app.get("/api/maps/config", (_req, res) => {
  res.json({ embedConfigured: Boolean(mapsEmbedKey()) });
});
app.get("/api/maps/embed", (req, res) => {
  const key = mapsEmbedKey();
  if (!key) { res.status(503).json({ error: "Maps Embed API key not configured; use the existing map or Google Maps link." }); return; }
  const rawLat = typeof req.query.lat === "string" ? req.query.lat.trim() : "";
  const rawLng = typeof req.query.lng === "string" ? req.query.lng.trim() : "";
  const lat = Number(rawLat), lng = Number(rawLng);
  if ((rawLat || rawLng) && (!rawLat || !rawLng || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180)) {
    res.status(400).json({error:"Invalid coordinates"}); return;
  }
  const query = rawLat && rawLng ? lat + "," + lng : "Karachi, Pakistan";
  const url = new URL("https://www.google.com/maps/embed/v1/place");
  url.searchParams.set("key", key); url.searchParams.set("q", query); url.searchParams.set("zoom", "12");
  res.setHeader("Cache-Control", "no-store"); res.redirect(302, url.toString());
});

app.get("/api/status", async (_req, res) => {
  const complaints = await listComplaints();
  res.json({
    apiKeyConfigured: isApiKeyConfigured(),
    supabaseConfigured: isSupabaseConfigured(),
    storageMode: getStorageMode(),
    model: VISION_MODEL,
    stats: computeStats(complaints),
    areas: KARACHI_AREAS,
  });
});

// ─── Public Map / Heatmap (NO phone numbers or names exposed) ─────────────────

app.get("/api/public/complaints", async (_req, res) => {
  const complaints = await listComplaints();
  res.json({
    complaints: complaints.map(toPublicMapComplaint),
    stats: computeStats(complaints),
  });
});

// ─── Citizen Routes ───────────────────────────────────────────────────────────

app.get("/api/complaints", async (req, res) => {
  const q = String(req.query.q ?? "").trim().toLowerCase();
  const status = String(req.query.status ?? "").trim();
  const category = String(req.query.category ?? "").trim();

  let list = await listComplaints();
  if (status && status !== "All") {
    list = list.filter((c) => c.status === status);
  }
  if (category && category !== "All") {
    list = list.filter((c) => c.category === category);
  }
  if (q) {
    const cleanQ = q.replace(/^#/, "");
    list = list.filter(
      (c) =>
        String(c.id).includes(cleanQ) ||
        c.displayId.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q),
    );
  }

  res.json({
    complaints: list.map(toCitizenView),
    stats: computeStats(await listComplaints()),
  });
});

app.get("/api/complaints/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid complaint ID." });
    return;
  }
  const complaint = await getComplaintById(id);
  if (!complaint) {
    res.status(404).json({ error: "Shikayat nahi mili." });
    return;
  }
  res.json({ complaint: toCitizenView(complaint) });
});

app.post("/api/complaints/check-duplicates", async (req, res) => {
  const schema = z.object({
    category: categoryEnum,
    latitude: z.number().min(24).max(26),
    longitude: z.number().min(66).max(68.5),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.json({ duplicates: [] });
    return;
  }
  const duplicates = await findNearbyDuplicates(parsed.data);
  res.json({ duplicates });
});

app.post(
  "/api/ai/classify",
  upload.single("photo"),
  async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: "Pehle maslay ki photo select karein." });
      return;
    }

    try {
      const result = await classifyComplaintPhoto({
        buffer: req.file.buffer,
        mimeType: normalizeMime(req.file.mimetype),
      });
      res.json({ classification: result });
    } catch (err) {
      const message = err instanceof Error ? err.message : "AI analysis failed.";
      res.status(isApiKeyConfigured() ? 500 : 400).json({ error: message });
    }
  },
);

app.post(
  "/api/complaints",
  upload.single("beforePhoto"),
  async (req, res) => {
    try {
      const catResult = categoryEnum.safeParse(req.body?.category);
      if (!catResult.success) {
        res.status(400).json({ error: "Category select karein." });
        return;
      }
      const category: ComplaintCategory = catResult.data;

      const description = String(req.body?.description ?? "").trim();
      if (description.length < 5) {
        res.status(400).json({
          error: "Maslay ki mukhtasir tafseel likhein (kam az kam 5 haroof).",
        });
        return;
      }

      const area = String(req.body?.area ?? "").trim() || "PIB Colony";
      const areaFallback =
        KARACHI_AREAS.find((a) => a.name === area) ?? KARACHI_AREAS[0];

      const latRaw = Number(req.body?.latitude);
      const lngRaw = Number(req.body?.longitude);
      const latitude = Number.isFinite(latRaw) && latRaw > 20 && latRaw < 30 ? latRaw : areaFallback.lat;
      const longitude = Number.isFinite(lngRaw) && lngRaw > 60 && lngRaw < 75 ? lngRaw : areaFallback.lng;

      const citizenName = String(req.body?.citizenName ?? "").trim();
      if (citizenName.length < 2) {
        res.status(400).json({ error: "Apna naam likhein." });
        return;
      }

      const citizenPhone = String(req.body?.citizenPhone ?? "").trim();
      if (citizenPhone.length < 7) {
        res.status(400).json({ error: "Valid mobile number likhein." });
        return;
      }

      const prioParsed = priorityEnum.safeParse(req.body?.priority);
      const priority: ComplaintPriority = prioParsed.success ? prioParsed.data : "Medium";

      let aiClassification: AIClassificationResult | null = null;
      if (typeof req.body?.aiClassification === "string" && req.body.aiClassification.trim()) {
        try {
          aiClassification = JSON.parse(req.body.aiClassification) as AIClassificationResult;
        } catch {
          aiClassification = null;
        }
      }

      let beforePhoto: string | null = null;
      if (req.file) {
        const saved = await saveUploadedPhoto(
          req.file.buffer,
          normalizeMime(req.file.mimetype),
        );
        beforePhoto = saved.url;
      }

      const nearby = await findNearbyDuplicates({ category, latitude, longitude });
      const explicitDup = parseId(String(req.body?.duplicateGroupId ?? ""));
      const duplicateGroupId = explicitDup ?? (nearby[0]?.duplicateGroupId ?? nearby[0]?.id ?? null);

      const now = new Date().toISOString();
      const historyNote = duplicateGroupId
        ? `Shikayat register ho gayi aur qareebi complaint #${duplicateGroupId} ke saath group ki gayi.`
        : "Shikayat receive ho gayi. Officer assignment ka intezar hai.";

      const created = await createComplaint({
        category,
        description,
        latitude,
        longitude,
        area,
        status: "Pending",
        priority,
        department: CATEGORY_DEPARTMENTS[category],
        citizenName,
        citizenPhone,
        beforePhoto,
        afterPhoto: null,
        assignedOfficer: null,
        duplicateGroupId,
        aiClassification,
        aiVerification: null,
        statusHistory: [
          {
            status: "Pending",
            note: historyNote,
            actor: "Citizen",
            at: now,
          },
        ],
      });

      res.status(201).json({
        complaint: toCitizenView(created),
        groupedWith: duplicateGroupId ? `#${duplicateGroupId}` : null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Complaint submit nahi ho saki.";
      res.status(400).json({ error: message });
    }
  },
);

app.post("/api/complaints/:id/citizen-action", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid complaint ID." });
    return;
  }

  const schema = z.object({
    action: z.enum(["confirm", "reopen"]),
    note: z.string().trim().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Action 'confirm' ya 'reopen' hona chahiye." });
    return;
  }

  const existing = await getComplaintById(id);
  if (!existing) {
    res.status(404).json({ error: "Shikayat nahi mili." });
    return;
  }
  if (existing.status !== "Resolved" && existing.status !== "Reopened") {
    res.status(400).json({
      error: "Confirm ya Reopen sirf 'Resolved' shikayat par hota hai.",
    });
    return;
  }

  const nextStatus: ComplaintStatus =
    parsed.data.action === "confirm" ? "Verified" : "Reopened";
  const defaultNote =
    nextStatus === "Verified"
      ? "Citizen ne confirm kiya: Kaam mukammal ho gaya!"
      : "Citizen ne shikayat dobara kholi: Masla poori tarah hal nahi hua.";

  const updated = await updateComplaint(id, (c) => ({
    ...c,
    status: nextStatus,
    statusHistory: [
      ...c.statusHistory,
      {
        status: nextStatus,
        note: parsed.data.note || defaultNote,
        actor: "Citizen",
        at: new Date().toISOString(),
      },
    ],
  }));

  res.json({ complaint: updated ? toCitizenView(updated) : null });
});

// ─── Officer / Admin Demo Routes (Separate from Citizen UI) ──────────────────

app.get("/api/admin/complaints", async (_req, res) => {
  const complaints = await listComplaints();
  res.json({
    complaints,
    stats: computeStats(complaints),
  });
});

app.patch(
  "/api/admin/complaints/:id",
  upload.single("afterPhoto"),
  async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid complaint ID." });
      return;
    }

    const existing = await getComplaintById(id);
    if (!existing) {
      res.status(404).json({ error: "Complaint not found." });
      return;
    }

    const nextStatusParsed = req.body?.status
      ? statusEnum.safeParse(req.body.status)
      : null;
    const nextPriorityParsed = req.body?.priority
      ? priorityEnum.safeParse(req.body.priority)
      : null;

    if (nextStatusParsed && !nextStatusParsed.success) {
      res.status(400).json({ error: "Invalid status value." });
      return;
    }
    if (nextPriorityParsed && !nextPriorityParsed.success) {
      res.status(400).json({ error: "Invalid priority value." });
      return;
    }

    let uploadedAfterPhoto = existing.afterPhoto;
    if (req.file) {
      const saved = await saveUploadedPhoto(
        req.file.buffer,
        normalizeMime(req.file.mimetype),
      );
      uploadedAfterPhoto = saved.url;
    }

    const nextStatus = nextStatusParsed?.data ?? existing.status;
    const nextPriority = nextPriorityParsed?.data ?? existing.priority;
    const assignedOfficer =
      req.body?.assignedOfficer !== undefined
        ? String(req.body.assignedOfficer).trim() || null
        : existing.assignedOfficer;
    const note = String(req.body?.note ?? "").trim();

    const statusChanged = nextStatus !== existing.status;
    const photoAdded = Boolean(req.file);

    const updated = await updateComplaint(id, (c) => {
      const history = [...c.statusHistory];
      if (statusChanged || photoAdded || note) {
        const autoNote = photoAdded
          ? `Officer ne resolution photo upload kiya (${nextStatus}).`
          : `Officer ne status "${nextStatus}" update kiya.`;
        history.push({
          status: nextStatus,
          note: note || autoNote,
          actor: "Officer",
          at: new Date().toISOString(),
        });
      }
      return {
        ...c,
        status: nextStatus,
        priority: nextPriority,
        assignedOfficer,
        afterPhoto: uploadedAfterPhoto,
        statusHistory: history,
      };
    });

    res.json({ complaint: updated });
  },
);

app.post("/api/admin/complaints/:id/compare", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid complaint ID." });
    return;
  }

  const complaint = await getComplaintById(id);
  if (!complaint) {
    res.status(404).json({ error: "Complaint not found." });
    return;
  }
  if (!complaint.beforePhoto || !complaint.afterPhoto) {
    res.status(400).json({
      error: "AI comparison ke liye Before aur After dono photos zaroori hain.",
    });
    return;
  }

  const before = await readPhotoAsBuffer(complaint.beforePhoto);
  const after = await readPhotoAsBuffer(complaint.afterPhoto);
  if (!before || !after) {
    res.status(400).json({ error: "Photos disk se read nahi ho sake." });
    return;
  }
  if (
    before.mimeType === "image/svg+xml" ||
    after.mimeType === "image/svg+xml"
  ) {
    res.status(400).json({
      error:
        "Ye sample demo illustration (SVG) hai. Live Gemini AI comparison ke liye asli JPG/PNG/WEBP Before aur After photos upload karein.",
    });
    return;
  }

  try {
    const verification = await compareBeforeAfterPhotos({
      category: complaint.category,
      description: complaint.description,
      beforeBuffer: before.buffer,
      beforeMimeType: before.mimeType,
      afterBuffer: after.buffer,
      afterMimeType: after.mimeType,
    });

    const updated = await updateComplaint(id, (c) => ({
      ...c,
      aiVerification: verification,
    }));

    res.json({ complaint: updated, verification });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI comparison failed.";
    res.status(isApiKeyConfigured() ? 500 : 400).json({ error: message });
  }
});

app.delete("/api/admin/complaints/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid complaint ID." });
    return;
  }
  const ok = await deleteComplaint(id);
  if (!ok) {
    res.status(404).json({ error: "Complaint not found." });
    return;
  }
  res.json({ ok: true });
});

// ─── Uploads & Static Routes ──────────────────────────────────────────────────

app.get("/api/uploads/:filename", (req, res) => {
  const filePath = resolveUploadPath(req.params.filename);
  if (!filePath) {
    res.status(400).json({ error: "Invalid filename." });
    return;
  }
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({ error: "Photo not found." });
    }
  });
});

// Separate admin route as recommended in the hackathon PDF
// Prevent encoded or alternate static paths from bypassing the officer HTML guard.
app.use((req, res, next) => {
  try {
    const requested = path.posix.normalize(decodeURIComponent(req.path).replace(/\\/g, "/")).toLowerCase();
    if (requested === "/officer.html") { res.redirect("/officer"); return; }
  } catch { res.status(400).end(); return; }
  next();
});
app.use(express.static(publicDir));

// Error handler (multer, json)
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    const message = err instanceof Error ? err.message : "Unexpected error.";
    res.status(400).json({ error: message });
  },
);

app.listen(PORT, () => {
  console.log(`\n  SARKAR SUNO AI — Smart City Accountability System`);
  console.log(`  Citizen App:       http://localhost:${PORT}`);
  console.log(`  Officer Dashboard: http://localhost:${PORT}/officer`);
  console.log(`  Storage Backend:   ${getStorageMode() === "supabase" ? "Supabase Postgres + Storage" : "Local JSON fallback (add SUPABASE_* to .env)"}`);
  console.log(`  Gemini Model:      ${VISION_MODEL} (backend-only)`);
  console.log(
    `  GEMINI_API_KEY:    ${isApiKeyConfigured() ? "configured" : "MISSING (copy .env.example to .env)"}\n`,
  );
});
