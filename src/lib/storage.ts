import fs from "node:fs/promises";
import path from "node:path";
import { get as blobGet, put as blobPut } from "@vercel/blob";

export interface DonationRecord {
  causeId: string;
  causeTitle: string;
  organization: string;
  noteFromHer?: string;
  chosenAt: string;
  certificateCode: string;
  status: "chosen" | "fulfilled";
  receiptImageData?: string;
  receiptNote?: string;
  fulfilledAt?: string;
}

export interface CapsuleRecord {
  wishText: string;
  sealedAt: string;
  unlockDate: string;
}

export interface VisitSession {
  id: string;
  startedAt: string;
  lastSeenAt: string;
  durationSeconds: number;
  device: string;
  steps: string[];
  visitorKey?: string;
  ipHash?: string;
  ipMasked?: string;
  city?: string;
  visitCount?: number;
  lastSessionId?: string;
  lastSessionDuration?: number;
}

export interface VisitEvent {
  type: "page_open" | "star_explore" | "donation_chosen" | "capsule_sealed" | "receipt_uploaded";
  detail: string;
  timestamp: string;
}

export interface BirthdayAppState {
  donation: DonationRecord | null;
  capsule: CapsuleRecord | null;
  events: VisitEvent[];
  visits: VisitSession[];
}

const DEFAULT_STATE: BirthdayAppState = {
  donation: null,
  capsule: null,
  events: [],
  visits: [],
};

const STATE_KEY = "petek_2026_birthday_state";
const BLOB_PATH = "petek-2026-state.json";
const LOCAL_DATA_DIR = path.join(process.cwd(), ".data");
const LOCAL_STATE_FILE = path.join(LOCAL_DATA_DIR, "state.json");

function hasVercelBlob(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID
  );
}

function hasUpstash(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

function hasSupabase(): boolean {
  return Boolean(
    (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

async function readVercelBlob(): Promise<BirthdayAppState> {
  const result = await blobGet(BLOB_PATH, {
    access: "private",
    useCache: false,
  });
  if (!result || result.statusCode !== 200 || !result.stream) {
    return structuredClone(DEFAULT_STATE);
  }
  const raw = await new Response(result.stream).text();
  if (!raw) return structuredClone(DEFAULT_STATE);
  const parsed = JSON.parse(raw) as Partial<BirthdayAppState>;
  return {
    donation: parsed.donation ?? null,
    capsule: parsed.capsule ?? null,
    events: Array.isArray(parsed.events) ? parsed.events : [],
    visits: Array.isArray(parsed.visits) ? parsed.visits : [],
  };
}

async function writeVercelBlob(state: BirthdayAppState): Promise<void> {
  await blobPut(BLOB_PATH, JSON.stringify(state), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

async function readUpstash(): Promise<BirthdayAppState> {
  const url = process.env.UPSTASH_REDIS_REST_URL!;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN!;
  const res = await fetch(`${url}/get/${encodeURIComponent(STATE_KEY)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Upstash GET failed: ${res.status}`);
  }
  const json = (await res.json()) as { result: string | null };
  if (!json.result) return structuredClone(DEFAULT_STATE);
  return JSON.parse(json.result) as BirthdayAppState;
}

async function writeUpstash(state: BirthdayAppState): Promise<void> {
  const url = process.env.UPSTASH_REDIS_REST_URL!;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN!;
  const res = await fetch(`${url}/set/${encodeURIComponent(STATE_KEY)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(JSON.stringify(state)),
  });
  if (!res.ok) {
    throw new Error(`Upstash SET failed: ${res.status}`);
  }
}

async function readSupabase(): Promise<BirthdayAppState> {
  const baseUrl =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const res = await fetch(
    `${baseUrl}/rest/v1/birthday_state?id=eq.${STATE_KEY}&select=payload`,
    {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      cache: "no-store",
    }
  );
  if (!res.ok) {
    throw new Error(`Supabase GET failed: ${res.status}`);
  }
  const rows = (await res.json()) as Array<{ payload: BirthdayAppState }>;
  if (!rows.length || !rows[0].payload) return structuredClone(DEFAULT_STATE);
  return rows[0].payload;
}

async function writeSupabase(state: BirthdayAppState): Promise<void> {
  const baseUrl =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const res = await fetch(`${baseUrl}/rest/v1/birthday_state`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify({
      id: STATE_KEY,
      payload: state,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!res.ok) {
    throw new Error(`Supabase UPSERT failed: ${res.status}`);
  }
}

async function readLocal(): Promise<BirthdayAppState> {
  try {
    const raw = await fs.readFile(LOCAL_STATE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<BirthdayAppState>;
    return {
      donation: parsed.donation ?? null,
      capsule: parsed.capsule ?? null,
      events: Array.isArray(parsed.events) ? parsed.events : [],
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

async function writeLocal(state: BirthdayAppState): Promise<void> {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.writeFile(LOCAL_STATE_FILE, JSON.stringify(state, null, 2), "utf8");
}

export async function getAppState(): Promise<BirthdayAppState> {
  if (hasVercelBlob()) return readVercelBlob();
  if (hasUpstash()) return readUpstash();
  if (hasSupabase()) return readSupabase();
  return readLocal();
}

export async function saveAppState(state: BirthdayAppState): Promise<void> {
  const trimmed: BirthdayAppState = {
    ...state,
    events: state.events.slice(-40),
    visits: (state.visits || []).slice(-30),
  };
  if (hasVercelBlob()) return writeVercelBlob(trimmed);
  if (hasUpstash()) return writeUpstash(trimmed);
  if (hasSupabase()) return writeSupabase(trimmed);
  return writeLocal(trimmed);
}

export function getStorageMode(): "blob" | "upstash" | "supabase" | "local" {
  if (hasVercelBlob()) return "blob";
  if (hasUpstash()) return "upstash";
  if (hasSupabase()) return "supabase";
  return "local";
}

export function toPublicState(state: BirthdayAppState, revealCapsule = false) {
  return {
    donation: state.donation,
    capsule: state.capsule
      ? {
          sealed: true,
          sealedAt: state.capsule.sealedAt,
          unlockDate: state.capsule.unlockDate,
          wishText: revealCapsule ? state.capsule.wishText : null,
        }
      : null,
  };
}
