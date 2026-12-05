import type { SessionResponse } from "./types";

// Browser /api/* par Next ko request bhejta hai, Next use backend ko forward karta hai (next.config.ts).
const BASE = "/api/v1";

export class ApiError extends Error {
  readonly status: number;
  readonly details: string[];

  constructor(status: number, message: string, details: string[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

// Access token sirf memory me rehta hai (15 minute). Page reload par refresh cookie se wapas milta hai.
let accessToken: string | null = null;
let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

export function clearAccessToken() {
  accessToken = null;
}

async function toApiError(res: Response): Promise<ApiError> {
  let message = `Request failed (${res.status})`;
  let details: string[] = [];
  try {
    const body: unknown = await res.json();
    if (body && typeof body === "object" && "message" in body) {
      const m = (body as { message: unknown }).message;
      if (Array.isArray(m)) {
        details = m.map(String);
        message = details[0] ?? message;
      } else if (typeof m === "string") {
        message = m;
      }
    }
  } catch {
    // body JSON nahi tha, generic message kaafi hai
  }
  return new ApiError(res.status, message, details);
}

// Ek waqt me sirf ek refresh chalta hai. Backend har refresh par token rotate karta hai,
// is liye do parallel refresh me se ek hamesha fail ho jata.
let refreshing: Promise<SessionResponse | null> | null = null;

async function doRefresh(): Promise<SessionResponse | null> {
  const run = async () => {
    try {
      const res = await fetch(`${BASE}/auth/refresh`, { method: "POST", credentials: "same-origin" });
      if (!res.ok) {
        accessToken = null;
        return null;
      }
      const data = (await res.json()) as SessionResponse;
      accessToken = data.accessToken;
      return data;
    } catch {
      return null;
    }
  };
  // Browser ke kai tabs ek hi cookie share karte hain; lock se un ke refresh ek ke baad ek hote hain.
  if (typeof navigator !== "undefined" && "locks" in navigator) {
    return navigator.locks.request("aybil-refresh", run);
  }
  return run();
}

export function refreshSession(): Promise<SessionResponse | null> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function login(input: { schoolCode?: string; email: string; password: string }): Promise<SessionResponse> {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...(input.schoolCode ? { schoolCode: input.schoolCode } : {}),
      email: input.email,
      password: input.password,
    }),
  });
  if (!res.ok) throw await toApiError(res);
  const data = (await res.json()) as SessionResponse;
  accessToken = data.accessToken;
  return data;
}

export async function logout(): Promise<void> {
  try {
    if (accessToken) {
      await fetch(`${BASE}/auth/logout`, {
        method: "POST",
        credentials: "same-origin",
        headers: { authorization: `Bearer ${accessToken}` },
      });
    }
  } finally {
    accessToken = null;
  }
}

// Password badalne ke baad backend naya access token deta hai (aur refresh cookie rotate karta hai).
export async function changePassword(input: { currentPassword: string; newPassword: string }): Promise<void> {
  const data = await api<{ accessToken: string }>("/auth/change-password", { method: "POST", body: input });
  accessToken = data.accessToken;
}

type Query = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: Query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return `${BASE}${path}${qs ? `?${qs}` : ""}`;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = buildUrl(path, options.query);
  const send = () =>
    fetch(url, {
      method: options.method ?? "GET",
      credentials: "same-origin",
      signal: options.signal,
      headers: {
        ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

  let res = await send();

  // Access token expire ho gaya: ek baar refresh karke wohi request dobara bhejte hain.
  if (res.status === 401 && !path.startsWith("/auth/")) {
    const session = await refreshSession();
    if (session) {
      res = await send();
    } else {
      onSessionExpired?.();
    }
  }

  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
