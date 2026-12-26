# tds-tool-businesscard

Zwei Werkzeuge für die TDS-Werkzeugplattform (`tds-tools`).

**Visitenkarten-Designer:** eine Visitenkarte im Browser gestalten — Inhalt, Akzentfarbe, Fläche, Ecken,
Schatten und Aufteilung — mit Vorschau in Echtzeit und PNG-Download in
Druckauflösung (85 × 55 mm, 300 dpi). Alles lokal: kein Upload, kein Konto,
nichts verlässt die Seite.

**Digitale Visitenkarte (Premium):** eine eigene Karten-Seite mit Kontakt,
Links und Profilen unter `/karte/<adresse>`. Der Editor speichert über
`tds-ext-tools-pkg` (`/tools/cards/*`); die Seite rendert die öffentliche Karte
mit derselben Komponente (`src/cardpage/CardPage.tsx`).

## Installation

```bash
npm install @tracht-digital-labs/tds-tool-businesscard
```

Im Werkzeug-Site-Katalog registrieren wie jeden anderen Pack:

```ts
import businesscard from "@tracht-digital-labs/tds-tool-businesscard";

composeToolPacks([/* … */, businesscard]);
```

## Aufbau

| Datei | Rolle |
|---|---|
| `src/index.ts` | `ToolPackManifest` — Identität, Slug, SEO, Komponentenpfad |
| `src/card.ts` | Geometrie und der EINE Zeichner (kein DOM außer dem 2D-Kontext) |
| `tools/CardDesigner.astro` | Hülle, die die Werkzeugseite einsetzt |
| `islands/CardDesigner.tsx` | Regler, Vorschau-Canvas und Download |
| `src/cardpage/model.ts` | Digitale Karte: Felder, Grenzen, Adressregel, sichere Links, vCard |
| `src/cardpage/CardPage.tsx` | Die Karte selbst, für Editor-Vorschau und `/karte/<adresse>` |
| `src/cardpage/api.ts` | Laden, Speichern, Löschen, Adressprüfung, Freischalten |
| `tools/CardPageEditor.astro`, `islands/CardPageEditor.tsx` | Hülle und Editor |

Die Vorschau **ist** der Export: beides ist derselbe Aufruf von `drawCard`, nur
mit anderem Maßstab. Eine Abweichung zwischen dem, was jemand gesehen, und dem,
was er heruntergeladen hat, lässt sich damit nicht ausdrücken.

## Befehle

```bash
npm install --no-package-lock
npm run build            # tsup → ESM + CJS + d.ts
npm run type-check
npm run test:run
npm run lint:primitives  # kein Bedienelement ohne die geteilten Klassen
```

Mehr zu den Invarianten: `AGENTS.md`.

## Lizenz / License

**Öffentlich einsehbar, alle Rechte vorbehalten.** Der Code kann gelesen und
zur Beurteilung der Programmierkenntnisse betrachtet werden. Es besteht keine
allgemeine Erlaubnis zum Kopieren, Verändern oder kommerziellen Weiterverwenden.
Die vollständigen Bedingungen und Ausnahmen stehen in [LICENSE](LICENSE).

**Publicly viewable, all rights reserved.** Public access permits inspection of
the code, but grants no general permission to copy, modify or commercially reuse
it. See [LICENSE](LICENSE) for the complete terms and exceptions.
