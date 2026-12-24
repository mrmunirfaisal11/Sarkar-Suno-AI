import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import {
  CATEGORY_DEPARTMENTS,
  type AIClassificationResult,
  type AIVerificationResult,
  type CitizenComplaintView,
  type Complaint,
  type ComplaintCategory,
  type ComplaintPriority,
  type ComplaintStatus,
  type PublicMapComplaint,
  type StatusHistoryEntry,
} from "./types.js";

const STORAGE_ROOT = path.resolve(process.cwd(), "storage");
const UPLOADS_DIR = path.join(STORAGE_ROOT, "uploads");
const DB_PATH = path.join(STORAGE_ROOT, "complaints.json");
const DEMO_PHOTOS_DIR = path.resolve(process.cwd(), "public", "demo-photos");

const SAFE_UPLOAD_RE = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|svg)$/i;
const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "complaint-photos";

// ─── Supabase Client (Backend-only, uses service_role / secret key) ──────────

let cachedSupabase: SupabaseClient | null = null;

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL?.trim() ?? "";
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    "";
  if (
    !url ||
    !key ||
    url.includes("your-project-ref") ||
    key.includes("your_supabase_")
  ) {
    return null;
  }
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function getStorageMode(): "supabase" | "local" {
  return isSupabaseConfigured() ? "supabase" : "local";
}

function getSupabaseClient(): SupabaseClient {
  if (cachedSupabase) return cachedSupabase;
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error("Supabase is not configured.");
  }
  cachedSupabase = createClient(cfg.url, cfg.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return cachedSupabase;
}

// ─── DB Row Mapping ───────────────────────────────────────────────────────────

interface ComplaintRow {
  id: number;
  category: ComplaintCategory;
  description: string;
  latitude: number;
  longitude: number;
  area: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  department: string;
  citizen_name: string;
  citizen_phone: string;
  before_photo: string | null;
  after_photo: string | null;
  assigned_officer: string | null;
  duplicate_group_id: number | null;
  ai_classification: AIClassificationResult | null;
  ai_verification: AIVerificationResult | null;
  status_history: StatusHistoryEntry[];
  created_at: string;
  updated_at: string;
}

