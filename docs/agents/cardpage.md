# Digitale Visitenkarte (tool `digital-businesscard`)

A premium card page: contact, links and profiles under `tools.tracht-digital.de/karte/<address>`.

## Who owns what

| Part | Where |
|---|---|
| Storage, premium check, the security boundary (`CardPagePayload`) | `tds-ext-tools-pkg` (`/tools/cards/*`, `/tools/card`) |
| Shape, limits, address rule, links, vCard | `src/cardpage/model.ts` (mirrors the server) |
| The card | `src/cardpage/CardPage.tsx`, for the editor preview and the public page |
| Editor | `islands/CardPageEditor.tsx` via `tools/CardPageEditor.astro` |
| `/karte/<address>`, its vCard, QR code, styles (`cardpage*` classes) | `tds-tools-frontend` |

## Rules

- **The card is public under the session cookie's domain.** `CardPage` re-checks every
  card with `normalize`, renders text only and builds every `href` with the helpers in
  `model.ts` (`https:` with a real host, `tel:`/`mailto:`/`wa.me` from checked values).
  Never add `dangerouslySetInnerHTML`, a free colour or a free URL scheme.
- **One renderer.** Preview and public page are the same component; never fork it.
- **`model.ts` mirrors `CardPagePayload`.** A rule changed on one side changes on the other
  (slug pattern, reserved words, field caps, profile kinds, themes).
- **Not behind the site's premium gate.** The manifest sets only `requiresLoginDefault`; the
  editor offers the unlock itself. An owner whose subscription ended must still reach the
  editor to delete their card; the server enforces premium on saving.
- **No CSS, no runtime dependency.** The site styles the `cardpage*` classes and draws the
  QR code (it has `qrcode`); `CardPage` takes it as the `qr` slot.
- **No portrait upload** in this version.
