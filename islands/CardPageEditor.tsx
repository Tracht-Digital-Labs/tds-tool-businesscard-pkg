import { useEffect, useState } from "react";
import CardPage from "../src/cardpage/CardPage";
import { CardApiError, checkSlug, deleteCard, isEntitled, loadCard, saveCard, startCheckout, type StoredCard } from "../src/cardpage/api";
import {
  LIMITS,
  MAX_PAGES,
  PROFILE_KINDS,
  PROFILE_LABELS,
  THEMES,
  cardError,
  emptyCard,
  normalize,
  slugError,
  slugFrom,
  type CardError,
  type CardPageData,
  type CardTheme,
  type ProfileKind,
} from "../src/cardpage/model";

type Lang = "de" | "en";

const STRINGS = {
  de: {
    loading: "Ihre Karte wird geladen …",
    person: "Person",
    name: "Name",
    role: "Position",
    company: "Firma",
    place: "Ort",
    bio: "Kurzbeschreibung",
    reach: "Erreichbarkeit",
    phone: "Telefon",
    mobile: "Mobil",
    whatsapp: "WhatsApp über die Mobilnummer anbieten",
    email: "E-Mail",
    links: "Links",
    website: "Website (https://…)",
    pageLabel: "Name des Links",
    pageUrl: "Adresse (https://…)",
    addPage: "Link hinzufügen",
    profiles: "Profile",
    profileKind: "Netzwerk",
    profileUrl: "Profil-Adresse (https://…)",
    addProfile: "Profil hinzufügen",
    remove: "Entfernen",
    look: "Farbe",
    themes: { navy: "Navy", bordeaux: "Bordeaux" } as Record<CardTheme, string>,
    legal: "Rechtliches",
    imprint: "Impressum (https://…)",
    imprintHint: "Wer die Karte geschäftlich nutzt, braucht in Deutschland meist ein Impressum.",
    address: "Adresse der Karte",
    suggest: "Aus dem Namen vorschlagen",
    slugFree: "Diese Adresse ist frei.",
    slugTaken: "Diese Adresse ist schon vergeben.",
    slugFormat: "3 bis 40 Zeichen: a–z, 0–9 und einzelne Bindestriche, nicht am Rand.",
    slugReserved: "Diese Adresse ist reserviert.",
    slugMoved: "Die Adresse ändert sich: Links und QR-Codes zur alten Adresse führen danach ins Leere.",
    published: "Öffentlich sichtbar",
    save: "Speichern",
    saving: "Wird gespeichert …",
    saved: "Gespeichert.",
    open: "Karte öffnen",
    unlockTitle: "Speichern und veröffentlichen mit Premium",
    unlockText: "Gestalten und ansehen können Sie die Karte frei. Eine eigene Adresse und die öffentliche Karte gehören zu Premium.",
    unlock: "Freischalten",
    redirecting: "Weiterleitung …",
    noTier: "Die Freischaltung ist gerade nicht erhältlich.",
    checkoutFailed: "Die Zahlung konnte nicht gestartet werden.",
    remove_card: "Karte löschen",
    confirmDelete: "Endgültig löschen",
    cancel: "Abbrechen",
    deleted: "Die Karte ist gelöscht, die Adresse wieder frei.",
    failed: "Das hat nicht geklappt. Bitte versuchen Sie es noch einmal.",
    preview: "Vorschau",
    placeholderName: "Ihr Name",
    errors: {
      name: "Bitte einen Namen angeben.",
      phone: "Telefonnummern bitte nur mit Ziffern, Leerzeichen, +, /, ( ) und -.",
      email: "Die E-Mail-Adresse ist ungültig.",
      reach: "Bitte mindestens Telefon, Mobil oder E-Mail angeben.",
      website: "Die Website braucht eine vollständige https-Adresse.",
      imprint: "Das Impressum braucht eine vollständige https-Adresse.",
      page: "Jeder Link braucht einen Namen und eine https-Adresse.",
      pages: `Höchstens ${MAX_PAGES} Links.`,
      profile: "Profile brauchen eine vollständige https-Adresse.",
    } as Record<CardError, string>,
  },
  en: {
    loading: "Loading your card …",
    person: "Person",
    name: "Name",
    role: "Role",
    company: "Company",
    place: "Location",
    bio: "Short description",
    reach: "Contact",
    phone: "Phone",
    mobile: "Mobile",
    whatsapp: "Offer WhatsApp on the mobile number",
    email: "Email",
    links: "Links",
    website: "Website (https://…)",
    pageLabel: "Link name",
    pageUrl: "Address (https://…)",
    addPage: "Add a link",
    profiles: "Profiles",
    profileKind: "Network",
    profileUrl: "Profile address (https://…)",
    addProfile: "Add a profile",
    remove: "Remove",
    look: "Colour",
    themes: { navy: "Navy", bordeaux: "Bordeaux" } as Record<CardTheme, string>,
    legal: "Legal",
    imprint: "Imprint (https://…)",
    imprintHint: "In Germany, a card used for business usually needs an imprint.",
    address: "Card address",
    suggest: "Suggest from the name",
    slugFree: "This address is free.",
    slugTaken: "This address is already taken.",
    slugFormat: "3 to 40 characters: a–z, 0–9 and single hyphens, not at either end.",
    slugReserved: "This address is reserved.",
    slugMoved: "The address changes: links and QR codes pointing to the old one will stop working.",
    published: "Publicly visible",
    save: "Save",
    saving: "Saving …",
    saved: "Saved.",
    open: "Open the card",
    unlockTitle: "Save and publish with Premium",
    unlockText: "You can design and preview the card freely. Your own address and the public card are part of Premium.",
    unlock: "Unlock",
    redirecting: "Redirecting …",
    noTier: "Unlocking is not available right now.",
    checkoutFailed: "The payment could not be started.",
    remove_card: "Delete card",
    confirmDelete: "Delete for good",
    cancel: "Cancel",
    deleted: "The card is deleted and its address is free again.",
    failed: "That did not work. Please try again.",
    preview: "Preview",
    placeholderName: "Your name",
    errors: {
      name: "Please enter a name.",
      phone: "Phone numbers may contain only digits, spaces, +, /, ( ) and -.",
      email: "The email address is not valid.",
      reach: "Please enter at least a phone, mobile or email.",
      website: "The website needs a full https address.",
      imprint: "The imprint needs a full https address.",
      page: "Every link needs a name and an https address.",
      pages: `At most ${MAX_PAGES} links.`,
      profile: "Profiles need a full https address.",
    } as Record<CardError, string>,
  },
};

