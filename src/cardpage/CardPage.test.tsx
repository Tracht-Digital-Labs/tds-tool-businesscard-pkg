import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import CardPage from "./CardPage";

const stored = {
  name: "Anna Meyer",
  role: "Inhaberin",
  company: "Bäckerei Meyer",
  phone: "+49 40 123456",
  mobile: "0151 2345678",
  whatsapp: true,
  email: "anna@example.org",
  website: "https://www.example.org/",
  pages: [{ label: "Speisekarte", url: "https://example.org/karte" }],
  profiles: [{ kind: "instagram", url: "https://instagram.com/meyer" }],
  imprint: "https://example.org/impressum",
};

const hrefs = (html: string) => [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1] ?? "");

describe("the card component renders only checked content", () => {
  it("builds every link from a checked value", () => {
    const html = renderToStaticMarkup(<CardPage card={stored} vcardHref="/karte/anna.vcf" reportHref="/karte/melden?karte=anna" />);
    expect(hrefs(html)).toEqual([
      "/karte/anna.vcf",
      "tel:+4940123456",
      "tel:01512345678",
      "mailto:anna@example.org",
      "https://wa.me/491512345678",
      "https://www.example.org/",
      "https://example.org/karte",
      "https://instagram.com/meyer",
      "https://example.org/impressum",
      "/karte/melden?karte=anna",
    ]);
    expect(html).toContain("<h1 class=\"cardpage__name\">Anna Meyer</h1>");
  });

  it("never renders a script link or markup from a card that skipped the server", () => {
    const html = renderToStaticMarkup(
      <CardPage
        card={{
          ...stored,
          name: "<img src=x onerror=alert(1)>",
          website: "javascript:alert(1)",
          pages: [{ label: "x", url: "data:text/html,<script>" }],
          profiles: [{ kind: "github", url: "javascript:alert(2)" }],
          imprint: "http://example.org",
        }}
      />,
    );
    expect(hrefs(html).some((h) => !/^(https:|tel:|mailto:)/.test(h))).toBe(false);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });

  it("renders nothing for a card without a name", () => {
    expect(renderToStaticMarkup(<CardPage card={{ email: "a@example.org" }} />)).toBe("");
  });

  it("keeps the tool page's single h1 when shown as the editor preview", () => {
    expect(renderToStaticMarkup(<CardPage card={stored} nameAs="p" />)).not.toMatch(/<h[12]/);
  });
});
