/**
 * The digital business card (premium): its shape, its limits and every link
 * it may produce.
 *
 * `tds-ext-tools-pkg` (`CardPagePayload`) is the security boundary and stores
 * only what passes its rules. This module mirrors those rules so the editor can
 * say what is wrong before saving, and `normalize` applies them once more
 * wherever a stored card is rendered: a card is shown under the domain the
 * session cookie lives on, so no field reaches the page without being checked
 * here too. Every `href` on a card comes from the helpers below.
 */

export const CARD_PAGE_TOOL_ID = "digital-businesscard";
export const CARD_PAGE_SCHEMA = 1;

export const THEMES = ["navy", "bordeaux"] as const;
export type CardTheme = (typeof THEMES)[number];

export const PROFILE_KINDS = ["linkedin", "xing", "github", "instagram", "facebook", "youtube", "tiktok", "x", "behance", "dribbble"] as const;
export type ProfileKind = (typeof PROFILE_KINDS)[number];

export const PROFILE_LABELS: Record<ProfileKind, string> = {
  linkedin: "LinkedIn",
  xing: "XING",
  github: "GitHub",
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
  tiktok: "TikTok",
  x: "X",
  behance: "Behance",
  dribbble: "Dribbble",
};

export const MAX_PAGES = 6;

/** Field caps, the same numbers as the server's. */
export const LIMITS = { name: 80, role: 120, company: 80, bio: 400, place: 80, email: 120, phone: 30, url: 300, pageLabel: 40 } as const;

export interface CardLink {
  label: string;
  url: string;
}

export interface CardProfile {
  kind: ProfileKind;
  url: string;
}

export interface CardPageData {
  schema: number;
  name: string;
  role: string;
  company: string;
  bio: string;
  place: string;
  theme: CardTheme;
  phone: string;
  mobile: string;
  whatsapp: boolean;
  email: string;
  website: string;
  pages: CardLink[];
  profiles: CardProfile[];
  imprint: string;
}

export function emptyCard(): CardPageData {
  return {
    schema: CARD_PAGE_SCHEMA,
    name: "",
    role: "",
    company: "",
    bio: "",
    place: "",
    theme: "navy",
    phone: "",
    mobile: "",
    whatsapp: false,
    email: "",
    website: "",
    pages: [],
    profiles: [],
    imprint: "",
  };
}

// --- Address (slug) ----------------------------------------------------------

const RESERVED = new Set([
  "about", "admin", "api", "app", "assets", "auth", "card", "cards", "datenschutz", "de", "en",
  "favicon", "help", "hilfe", "impressum", "install", "karte", "karten", "kontakt", "login", "logout",
  "neu", "new", "null", "premium", "robots", "settings", "shop", "sitemap", "static", "support",
  "test", "tools", "undefined", "visitenkarte", "www",
]);
const RESERVED_PREFIXES = ["tracht", "tds"];

export type SlugError = "format" | "reserved";

/** Why an address cannot be used, or null. Taken or free is the server's answer. */
export function slugError(slug: string): SlugError | null {
  if (!/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(slug) || slug.includes("--")) return "format";
  if (RESERVED.has(slug) || RESERVED_PREFIXES.some((p) => slug.startsWith(p))) return "reserved";
  return null;
}

/** A suggestion from a name: "Anna Müller" → "anna-mueller". */
export function slugFrom(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

// --- Field rules -------------------------------------------------------------

/** Plain text: control characters and line breaks out, spaces collapsed, capped. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, max);
}

/** An https address with a real host and no credentials, or null. */
export function safeHttps(value: unknown): string | null {
  const text = cleanText(value, LIMITS.url);
  if (text === "" || /\s/.test(text)) return null;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !url.hostname.includes(".") || url.username !== "" || url.password !== "") return null;
  return text;
}

const PHONE = /^\+?[0-9][0-9 /()-]{4,28}$/;

export function validPhone(value: string): boolean {
  return PHONE.test(value);
}

export function validEmail(value: string): boolean {
  return /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/.test(value) && value.length <= LIMITS.email;
}

export type CardError = "name" | "phone" | "email" | "reach" | "website" | "imprint" | "page" | "pages" | "profile";

/** The first rule the card breaks, in form order, or null. Mirrors the server. */
export function cardError(card: CardPageData): CardError | null {
  if (cleanText(card.name, LIMITS.name) === "") return "name";
  for (const phone of [card.phone, card.mobile]) {
    const value = cleanText(phone, LIMITS.phone);
    if (value !== "" && !validPhone(value)) return "phone";
  }
  const email = cleanText(card.email, LIMITS.email);
  if (email !== "" && !validEmail(email)) return "email";
  if (cleanText(card.phone, LIMITS.phone) === "" && cleanText(card.mobile, LIMITS.phone) === "" && email === "") return "reach";
  if (card.website.trim() !== "" && safeHttps(card.website) === null) return "website";
  if (card.imprint.trim() !== "" && safeHttps(card.imprint) === null) return "imprint";
  const pages = card.pages.filter((p) => p.label.trim() !== "" || p.url.trim() !== "");
  if (pages.some((p) => cleanText(p.label, LIMITS.pageLabel) === "" || safeHttps(p.url) === null)) return "page";
  if (pages.length > MAX_PAGES) return "pages";
  if (card.profiles.some((p) => p.url.trim() !== "" && safeHttps(p.url) === null)) return "profile";
  return null;
}

