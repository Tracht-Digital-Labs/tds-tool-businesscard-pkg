import { defineToolPack, defineTool } from "@tracht-digital-labs/tds-tools-contract";

export * from "./card";

/**
 * Business-card pack: the print designer (local, no network) and the digital
 * business card (premium; saved through tds-ext-tools-pkg and shown by the
 * site at /karte/<address>).
 */
export default defineToolPack({
  id: "businesscard",
  name: "Visitenkarten",
  version: "0.1.0",
  tools: [
    defineTool({
      id: "businesscard-designer",
      slug: "visitenkarten-designer",
      name: "Visitenkarten-Designer",
      category: "marketing",
      description:
        "Gestalte eine Visitenkarte im Browser: Farbe, Ecken, Schatten und Aufteilung ändern und sofort sehen, wie sie aussieht. Download als PNG in Druckauflösung.",
      icon: "id-card",
      keywords: ["visitenkarte", "designer", "vorschau", "druck", "business card", "png"],
      component: "@tracht-digital-labs/tds-tool-businesscard/tools/CardDesigner.astro",
      seo: {
        title: "Visitenkarten-Designer, gestalten und als PNG herunterladen",
        description:
          "Visitenkarte im Browser gestalten: Farben, Ecken, Schatten und Aufteilung anpassen, Vorschau in Echtzeit, PNG-Download in 300 dpi. Alles lokal, keine Anmeldung.",
        jsonLdType: "WebApplication",
      },
    }),
    defineTool({
      id: "digital-businesscard",
      slug: "digitale-visitenkarte",
      name: "Digitale Visitenkarte",
      category: "marketing",
      description:
        "Eine eigene Visitenkarten-Seite mit Kontakt, Links und Profilen unter einer selbst gewählten Adresse, mit QR-Code und Kontakt-Download. Speichern und Veröffentlichen mit Premium.",
      icon: "id-card",
      keywords: ["digitale visitenkarte", "visitenkarte online", "link in bio", "vcard", "qr-code", "kontaktseite"],
      component: "@tracht-digital-labs/tds-tool-businesscard/tools/CardPageEditor.astro",
      // Signed in to save, but NOT behind the site's premium gate: the editor
      // itself offers the unlock, and an owner whose subscription ended must
      // still reach it to delete their card. The server enforces premium.
      requiresLoginDefault: true,
      layout: "wide",
      seo: {
        title: "Digitale Visitenkarte mit eigener Adresse und QR-Code",
        description:
          "Digitale Visitenkarte erstellen: Kontakt, Links und Profile auf einer Seite unter eigener Adresse, mit QR-Code und Kontakt-Download. Mit Premium.",
        jsonLdType: "WebApplication",
      },
    }),
  ],
  i18n: {
    de: { "businesscard.title": "Visitenkarten-Designer", "businesscard.page": "Digitale Visitenkarte" },
    en: { "businesscard.title": "Business Card Designer", "businesscard.page": "Digital Business Card" },
  },
});
