"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CloseIcon, CopyIcon, DownloadIcon, NETWORK_BG, NetworkGlyph, PinIcon, ShareIcon } from "./icons";
import { useI18n } from "./language";
import type { Locale } from "@/lib/locale";

type FileLink = { href: string; filename: string; label: string };

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  blurb: string;
  caption: string;
  url: string;
  coords: string | null;
  mapsUrl: string | null;
  osmUrl: string | null;
  notice: string;
  still: FileLink | null;
  /** Timelapse video (MP4). */
  video: FileLink | null;
};

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = value;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

function clickDownload(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/**
 * Save a frame or the timelapse video. Browsers ignore `download` on another origin (frames on R2), so a
 * cross-origin file is fetched first and saved from memory; if that fails, it just opens.
 */
export async function downloadHref(href: string, filename: string) {
  const sameOrigin = new URL(href, window.location.href).origin === window.location.origin;
  if (sameOrigin) return clickDownload(href, filename);
  try {
    const res = await fetch(href);
    if (!res.ok) throw new Error(String(res.status));
    const url = URL.createObjectURL(await res.blob());
    clickDownload(url, filename);
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  } catch {
    clickDownload(href, filename);
  }
}

async function fileFrom(link: FileLink): Promise<File | null> {
  try {
    const res = await fetch(link.href);
    if (!res.ok) return null;
    const blob = await res.blob();
    return new File([blob], link.filename, { type: blob.type || "image/jpeg" });
  } catch {
    return null;
  }
}

/**
 * Order = where people in this audience actually share links (see docs/stack.md):
 * messengers first, because most link shares happen in private chats.
 * UAE: WhatsApp is the default messenger; Instagram, Facebook, Snapchat, LinkedIn are
 * the big feeds (DataReportal 2025). Arabic-speaking Gulf users lean on Snapchat and X.
 * The other languages are translations of the same UAE site, so they use the EN order.
 * WeChat (zh) has no web share link either: the system share button covers it.
 * TikTok, iMessage, AirDrop have no web share link: the system share button covers them.
 */
const ORDER: Record<Locale, string[]> = {
  en: ["whatsapp", "instagram", "facebook", "snapchat", "linkedin", "telegram", "x", "email"],
  ar: ["whatsapp", "snapchat", "x", "instagram", "facebook", "telegram", "linkedin", "email"],
  ru: ["whatsapp", "instagram", "facebook", "snapchat", "linkedin", "telegram", "x", "email"],
  es: ["whatsapp", "instagram", "facebook", "snapchat", "linkedin", "telegram", "x", "email"],
  fr: ["whatsapp", "instagram", "facebook", "snapchat", "linkedin", "telegram", "x", "email"],
  hi: ["whatsapp", "instagram", "facebook", "snapchat", "linkedin", "telegram", "x", "email"],
  ur: ["whatsapp", "instagram", "facebook", "snapchat", "linkedin", "telegram", "x", "email"],
  zh: ["whatsapp", "instagram", "facebook", "snapchat", "linkedin", "telegram", "x", "email"],
};

export default function ShareSheet({
  open,
  onClose,
  title,
  blurb,
  caption,
  url,
  coords,
  mapsUrl,
  osmUrl,
  notice,
  still,
  video,
}: Props) {
  const { locale, t } = useI18n();
  const [note, setNote] = useState<string | null>(null);
  // Safari drops navigator.share if a fetch runs between the tap and the call,
  // so the picture is fetched as soon as the sheet opens.
  const [file, setFile] = useState<{ href: string; file: File } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [notedOpen, setNotedOpen] = useState(open);
  if (notedOpen !== open) {
    setNotedOpen(open);
    setNote(null);
    setCopiedLink(false);
  }
  const closeRef = useRef<HTMLButtonElement>(null);
  const canSystemShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    if (!open || !still || file?.href === still.href) return;
    let cancelled = false;
    void fileFrom(still).then((f) => {
      if (!cancelled && f) setFile({ href: still.href, file: f });
    });
    return () => {
      cancelled = true;
    };
  }, [open, still, file?.href]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const encodedUrl = encodeURIComponent(url);
  const encodedBlurb = encodeURIComponent(blurb);
  const encodedCaption = encodeURIComponent(caption);
  const encodedTitle = encodeURIComponent(title);

  const links: Record<string, { label: string; href: string }> = {
    whatsapp: { label: "WhatsApp", href: `https://wa.me/?text=${encodedCaption}` },
    telegram: { label: "Telegram", href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedBlurb}` },
    x: { label: "X", href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedBlurb}` },
    facebook: { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    linkedin: { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}` },
    snapchat: { label: "Snapchat", href: `https://www.snapchat.com/scan?attachmentUrl=${encodedUrl}` },
    email: { label: t.shareEmail, href: `mailto:?subject=${encodedTitle}&body=${encodedCaption}` },
  };
  const readyFile = file && still && file.href === still.href ? file.file : null;

  const flash = (message: string) => {
    setNote(message);
    window.setTimeout(() => setNote(null), 2600);
  };

  const copyLink = async () => {
    if (await copyText(url)) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  // Instagram has no link intent. On a phone: hand the picture to the share sheet
  // (Instagram is in it). Elsewhere: copy the caption and say how to post it.
  const instagram = async () => {
    if (readyFile && navigator.canShare?.({ files: [readyFile] })) {
      try {
        await navigator.share({ files: [readyFile], text: caption });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    if (await copyText(caption)) flash(t.shareInstagramHint);
  };

  const systemShare = async () => {
    if (!navigator.share) return;
    const data: ShareData = { title, text: blurb, url };
    if (readyFile && navigator.canShare?.({ files: [readyFile], url })) data.files = [readyFile];
    try {
      await navigator.share(data);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      // Some Android builds reject files + url together: retry with the link only.
      try {
        await navigator.share({ title, text: blurb, url });
      } catch {
        /* user closed it */
      }
    }
  };

  const tile = "flex min-w-0 flex-col items-center gap-1.5 text-[11px] text-white/75 hover:text-white";
  const disc = "grid size-12 place-items-center rounded-full shadow-md transition group-hover:scale-105";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="presentation">
      <button type="button" tabIndex={-1} className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" aria-label={t.close} onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-auto overscroll-contain rounded-t-[28px] border border-white/12 bg-[#101a1e] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-white shadow-2xl sm:rounded-[28px] sm:p-5"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" aria-hidden />
        <div className="flex items-center justify-between gap-3">
          <h2 id="share-title" className="font-display text-xl text-white">
            {t.shareTitle}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="grid size-9 place-items-center rounded-full bg-white/8 text-white/70 hover:bg-white/15 hover:text-white"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/[0.05] p-2.5">
          {still && (
            // The shared picture is usually the wide before | after card: show it whole, not a square crop.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={still.href} alt="" className="h-16 w-[7.6rem] shrink-0 rounded-xl bg-ink object-cover" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium leading-snug text-sand">{title}</p>
            {coords && (
              <p className="mt-1 flex items-center gap-1 font-mono text-[11px] text-white/50" dir="ltr">
                <PinIcon size={12} />
                {coords}
              </p>
            )}
          </div>
        </div>

        {canSystemShare && (
          <button
            type="button"
            onClick={() => void systemShare()}
            className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-sand text-sm font-medium text-ink hover:brightness-105"
          >
            <ShareIcon size={17} />
            {t.shareVia}
          </button>
        )}

        <div className="mt-3 flex items-center gap-2 rounded-full border border-white/12 bg-black/25 p-1 ps-4">
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-white/70" dir="ltr">
            {url.replace(/^https?:\/\//, "")}
          </span>
          <button
            type="button"
            onClick={() => void copyLink()}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${
              copiedLink ? "bg-gulf text-ink" : canSystemShare ? "bg-white/12 text-white hover:bg-white/20" : "bg-sand text-ink hover:brightness-105"
            }`}
          >
            {copiedLink ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
            {copiedLink ? t.copied : t.copy}
          </button>
        </div>


        <div className="mt-4 grid grid-cols-4 gap-y-3">
          {ORDER[locale].map((id) =>
            id === "instagram" ? (
              <button key={id} type="button" onClick={() => void instagram()} className={`group ${tile}`}>
                <span className={disc} style={{ background: NETWORK_BG.instagram }}>
                  <NetworkGlyph id="instagram" />
                </span>
                {t.shareInstagram}
              </button>
            ) : (
              <a
                key={id}
                href={links[id].href}
                target={id === "email" ? undefined : "_blank"}
                rel="noopener noreferrer"
                className={`group ${tile}`}
              >
                <span className={disc} style={{ background: NETWORK_BG[id] }}>
                  <NetworkGlyph id={id} />
                </span>
                <span className="max-w-full truncate">{links[id].label}</span>
              </a>
            ),
          )}
        </div>

        {(still || video) && (
          <div className="mt-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">{t.shareDownload}</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {still && (
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gulf px-3 py-2.5 text-sm font-medium text-ink hover:brightness-110"
                  onClick={() => downloadHref(still.href, still.filename)}
                >
                  <DownloadIcon size={16} />
                  {still.label}
                </button>
              )}
              {video && (
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 px-3 py-2.5 text-sm text-white/90 hover:bg-white/10"
                  onClick={() => downloadHref(video.href, video.filename)}
                >
                  <DownloadIcon size={16} />
                  {video.label}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/60">
          <button type="button" className="underline-offset-2 hover:text-white hover:underline" onClick={() => void copyText(caption).then((ok) => ok && flash(t.shareCopiedText))}>
            {t.shareCopyText}
          </button>
          {coords && (
            <button type="button" className="underline-offset-2 hover:text-white hover:underline" onClick={() => void copyText(coords).then((ok) => ok && flash(t.copied))}>
              {t.shareCopyCoords}
            </button>
          )}
          {mapsUrl && (
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-white hover:underline">
              {t.shareMaps} ↗
            </a>
          )}
          {osmUrl && (
            <a href={osmUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-white hover:underline">
              {t.shareOsm} ↗
            </a>
          )}
        </div>

        <details className="mt-4 rounded-2xl bg-white/[0.04] px-3 py-2 text-[11px] text-white/50">
          <summary className="cursor-pointer select-none text-white/60">{t.shareCredits}</summary>
          <p className="mt-2 whitespace-pre-line leading-relaxed">{notice}</p>
        </details>

        <p aria-live="polite" className="min-h-0 text-xs leading-relaxed text-sand empty:hidden [&:not(:empty)]:mt-3">
          {note}
        </p>
      </div>
    </div>
  );
}