type Note = { tone: "success" | "warning" | "danger"; text: string } | null;
type SlugState = "free" | "taken" | "format" | "reserved" | null;

/**
 * The editor of the digital business card (premium).
 *
 * Every signed-in visitor may design and preview; saving and publishing need
 * the premium stage, and the server enforces that, not this component.
 * Loading and deleting work without it, so someone whose subscription ended
 * can still take their contact data down.
 */
export default function CardPageEditor({ lang = "de" as Lang }: { lang?: Lang }) {
  const t = STRINGS[lang];
  const [loading, setLoading] = useState(true);
  const [entitled, setEntitled] = useState(false);
  const [card, setCard] = useState<CardPageData>(emptyCard);
  const [slug, setSlug] = useState("");
  const [published, setPublished] = useState(true);
  const [stored, setStored] = useState<StoredCard | null>(null);
  const [slugState, setSlugState] = useState<SlugState>(null);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([isEntitled(), loadCard().catch(() => null)]).then(([unlocked, saved]) => {
      if (!live) return;
      setEntitled(unlocked);
      if (saved) {
        setStored(saved);
        setSlug(saved.slug);
        setPublished(saved.published);
        setCard(normalize(saved.data) ?? emptyCard());
      }
      setLoading(false);
    });
    return () => {
      live = false;
    };
  }, []);

  const set = <K extends keyof CardPageData>(key: K, value: CardPageData[K]) => setCard((c) => ({ ...c, [key]: value }));

  const verifySlug = async (value: string) => {
    const rule = slugError(value);
    if (rule) return setSlugState(rule);
    if (!entitled || value === stored?.slug) return setSlugState(null);
    try {
      const r = await checkSlug(value);
      setSlugState(r.available ? "free" : r.code === "slug_taken" ? "taken" : "format");
    } catch {
      setSlugState(null);
    }
  };

  const save = async () => {
    const problem = cardError(card);
    if (problem) return setNote({ tone: "danger", text: t.errors[problem] });
    const rule = slugError(slug);
    if (rule) return setSlugState(rule);
    setBusy(true);
    setNote(null);
    try {
      const saved = await saveCard(slug, published, card);
      setStored(saved);
      setSlugState(null);
      setNote({ tone: "success", text: t.saved });
    } catch (e) {
      const err = e as CardApiError;
      if (err.code === "slug_taken") setSlugState("taken");
      else if (err.code === "premium_required") setEntitled(false);
      else setNote({ tone: "danger", text: err.status === 422 ? err.message : t.failed });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteCard();
      setStored(null);
      setNote({ tone: "success", text: t.deleted });
    } catch {
      setNote({ tone: "danger", text: t.failed });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  const unlock = async () => {
    setBusy(true);
    try {
      window.location.href = await startCheckout();
    } catch (e) {
      setNote({ tone: "danger", text: (e as CardApiError).code === "no_tier" ? t.noTier : t.checkoutFailed });
      setBusy(false);
    }
  };

  if (loading) return <p className="text-sm opacity-80">{t.loading}</p>;

  const field = "field-boxed w-full";
  const text = (key: "name" | "role" | "company" | "place" | "phone" | "mobile" | "email" | "website" | "imprint", type = "text") => (
    <label className="block text-sm">
      <span className="mb-1 block opacity-80">{t[key]}</span>
      <input className={field} type={type} value={card[key]} maxLength={LIMITS[key === "website" || key === "imprint" ? "url" : key === "mobile" ? "phone" : key]} onChange={(e) => set(key, e.target.value)} />
    </label>
  );

  const preview = normalize(card) ?? normalize({ ...card, name: t.placeholderName })!;
  const publicPath = stored ? `${lang === "en" ? "/en" : ""}/karte/${stored.slug}` : null;
  const slugMessage = slugState === "free" ? t.slugFree : slugState === "taken" ? t.slugTaken : slugState === "format" ? t.slugFormat : slugState === "reserved" ? t.slugReserved : null;

  return (
    <div className="cardpage-editor grid gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <div className="space-y-5">
        <fieldset className="space-y-3">
          <legend className="eyebrow mb-1">{t.person}</legend>
          {text("name")}
          {text("role")}
          {text("company")}
          {text("place")}
          <label className="block text-sm">
            <span className="mb-1 block opacity-80">{t.bio}</span>
            <textarea className={field} rows={3} maxLength={LIMITS.bio} value={card.bio} onChange={(e) => set("bio", e.target.value)} />
          </label>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="eyebrow mb-1">{t.reach}</legend>
          {text("phone", "tel")}
          {text("mobile", "tel")}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={card.whatsapp} disabled={card.mobile.trim() === ""} onChange={(e) => set("whatsapp", e.target.checked)} />
            <span>{t.whatsapp}</span>
          </label>
          {text("email", "email")}
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="eyebrow mb-1">{t.links}</legend>
          {text("website", "url")}
          {card.pages.map((page, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-end">
              <label className="block text-sm">
                <span className="mb-1 block opacity-80">{t.pageLabel}</span>
                <input className={field} value={page.label} maxLength={LIMITS.pageLabel} onChange={(e) => set("pages", card.pages.map((p, j) => (j === i ? { ...p, label: e.target.value } : p)))} />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block opacity-80">{t.pageUrl}</span>
                <input className={field} type="url" value={page.url} maxLength={LIMITS.url} onChange={(e) => set("pages", card.pages.map((p, j) => (j === i ? { ...p, url: e.target.value } : p)))} />
              </label>
              <button type="button" className="btn btn-ghost" onClick={() => set("pages", card.pages.filter((_, j) => j !== i))}>
                {t.remove}
              </button>
            </div>
          ))}
          {card.pages.length < MAX_PAGES && (
            <button type="button" className="btn btn-ghost" onClick={() => set("pages", [...card.pages, { label: "", url: "" }])}>
              {t.addPage}
            </button>
          )}
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="eyebrow mb-1">{t.profiles}</legend>
          {card.profiles.map((profile, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)_auto] sm:items-end">
              <label className="block text-sm">
                <span className="mb-1 block opacity-80">{t.profileKind}</span>
                <select className={field} value={profile.kind} onChange={(e) => set("profiles", card.profiles.map((p, j) => (j === i ? { ...p, kind: e.target.value as ProfileKind } : p)))}>
                  {PROFILE_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {PROFILE_LABELS[kind]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="mb-1 block opacity-80">{t.profileUrl}</span>
                <input className={field} type="url" value={profile.url} maxLength={LIMITS.url} onChange={(e) => set("profiles", card.profiles.map((p, j) => (j === i ? { ...p, url: e.target.value } : p)))} />
              </label>
              <button type="button" className="btn btn-ghost" onClick={() => set("profiles", card.profiles.filter((_, j) => j !== i))}>
                {t.remove}
              </button>
            </div>
          ))}
          {card.profiles.length < PROFILE_KINDS.length && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => set("profiles", [...card.profiles, { kind: PROFILE_KINDS.find((k) => !card.profiles.some((p) => p.kind === k)) ?? "linkedin", url: "" }])}
            >
              {t.addProfile}
            </button>
          )}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="eyebrow mb-1">{t.look}</legend>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((theme) => (
              <button key={theme} type="button" aria-pressed={card.theme === theme} className={card.theme === theme ? "chip chip-active" : "chip"} onClick={() => set("theme", theme)}>
                {t.themes[theme]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="eyebrow mb-1">{t.legal}</legend>
          {text("imprint", "url")}
          <p className="text-sm opacity-80">{t.imprintHint}</p>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="eyebrow mb-1">{t.address}</legend>
          <label className="block text-sm">
            <span className="mb-1 block opacity-80">/karte/</span>
            <input
              className={field}
              value={slug}
              maxLength={40}
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby="cardpage-slug-note"
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase());
                setSlugState(null);
              }}
              onBlur={() => verifySlug(slug)}
            />
          </label>
          {slug === "" && card.name.trim() !== "" && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                const s = slugFrom(card.name);
                setSlug(s);
                verifySlug(s);
              }}
            >
              {t.suggest}
            </button>
          )}
          <p id="cardpage-slug-note" className="text-sm opacity-80" aria-live="polite">
            {slugMessage}
          </p>
          {stored && slug !== stored.slug && slug !== "" && <p className="tds-alert tds-alert--warning text-sm">{t.slugMoved}</p>}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            <span>{t.published}</span>
          </label>
        </fieldset>

        {entitled ? (
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>
              {busy ? t.saving : t.save}
            </button>
            {publicPath && stored?.published && (
              <a className="btn btn-ghost" href={publicPath} target="_blank" rel="noopener">
                {t.open}
              </a>
            )}
          </div>
        ) : (
          <div className="tds-card space-y-2 p-4">
            <p className="font-semibold">{t.unlockTitle}</p>
            <p className="text-sm opacity-80">{t.unlockText}</p>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={unlock}>
              {busy ? t.redirecting : t.unlock}
            </button>
          </div>
        )}

        {stored && (
          <div className="flex flex-wrap gap-2">
            {confirming ? (
              <>
                <button type="button" className="btn btn-danger" disabled={busy} onClick={remove}>
                  {t.confirmDelete}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>
                  {t.cancel}
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={() => setConfirming(true)}>
                {t.remove_card}
              </button>
            )}
          </div>
        )}

        {note && (
          <p key={note.text} role={note.tone === "danger" ? "alert" : "status"} className={`tds-alert tds-alert--${note.tone} tds-appear text-sm`}>
            {note.text}
          </p>
        )}
      </div>

      <div className="space-y-3">
        <p className="eyebrow">{t.preview}</p>
        <div className="cardpage-preview">
          <CardPage card={preview} lang={lang} nameAs="p" />
        </div>
      </div>
    </div>
  );
}
