export type ComplaintCategory =
  | "Kachra"
  | "Paani / Gutter"
  | "Street Light"
  | "Road Tooti Hai";

export type ComplaintStatus =
  | "Pending"
  | "In Progress"
  | "Resolved"
  | "Verified"
  | "Reopened";

export type ComplaintPriority = "High" | "Medium" | "Low";

export interface StatusHistoryEntry {
  status: ComplaintStatus;
  note: string;
  actor: "Citizen" | "Officer" | "System";
  at: string;
}

export interface AIClassificationResult {
  category: ComplaintCategory;
  description: string;
  suggestedPriority: ComplaintPriority;
  confidence: number;
  department: string;
  aiNote: string;
}

export interface AIVerificationResult {
  resolved: boolean;
  resolutionScore: number;
  recommendation: "Looks Resolved" | "Partial Work" | "Needs Re-check";
  summary: string;
  visibleChanges: string[];
  checkedAt: string;
}

export interface Complaint {
  id: number;
  displayId: string;
  category: ComplaintCategory;
  description: string;
  latitude: number;
  longitude: number;
  area: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  department: string;
  citizenName: string;
  citizenPhone: string;
  beforePhoto: string | null;
  afterPhoto: string | null;
  assignedOfficer: string | null;
  duplicateGroupId: number | null;
  aiClassification: AIClassificationResult | null;
  aiVerification: AIVerificationResult | null;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PublicMapComplaint {
  id: number;
  displayId: string;
  category: ComplaintCategory;
  description: string;
  latitude: number;
  longitude: number;
  area: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  department: string;
  duplicateGroupId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CitizenComplaintView {
  id: number;
  displayId: string;
  category: ComplaintCategory;
  description: string;
  latitude: number;
  longitude: number;
  area: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  department: string;
  citizenName: string;
  maskedPhone: string;
  beforePhoto: string | null;
  afterPhoto: string | null;
  assignedOfficer: string | null;
  duplicateGroupId: number | null;
  aiClassification: AIClassificationResult | null;
  aiVerification: AIVerificationResult | null;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export const CATEGORY_DEPARTMENTS: Record<ComplaintCategory, string> = {
  Kachra: "SSWMB (Solid Waste Management)",
  "Paani / Gutter": "KWSC (Water & Sewerage)",
  "Street Light": "KMC Street Lighting",
  "Road Tooti Hai": "KMC Roads & Works",
};

export const KARACHI_AREAS: Array<{
  name: string;
  lat: number;
  lng: number;
}> = [
  { name: "PIB Colony", lat: 24.8891, lng: 67.0584 },
  { name: "Gulshan-e-Iqbal", lat: 24.918, lng: 67.0971 },
  { name: "Nazimabad", lat: 24.9136, lng: 67.0321 },
  { name: "North Nazimabad", lat: 24.9385, lng: 67.0439 },
  { name: "Saddar", lat: 24.8607, lng: 67.0281 },
  { name: "PECHS", lat: 24.8719, lng: 67.0598 },
  { name: "Clifton", lat: 24.8138, lng: 67.03 },
  { name: "DHA Phase 6", lat: 24.8054, lng: 67.0717 },
  { name: "Korangi", lat: 24.8387, lng: 67.1209 },
  { name: "Malir", lat: 24.8937, lng: 67.2072 },
  { name: "Lyari", lat: 24.8685, lng: 66.9935 },
  { name: "Orangi Town", lat: 24.9482, lng: 66.9901 },
];
