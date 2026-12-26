/**
 * Browser client for the card editor. Talks to `tds-ext-tools-pkg` through
 * the API host with the shared session cookie, exactly like the site's premium
 * gate. The only file of this pack that goes on the network; the print
 * designer (`src/card.ts`, `islands/CardDesigner.tsx`) never does.
 */

import { CARD_PAGE_TOOL_ID, type CardPageData } from "./model";

const FALLBACK_API = "https://api.tracht-digital.de";

let apiPromise: Promise<string> | null = null;

/** The host's API base from `/tds-runtime.json`, as the site's own gate reads it. */
function apiBase(): Promise<string> {
  apiPromise ??= (async () => {
    let api = (import.meta as { env?: Record<string, string | undefined> }).env?.PUBLIC_API_URL ?? FALLBACK_API;
    try {
      const res = await fetch("/tds-runtime.json", { credentials: "same-origin" });
      if (res.ok) {
        const cfg = (await res.json()) as Record<string, unknown>;
        if (typeof cfg.apiBase === "string" && cfg.apiBase) api = cfg.apiBase;
      }
    } catch {
      /* build-time fallback */
    }
    return api.replace(/\/+$/, "");
  })();
  return apiPromise;
}

export class CardApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${await apiBase()}${path}`, {
      ...init,
      credentials: "include",
      headers: { Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}) },
    });
  } catch {
    throw new CardApiError("network", 0);
  }
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) {
    throw new CardApiError(typeof data?.error === "string" ? data.error : `HTTP ${res.status}`, res.status, typeof data?.code === "string" ? data.code : undefined);
  }
  return data as T;
}

export interface StoredCard {
  slug: string;
  published: boolean;
  data: unknown;
  updated_at: string;
}

/** Whether saving is unlocked. Never throws: unreachable means "not unlocked". */
export async function isEntitled(): Promise<boolean> {
  try {
    const d = await call<{ entitled?: boolean }>(`/tools/entitlement?tool=${CARD_PAGE_TOOL_ID}`);
    return d.entitled === true;
  } catch {
    return false;
  }
}

export const loadCard = () => call<{ card: StoredCard | null }>("/tools/cards/mine").then((d) => d.card);

export const saveCard = (slug: string, published: boolean, data: CardPageData) =>
  call<{ card: StoredCard }>("/tools/cards/mine", { method: "PUT", body: JSON.stringify({ slug, published, data }) }).then((d) => d.card);

export const deleteCard = () => call<{ deleted: boolean }>("/tools/cards/mine", { method: "DELETE" }).then((d) => d.deleted);

export type SlugCheck = { available: true } | { available: false; code: "invalid_slug" | "slug_taken" };

export const checkSlug = (slug: string) => call<SlugCheck>(`/tools/cards/slug?slug=${encodeURIComponent(slug)}`);

/** A Stripe checkout for the premium stage that contains the card tool. */
export async function startCheckout(): Promise<string> {
  const d = await call<{ url?: string }>("/tools/checkout", { method: "POST", body: JSON.stringify({ tool: CARD_PAGE_TOOL_ID }) });
  if (!d.url) throw new CardApiError("no checkout url", 502);
  return d.url;
}