function rowToComplaint(row: ComplaintRow): Complaint {
  return {
    id: Number(row.id),
    displayId: `#${row.id}`,
    category: row.category,
    description: row.description,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    area: row.area,
    status: row.status,
    priority: row.priority,
    department: row.department,
    citizenName: row.citizen_name,
    citizenPhone: row.citizen_phone,
    beforePhoto: row.before_photo,
    afterPhoto: row.after_photo,
    assignedOfficer: row.assigned_officer,
    duplicateGroupId:
      row.duplicate_group_id === null ? null : Number(row.duplicate_group_id),
    aiClassification: row.ai_classification,
    aiVerification: row.ai_verification,
    statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ─── Local Fallback Storage (used only if SUPABASE_* env vars are missing) ────

interface LocalDatabaseShape {
  nextId: number;
  complaints: Complaint[];
}

function buildSeedData(): LocalDatabaseShape {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();

  return {
    nextId: 103,
    complaints: [
      {
        id: 102,
        displayId: "#102",
        category: "Kachra",
        description:
          "PIB Colony gali ke kone par kachray ka bada dher jama hai. Badbu aur machar ki wajah se aana jaana mushkil hai.",
        latitude: 24.8891,
        longitude: 67.0584,
        area: "PIB Colony",
        status: "In Progress",
        priority: "High",
        department: CATEGORY_DEPARTMENTS["Kachra"],
        citizenName: "Ahmed Khan",
        citizenPhone: "0300-1234567",
        beforePhoto: "/demo-photos/kachra-before.svg",
        afterPhoto: null,
        assignedOfficer: "Tariq Mahmood (SSWMB)",
        duplicateGroupId: null,
        aiClassification: {
          category: "Kachra",
          description:
            "PIB Colony gali ke kone par kachray ka bada dher jama hai.",
          suggestedPriority: "High",
          confidence: 94,
          department: CATEGORY_DEPARTMENTS["Kachra"],
          aiNote:
            "AI suggestion hai — zarurat ho to category ya location manually update kar sakte hain.",
        },
        aiVerification: null,
        statusHistory: [
          {
            status: "Pending",
            note: "Shikayat receive ho gayi aur #102 generate hua.",
            actor: "Citizen",
            at: hoursAgo(14),
          },
          {
            status: "In Progress",
            note: "Tariq Mahmood (SSWMB) ko safai team ke saath assign kiya gaya.",
            actor: "Officer",
            at: hoursAgo(6),
          },
        ],
        createdAt: hoursAgo(14),
        updatedAt: hoursAgo(6),
      },
      {
        id: 101,
        displayId: "#101",
        category: "Paani / Gutter",
        description:
          "Main road par gutter ubal raha hai aur ganda paani dukanon ke bahar jama ho gaya hai.",
        latitude: 24.9136,
        longitude: 67.0321,
        area: "Nazimabad",
        status: "Pending",
        priority: "High",
        department: CATEGORY_DEPARTMENTS["Paani / Gutter"],
        citizenName: "Bilal Ahmed",
        citizenPhone: "0312-9876543",
        beforePhoto: "/demo-photos/gutter-before.svg",
        afterPhoto: null,
        assignedOfficer: null,
        duplicateGroupId: null,
        aiClassification: {
          category: "Paani / Gutter",
          description:
            "Main road par sewerage line overflow ho rahi hai aur ganda paani khara hai.",
          suggestedPriority: "High",
          confidence: 91,
          department: CATEGORY_DEPARTMENTS["Paani / Gutter"],
          aiNote:
            "Urgent health hazard lagta hai; final priority officer decide karega.",
        },
        aiVerification: null,
        statusHistory: [
          {
            status: "Pending",
            note: "Shikayat receive ho gayi. Officer assignment ka intezar hai.",
            actor: "Citizen",
            at: hoursAgo(5),
          },
        ],
        createdAt: hoursAgo(5),
        updatedAt: hoursAgo(5),
      },
      {
        id: 100,
        displayId: "#100",
        category: "Road Tooti Hai",
        description:
          "Empress Market ke qareeb road par gehra gaddha hai jis se motorcycle walon ko khatra hai.",
        latitude: 24.8607,
        longitude: 67.0281,
        area: "Saddar",
        status: "Resolved",
        priority: "Medium",
        department: CATEGORY_DEPARTMENTS["Road Tooti Hai"],
        citizenName: "Sana Tariq",
        citizenPhone: "0333-4567890",
        beforePhoto: "/demo-photos/road-before.svg",
        afterPhoto: "/demo-photos/road-after.svg",
        assignedOfficer: "Imran Siddiqui (KMC Works)",
        duplicateGroupId: null,
        aiClassification: {
          category: "Road Tooti Hai",
          description: "Sarak par gehra gaddha aur tooti hui asphalt surface.",
          suggestedPriority: "Medium",
          confidence: 89,
          department: CATEGORY_DEPARTMENTS["Road Tooti Hai"],
          aiNote: "Location map par check karke confirm karein.",
        },
        aiVerification: {
          resolved: true,
          resolutionScore: 90,
          recommendation: "Looks Resolved",
          summary:
            "Before photo mein sarak par bara gaddha nazar aa raha tha; After photo mein naya patch/asphalt fill dikhta hai. Final faisla citizen confirm karke karein.",
          visibleChanges: [
            "Gaddha naye asphalt patch se bhar diya gaya hai",
            "Sarak ki satah barabar aur traffic ke liye saaf lag rahi hai",
          ],
          checkedAt: hoursAgo(2),
        },
        statusHistory: [
          {
            status: "Pending",
            note: "Shikayat register ho gayi.",
            actor: "Citizen",
            at: hoursAgo(30),
          },
          {
            status: "In Progress",
            note: "Road repair team dispatch ki gayi.",
            actor: "Officer",
            at: hoursAgo(18),
          },
          {
            status: "Resolved",
            note: "Patch work complete. After photo upload kar diya gaya hai.",
            actor: "Officer",
            at: hoursAgo(2),
          },
        ],
        createdAt: hoursAgo(30),
        updatedAt: hoursAgo(2),
      },
      {
        id: 99,
        displayId: "#99",
        category: "Kachra",
        description:
          "PIB Colony park ke bahar plastic aur ghar ka kachra bikhra hua hai.",
        latitude: 24.8904,
        longitude: 67.0595,
        area: "PIB Colony",
        status: "Pending",
        priority: "Medium",
        department: CATEGORY_DEPARTMENTS["Kachra"],
        citizenName: "Usman Raza",
        citizenPhone: "0321-1122334",
        beforePhoto: "/demo-photos/kachra-before.svg",
        afterPhoto: null,
        assignedOfficer: null,
        duplicateGroupId: 102,
        aiClassification: null,
        aiVerification: null,
        statusHistory: [
          {
            status: "Pending",
            note: "Shikayat receive hui aur qareebi complaint #102 ke saath group ki gayi (duplicate detection).",
            actor: "System",
            at: hoursAgo(10),
          },
        ],
        createdAt: hoursAgo(10),
        updatedAt: hoursAgo(10),
      },
      {
        id: 98,
        displayId: "#98",
        category: "Street Light",
        description:
          "Gulshan-e-Iqbal Block 13D ki 3 street lights pichle hafte se band hain, raat ko andhera hota hai.",
        latitude: 24.918,
        longitude: 67.0971,
        area: "Gulshan-e-Iqbal",
        status: "Verified",
        priority: "Medium",
        department: CATEGORY_DEPARTMENTS["Street Light"],
        citizenName: "Fatima Noor",
        citizenPhone: "0345-7788990",
        beforePhoto: "/demo-photos/light-before.svg",
        afterPhoto: "/demo-photos/light-after.svg",
        assignedOfficer: "Kamran Ali (KMC Lighting)",
        duplicateGroupId: null,
        aiClassification: {
          category: "Street Light",
          description: "Raat ke waqt street light band hai, gali andheri hai.",
          suggestedPriority: "Medium",
          confidence: 96,
          department: CATEGORY_DEPARTMENTS["Street Light"],
          aiNote: "Pole number agar maloom ho to description mein likh dein.",
        },
        aiVerification: {
          resolved: true,
          resolutionScore: 95,
          recommendation: "Looks Resolved",
          summary:
            "Before photo mein street light band aur andhera tha; After photo mein LED light roshan aur sarak wazeh hai.",
          visibleChanges: [
            "LED street light ab roshan hai",
            "Gali mein roshni aur visibility behtar hui",
          ],
          checkedAt: hoursAgo(36),
        },
        statusHistory: [
          {
            status: "Pending",
            note: "Shikayat register ho gayi.",
            actor: "Citizen",
            at: hoursAgo(72),
          },
          {
            status: "In Progress",
            note: "Electrician team bhej di gayi hai.",
            actor: "Officer",
            at: hoursAgo(48),
          },
          {
            status: "Resolved",
            note: "Naye LED bulbs lagaye gaye aur photo upload hua.",
            actor: "Officer",
            at: hoursAgo(36),
          },
          {
            status: "Verified",
            note: "Citizen ne confirm kiya: Kaam ho gaya hai, Shukriya!",
            actor: "Citizen",
            at: hoursAgo(30),
          },
        ],
        createdAt: hoursAgo(72),
        updatedAt: hoursAgo(30),
      },
    ],
  };
}

async function ensureLocalStorage(): Promise<void> {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

async function readLocalDb(): Promise<LocalDatabaseShape> {
  await ensureLocalStorage();
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as LocalDatabaseShape;
    if (
      typeof parsed?.nextId === "number" &&
      Array.isArray(parsed?.complaints)
    ) {
      return parsed;
    }
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      throw err;
    }
  }
  const seed = buildSeedData();
  await writeLocalDb(seed);
  return seed;
}

async function writeLocalDb(db: LocalDatabaseShape): Promise<void> {
  await ensureLocalStorage();
  const tmpPath = `${DB_PATH}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), "utf-8");
  await fs.rename(tmpPath, DB_PATH);
}

// ─── Privacy Projections ──────────────────────────────────────────────────────

export function maskPhone(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.length < 4) return "****";
  return `${trimmed.slice(0, 2)}**-****${trimmed.slice(-3)}`;
}

export function toPublicMapComplaint(c: Complaint): PublicMapComplaint {
  return {
    id: c.id,
    displayId: c.displayId,
    category: c.category,
    description: c.description,
    latitude: c.latitude,
    longitude: c.longitude,
    area: c.area,
    status: c.status,
    priority: c.priority,
    department: c.department,
    duplicateGroupId: c.duplicateGroupId,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

export function toCitizenView(c: Complaint): CitizenComplaintView {
  return {
    id: c.id,
    displayId: c.displayId,
    category: c.category,
    description: c.description,
    latitude: c.latitude,
    longitude: c.longitude,
    area: c.area,
    status: c.status,
    priority: c.priority,
    department: c.department,
    citizenName: c.citizenName,
    maskedPhone: maskPhone(c.citizenPhone),
    beforePhoto: c.beforePhoto,
    afterPhoto: c.afterPhoto,
    assignedOfficer: c.assignedOfficer,
    duplicateGroupId: c.duplicateGroupId,
    aiClassification: c.aiClassification,
    aiVerification: c.aiVerification,
    statusHistory: c.statusHistory,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

// ─── Photo Storage (Supabase Storage when configured, local disk otherwise) ────

export async function saveUploadedPhoto(
  buffer: Buffer,
  mimeType: string,
): Promise<{ filename: string; url: string }> {
  const ext =
    mimeType === "image/png"
      ? "png"
      : mimeType === "image/webp"
        ? "webp"
        : "jpg";
  const filename = `${crypto.randomUUID()}.${ext}`;

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filename, buffer, {
        contentType: mimeType,
        upsert: false,
      });
    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }
    const { data } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filename);
    return { filename, url: data.publicUrl };
  }

  await ensureLocalStorage();
  await fs.writeFile(path.join(UPLOADS_DIR, filename), buffer);
  return { filename, url: `/api/uploads/${filename}` };
}

export function resolveUploadPath(filename: string): string | null {
  if (!SAFE_UPLOAD_RE.test(filename)) return null;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;
  return resolved;
}

export async function readPhotoAsBuffer(
  photoUrl: string,
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  // Remote Supabase Storage URL
  if (photoUrl.startsWith("https://") || photoUrl.startsWith("http://")) {
    try {
      const resp = await fetch(photoUrl);
      if (!resp.ok) return null;
      const mimeType = resp.headers.get("content-type") || "image/jpeg";
      const arr = await resp.arrayBuffer();
      return { buffer: Buffer.from(arr), mimeType };
    } catch {
      return null;
    }
  }

  let filePath: string | null = null;
  if (photoUrl.startsWith("/api/uploads/")) {
    filePath = resolveUploadPath(photoUrl.slice("/api/uploads/".length));
  } else if (photoUrl.startsWith("/demo-photos/")) {
    const filename = path.basename(photoUrl);
    if (!SAFE_UPLOAD_RE.test(filename)) return null;
    const candidate = path.resolve(DEMO_PHOTOS_DIR, filename);
    if (candidate.startsWith(DEMO_PHOTOS_DIR + path.sep)) {
      filePath = candidate;
    }
  }
  if (!filePath) return null;

  try {
    const buffer = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mimeType =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : ext === ".svg"
            ? "image/svg+xml"
            : "image/jpeg";
    return { buffer, mimeType };
  } catch {
    return null;
  }
}

// ─── Duplicate Detection ──────────────────────────────────────────────────────

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function findNearbyDuplicates(params: {
  category: ComplaintCategory;
  latitude: number;
  longitude: number;
  radiusMeters?: number;
}): Promise<Array<PublicMapComplaint & { distanceMeters: number }>> {
  const radius = params.radiusMeters ?? 400;
  const all = await listComplaints();
  return all
    .filter((c) => c.category === params.category && c.status !== "Verified")
    .map((c) => ({
      ...toPublicMapComplaint(c),
      distanceMeters: Math.round(
        haversineMeters(
          params.latitude,
          params.longitude,
          c.latitude,
          c.longitude,
        ),
      ),
    }))
    .filter((c) => c.distanceMeters <= radius)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

// ─── CRUD Operations ──────────────────────────────────────────────────────────

export async function listComplaints(): Promise<Complaint[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("complaints")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      throw new Error(`Supabase listComplaints failed: ${error.message}`);
    }
    return ((data ?? []) as ComplaintRow[]).map(rowToComplaint);
  }

  const db = await readLocalDb();
  return [...db.complaints].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function getComplaintById(id: number): Promise<Complaint | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("complaints")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      throw new Error(`Supabase getComplaintById failed: ${error.message}`);
    }
    return data ? rowToComplaint(data as ComplaintRow) : null;
  }

  const db = await readLocalDb();
  return db.complaints.find((c) => c.id === id) ?? null;
}

export async function createComplaint(
  data: Omit<Complaint, "id" | "displayId" | "createdAt" | "updatedAt">,
): Promise<Complaint> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { data: inserted, error } = await supabase
      .from("complaints")
      .insert({
        category: data.category,
        description: data.description,
        latitude: data.latitude,
        longitude: data.longitude,
        area: data.area,
        status: data.status,
        priority: data.priority,
        department: data.department,
        citizen_name: data.citizenName,
        citizen_phone: data.citizenPhone,
        before_photo: data.beforePhoto,
        after_photo: data.afterPhoto,
        assigned_officer: data.assignedOfficer,
        duplicate_group_id: data.duplicateGroupId,
        ai_classification: data.aiClassification,
        ai_verification: data.aiVerification,
        status_history: data.statusHistory,
      })
      .select("*")
      .single();
    if (error) {
      throw new Error(`Supabase createComplaint failed: ${error.message}`);
    }
    return rowToComplaint(inserted as ComplaintRow);
  }

  const db = await readLocalDb();
  const id = db.nextId;
  db.nextId += 1;
  const now = new Date().toISOString();

  const complaint: Complaint = {
    ...data,
    id,
    displayId: `#${id}`,
    createdAt: now,
    updatedAt: now,
  };
  db.complaints.unshift(complaint);
  await writeLocalDb(db);
  return complaint;
}

