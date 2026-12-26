import { describe, expect, it } from "vitest";
import {
  cardError,
  emptyCard,
  normalize,
  safeHttps,
  slugError,
  slugFrom,
  telHref,
  toVcard,
  vcardEscape,
  whatsappHref,
  type CardPageData,
} from "./model";

function card(patch: Partial<CardPageData> = {}): CardPageData {
  return { ...emptyCard(), name: "Anna Meyer", email: "anna@example.org", ...patch };
}

describe("slug rule (mirrors CardPagePayload::slugError)", () => {
  it("accepts 3–40 lowercase letters, digits and single inner hyphens", () => {
    expect(slugError("baeckerei-meyer")).toBeNull();
    expect(slugError("a1b")).toBeNull();
    expect(slugError("a".repeat(40))).toBeNull();
  });
  it("refuses everything else", () => {
    for (const slug of ["ab", "a".repeat(41), "-abc", "abc-", "zwei--striche", "Gross", "mit_unterstrich", "ümlaut"]) {
      expect(slugError(slug), slug).toBe("format");
    }
  });
  it("keeps the site's words and anything that passes for Tracht Digital", () => {
    for (const slug of ["admin", "karte", "impressum", "tracht-digital", "tds-shop"]) expect(slugError(slug), slug).toBe("reserved");
  });
  it("suggests a valid address from a name", () => {
    expect(slugFrom("Anna Müller-Groß")).toBe("anna-mueller-gross");
    expect(slugError(slugFrom("Café Élan"))).toBeNull();
  });
});

describe("links come only from checked values", () => {
  it("lets only https addresses with a real host through", () => {
    expect(safeHttps("https://example.org/x")).toBe("https://example.org/x");
    for (const bad of ["javascript:alert(1)", "http://example.org", "data:text/html,x", "https://localhost/", "https://u:p@example.org/", "https://exa mple.org"]) {
      expect(safeHttps(bad), bad).toBeNull();
    }
  });
  it("builds tel: from digits only", () => {
    expect(telHref("+49 (40) 123-456")).toBe("tel:+4940123456");
    expect(telHref("040 123456")).toBe("tel:040123456");
    expect(telHref("call me")).toBeNull();
  });
  it("builds wa.me in international form, a national number read as German", () => {
    expect(whatsappHref("0151 2345678")).toBe("https://wa.me/491512345678");
    expect(whatsappHref("+43 660 1234567")).toBe("https://wa.me/436601234567");
    expect(whatsappHref("0043 660 1234567")).toBe("https://wa.me/436601234567");
  });
});

describe("the editor's check (mirrors CardPagePayload::parse)", () => {
  it("needs a name and one way to reach the person", () => {
    expect(cardError(card())).toBeNull();
    expect(cardError(card({ name: " " }))).toBe("name");
    expect(cardError(card({ email: "" }))).toBe("reach");
    expect(cardError(card({ email: "", mobile: "0151 2345678" }))).toBeNull();
  });
  it("names the field that breaks a rule", () => {
    expect(cardError(card({ phone: "abc" }))).toBe("phone");
    expect(cardError(card({ email: "kein-at" }))).toBe("email");
    expect(cardError(card({ website: "http://example.org" }))).toBe("website");
    expect(cardError(card({ imprint: "example.org/impressum" }))).toBe("imprint");
    expect(cardError(card({ pages: [{ label: "Menü", url: "" }] }))).toBe("page");
    expect(cardError(card({ pages: Array.from({ length: 7 }, (_, i) => ({ label: `L${i}`, url: "https://example.org/" })) }))).toBe("pages");
    expect(cardError(card({ profiles: [{ kind: "github", url: "javascript:x" }] }))).toBe("profile");
  });
  it("ignores an empty link row", () => {
    expect(cardError(card({ pages: [{ label: "", url: "" }] }))).toBeNull();
  });
});

describe("a stored card is checked again before it is rendered", () => {
  it("drops unsafe links and unknown fields, keeps the rest", () => {
    const out = normalize({
      name: "Anna\nMeyer",
      theme: "pink",
      website: "javascript:alert(1)",
      phone: "040 123456",
      mobile: "kaputt",
      whatsapp: true,
      pages: [{ label: "Menü", url: "https://example.org/menue" }, { label: "Böse", url: "data:x" }],
      profiles: [{ kind: "github", url: "https://github.com/a" }, { kind: "myspace", url: "https://myspace.com/a" }, { kind: "github", url: "https://github.com/b" }],
      html: "<script>",
    });
    expect(out).not.toBeNull();
    expect(out!.name).toBe("Anna Meyer");
    expect(out!.theme).toBe("navy");
    expect(out!.website).toBe("");
    expect(out!.mobile).toBe("");
    expect(out!.whatsapp).toBe(false);
    expect(out!.pages).toEqual([{ label: "Menü", url: "https://example.org/menue" }]);
    expect(out!.profiles).toEqual([{ kind: "github", url: "https://github.com/a" }]);
    expect(out).not.toHaveProperty("html");
  });
  it("refuses a card without a name", () => {
    expect(normalize({ email: "a@example.org" })).toBeNull();
    expect(normalize([])).toBeNull();
    expect(normalize(null)).toBeNull();
  });
});

describe("vCard", () => {
  it("escapes the characters that would end a field", () => {
    expect(vcardEscape("Meyer, Anna; GmbH\\\nZeile")).toBe("Meyer\\, Anna\\; GmbH\\\\\\nZeile");
  });
  it("cannot be made to inject a property", () => {
    const vcf = toVcard(card({ company: "X\r\nEMAIL:evil@example.org" }), "https://tools.tracht-digital.de/karte/anna");
    expect(vcf.split("\r\n").filter((l) => l.startsWith("EMAIL"))).toEqual(["EMAIL;TYPE=INTERNET:anna@example.org"]);
  });
  it("carries the card's own address and folds long lines at 75 octets", () => {
    const vcf = toVcard(card({ bio: "ä".repeat(100) }), "https://tools.tracht-digital.de/karte/anna");
    expect(vcf).toContain("URL:https://tools.tracht-digital.de/karte/anna");
    for (const line of vcf.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(vcf.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\nN:Meyer;Anna;;;\r\nFN:Anna Meyer")).toBe(true);
  });
});
