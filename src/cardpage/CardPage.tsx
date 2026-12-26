import type { ReactNode } from "react";
import { PROFILE_LABELS, hostOf, mailHref, normalize, telHref, whatsappHref, type ProfileKind } from "./model";

/**
 * The digital business card, one component for the editor's preview and the
 * public page at /karte/<address>. Presentation only: no hooks, no network, so
 * the site renders it on the server without shipping it as an island.
 *
 * The card is checked again here (`normalize`), whoever passes it in: every
 * word reaches the page as React text, never as HTML, and every href comes
 * from the helpers in `model.ts`. A card without a name renders nothing. The pack ships no CSS: the
 * `cardpage*` classes are styled by the site (`tds-tools-frontend`), in the
 * bento of the Tracht Digital card.
 */

export type { CardPageData } from "./model";
export type CardPageLang = "de" | "en";

const COPY = {
  de: {
    contact: "Kontakt",
    links: "Links",
    profiles: "Profile",
    save: "Kontakt speichern",
    phone: "Telefon",
    mobile: "Mobil",
    email: "E-Mail",
    whatsapp: "WhatsApp",
    website: "Website",
    newTab: "öffnet in neuem Tab",
    imprint: "Impressum",
    report: "Karte melden",
  },
  en: {
    contact: "Contact",
    links: "Links",
    profiles: "Profiles",
    save: "Save contact",
    phone: "Phone",
    mobile: "Mobile",
    email: "Email",
    whatsapp: "WhatsApp",
    website: "Website",
    newTab: "opens in a new tab",
    imprint: "Imprint",
    report: "Report this card",
  },
} as const;

export interface CardPageProps {
  /** A stored card; anything else renders nothing. */
  card: unknown;
  lang?: CardPageLang;
  /** The card's own .vcf; null in the editor, where nothing is saved yet. */
  vcardHref?: string | null;
  /** Where a visitor reports a card; omitted in the editor. */
  reportHref?: string | null;
  /** The QR code and share control, drawn by the site in the browser. */
  qr?: ReactNode;
  /** The name is the page's h1 on /karte; inside the editor the tool page already has one. */
  nameAs?: "h1" | "p";
}

type IconName = "save" | "phone" | "mobile" | "mail" | "whatsapp" | "website" | "link" | ProfileKind;

function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name] ?? ICONS.link}
    </svg>
  );
}

const ICONS: Partial<Record<IconName, ReactNode>> = {
  save: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M19 8v6M22 11h-6" />
    </>
  ),
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  mobile: (
    <>
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <path d="M11 18h2" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </>
  ),
  whatsapp: <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />,
  website: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
  xing: <path d="M17 3l-5.5 10 3.5 8M5 7l2 3.5L4 16" />,
  github: (
    <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
  ),
  instagram: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
  facebook: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
  youtube: (
    <>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </>
  ),
  x: <path d="M4 4l16 16M20 4L4 20" />,
};

interface Tile {
  id: string;
  label: string;
  href: string;
  icon: IconName;
  external: boolean;
}

export default function CardPage({ card: input, lang = "de", vcardHref = null, reportHref = null, qr, nameAs: Name = "h1" }: CardPageProps) {
  const card = normalize(input);
  if (!card) return null;
  const ui = COPY[lang];
  const Group = Name === "h1" ? "h2" : "p";

  const reach: Tile[] = [];
  const tel = telHref(card.phone);
  if (tel) reach.push({ id: "phone", label: ui.phone, href: tel, icon: "phone", external: false });
  const cell = telHref(card.mobile);
  if (cell) reach.push({ id: "mobile", label: ui.mobile, href: cell, icon: "mobile", external: false });
  const mail = mailHref(card.email);
  if (mail) reach.push({ id: "mail", label: ui.email, href: mail, icon: "mail", external: false });
  const wa = card.whatsapp ? whatsappHref(card.mobile) : null;
  if (wa) reach.push({ id: "whatsapp", label: ui.whatsapp, href: wa, icon: "whatsapp", external: true });

  const links: Tile[] = card.pages.map((p, i) => ({ id: `page-${i}`, label: p.label, href: p.url, icon: "link", external: true }));
  const profiles: Tile[] = card.profiles.map((p) => ({ id: p.kind, label: PROFILE_LABELS[p.kind], href: p.url, icon: p.kind, external: true }));

  const tile = (t: Tile, extra = "") => (
    <li key={t.id} className={`cardpage__cell cardpage__cell--${t.id}`}>
      <a className={`cardpage__tile${extra}`} href={t.href} target={t.external ? "_blank" : undefined} rel={t.external ? "noopener noreferrer" : undefined}>
        <span className="cardpage__icon">
          <Icon name={t.icon} />
        </span>
        <span className="cardpage__label">
          {t.label}
          {t.external && <span className="sr-only"> ({ui.newTab})</span>}
        </span>
      </a>
    </li>
  );

  return (
    <article className={`cardpage cardpage--${card.theme}`} lang={lang}>
      <div className="cardpage__aside">
        <header className="cardpage__plate">
          {card.company && <p className="cardpage__company">{card.company}</p>}
          <div className="cardpage__id">
            <Name className="cardpage__name">{card.name}</Name>
            {card.role && <p className="cardpage__role">{card.role}</p>}
          </div>
          <div className="cardpage__plate-foot">
            <span aria-hidden="true" className="tds-brandbar tds-brandbar--sm cardpage__bar" />
            {card.place && <span className="cardpage__place">{card.place}</span>}
          </div>
        </header>
        {card.bio && <p className="cardpage__bio">{card.bio}</p>}
        {qr && <div className="cardpage__qr">{qr}</div>}
      </div>

      <div className="cardpage__main">
        <section className="cardpage__group" aria-label={ui.contact}>
          <Group className="eyebrow cardpage__group-title">{ui.contact}</Group>
          <ul className="cardpage__bento cardpage__bento--contact" data-count={reach.length}>
            {vcardHref && (
              <li className="cardpage__cell cardpage__cell--save">
                <a className="cardpage__tile cardpage__tile--save" href={vcardHref}>
                  <span className="cardpage__icon">
                    <Icon name="save" size={24} />
                  </span>
                  <span className="cardpage__label">{ui.save}</span>
                </a>
              </li>
            )}
            {reach.map((t) => tile(t))}
          </ul>
        </section>

        {(card.website || links.length > 0) && (
          <section className="cardpage__group" aria-label={ui.links}>
            <Group className="eyebrow cardpage__group-title">{ui.links}</Group>
            <ul className="cardpage__bento cardpage__bento--links">
              {card.website && tile({ id: "website", label: hostOf(card.website), href: card.website, icon: "website", external: true }, " cardpage__tile--feature")}
              {links.map((t) => tile(t))}
            </ul>
          </section>
        )}

        {profiles.length > 0 && (
          <section className="cardpage__group" aria-label={ui.profiles}>
            <Group className="eyebrow cardpage__group-title">{ui.profiles}</Group>
            <ul className="cardpage__bento cardpage__bento--profiles">{profiles.map((t) => tile(t))}</ul>
          </section>
        )}
      </div>

      {(card.imprint || reportHref) && (
        <footer className="cardpage__legal">
          {card.imprint && (
            <a href={card.imprint} target="_blank" rel="noopener noreferrer nofollow">
              {ui.imprint}
              <span className="sr-only"> ({ui.newTab})</span>
            </a>
          )}
          {reportHref && <a href={reportHref}>{ui.report}</a>}
        </footer>
      )}
    </article>
  );
}