export async function updateComplaint(
  id: number,
  updater: (current: Complaint) => Complaint,
): Promise<Complaint | null> {
  if (isSupabaseConfigured()) {
    const current = await getComplaintById(id);
    if (!current) return null;
    const next = updater(current);
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("complaints")
      .update({
        status: next.status,
        priority: next.priority,
        assigned_officer: next.assignedOfficer,
        after_photo: next.afterPhoto,
        ai_verification: next.aiVerification,
        status_history: next.statusHistory,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) {
      throw new Error(`Supabase updateComplaint failed: ${error.message}`);
    }
    return rowToComplaint(data as ComplaintRow);
  }

  const db = await readLocalDb();
  const idx = db.complaints.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  const updated = updater(db.complaints[idx]);
  updated.updatedAt = new Date().toISOString();
  db.complaints[idx] = updated;
  await writeLocalDb(db);
  return updated;
}

function extractStorageFilename(url: string | null): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx !== -1) {
    return url.slice(idx + marker.length);
  }
  return null;
}

export async function deleteComplaint(id: number): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const existing = await getComplaintById(id);
    if (!existing) return false;
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("complaints").delete().eq("id", id);
    if (error) {
      throw new Error(`Supabase deleteComplaint failed: ${error.message}`);
    }
    const filesToRemove = [existing.beforePhoto, existing.afterPhoto]
      .map(extractStorageFilename)
      .filter((f): f is string => Boolean(f));
    if (filesToRemove.length > 0) {
      await supabase.storage.from(STORAGE_BUCKET).remove(filesToRemove).catch(() => undefined);
    }
    return true;
  }

  const db = await readLocalDb();
  const idx = db.complaints.findIndex((c) => c.id === id);
  if (idx === -1) return false;
  const [removed] = db.complaints.splice(idx, 1);
  await writeLocalDb(db);

  for (const url of [removed.beforePhoto, removed.afterPhoto]) {
    if (url?.startsWith("/api/uploads/")) {
      const fp = resolveUploadPath(url.slice("/api/uploads/".length));
      if (fp) {
        await fs.unlink(fp).catch(() => undefined);
      }
    }
  }
  return true;
}

export function computeStats(complaints: Complaint[]) {
  return {
    total: complaints.length,
    pending: complaints.filter((c) => c.status === "Pending").length,
    inProgress: complaints.filter((c) => c.status === "In Progress").length,
    resolved: complaints.filter((c) => c.status === "Resolved").length,
    verified: complaints.filter((c) => c.status === "Verified").length,
    reopened: complaints.filter((c) => c.status === "Reopened").length,
  };
}