/**
 * A stored card in its canonical shape, every field checked again, or null if
 * it has no name. Invalid links are dropped rather than rendered.
 */
export function normalize(data: unknown): CardPageData | null {
  if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  const name = cleanText(d.name, LIMITS.name);
  if (name === "") return null;
  const phoneOf = (v: unknown) => {
    const p = cleanText(v, LIMITS.phone);
    return validPhone(p) ? p : "";
  };
  const email = cleanText(d.email, LIMITS.email);
  const mobile = phoneOf(d.mobile);
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null) : []);
  const pages: CardLink[] = [];
  for (const p of list(d.pages)) {
    const label = cleanText(p.label, LIMITS.pageLabel);
    const url = safeHttps(p.url);
    if (label !== "" && url !== null && pages.length < MAX_PAGES) pages.push({ label, url });
  }
  const profiles: CardProfile[] = [];
  for (const p of list(d.profiles)) {
    const kind = p.kind as ProfileKind;
    const url = safeHttps(p.url);
    if (PROFILE_KINDS.includes(kind) && url !== null && !profiles.some((x) => x.kind === kind)) profiles.push({ kind, url });
  }
  return {
    schema: CARD_PAGE_SCHEMA,
    name,
    role: cleanText(d.role, LIMITS.role),
    company: cleanText(d.company, LIMITS.company),
    bio: cleanText(d.bio, LIMITS.bio),
    place: cleanText(d.place, LIMITS.place),
    theme: THEMES.includes(d.theme as CardTheme) ? (d.theme as CardTheme) : "navy",
    phone: phoneOf(d.phone),
    mobile,
    whatsapp: mobile !== "" && d.whatsapp === true,
    email: validEmail(email) ? email : "",
    website: safeHttps(d.website) ?? "",
    pages,
    profiles,
    imprint: safeHttps(d.imprint) ?? "",
  };
}

// --- Links -------------------------------------------------------------------

/** Digits with an optional leading +, the only form a tel: link carries. */
function dialable(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, "");
  return digits.startsWith("+") ? "+" + digits.slice(1).replace(/\+/g, "") : digits.replace(/\+/g, "");
}

export function telHref(phone: string): string | null {
  return validPhone(phone) ? `tel:${dialable(phone)}` : null;
}

export function mailHref(email: string): string | null {
  return validEmail(email) ? `mailto:${email}` : null;
}

/**
 * wa.me wants the number in international form without + or leading zeros.
 * A national number ("0151 …") is read as German.
 */
export function whatsappHref(mobile: string): string | null {
  if (!validPhone(mobile)) return null;
  let digits = dialable(mobile);
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = "49" + digits.slice(1);
  return digits.length >= 6 ? `https://wa.me/${digits}` : null;
}

/** The host of an address for display: "https://www.example.org/x" → "example.org". */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// --- vCard -------------------------------------------------------------------

/** RFC 6350 text escaping: backslash, comma, semicolon, line break. */
export function vcardEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\r?\n/g, "\\n");
}

/** Lines longer than 75 octets are folded with CRLF + space, never inside a character. */
function fold(line: string): string {
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const size = new TextEncoder().encode(ch).length;
    if (bytes + size > (out.length === 0 ? 75 : 74)) {
      out.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join("\r\n ");
}

/** A vCard 3.0 of the card, with the card's own address as its first URL. */
export function toVcard(card: CardPageData, cardUrl: string): string {
  const parts = card.name.split(" ");
  const family = parts.length > 1 ? parts[parts.length - 1]! : card.name;
  const given = parts.length > 1 ? parts.slice(0, -1).join(" ") : "";
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${vcardEscape(family)};${vcardEscape(given)};;;`, `FN:${vcardEscape(card.name)}`];
  if (card.company) lines.push(`ORG:${vcardEscape(card.company)}`);
  if (card.role) lines.push(`TITLE:${vcardEscape(card.role)}`);
  if (card.phone && validPhone(card.phone)) lines.push(`TEL;TYPE=WORK,VOICE:${dialable(card.phone)}`);
  if (card.mobile && validPhone(card.mobile)) lines.push(`TEL;TYPE=CELL:${dialable(card.mobile)}`);
  if (card.email && validEmail(card.email)) lines.push(`EMAIL;TYPE=INTERNET:${vcardEscape(card.email)}`);
  const own = safeHttps(cardUrl);
  if (own) lines.push(`URL:${vcardEscape(own)}`);
  const website = safeHttps(card.website);
  if (website) lines.push(`URL;TYPE=WORK:${vcardEscape(website)}`);
  if (card.place) lines.push(`ADR;TYPE=WORK:;;;${vcardEscape(card.place)};;;`);
  if (card.bio) lines.push(`NOTE:${vcardEscape(card.bio)}`);
  lines.push("END:VCARD");
  return lines.map(fold).join("\r\n") + "\r\n";
}
