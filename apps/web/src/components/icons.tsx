import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Stroke({ size = 16, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const ShareIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" />
    <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </Stroke>
);

export const DownloadIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M12 3v12M7.5 10.5 12 15l4.5-4.5" />
    <path d="M5 20h14" />
  </Stroke>
);

export const SearchIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </Stroke>
);

export const CloseIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Stroke>
);

export const CopyIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="8.5" y="8.5" width="12" height="12" rx="2.5" />
    <path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" />
  </Stroke>
);

export const CheckIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Stroke>
);

export const InfoIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.6v.1" />
  </Stroke>
);

export const ChevronIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="m7 10 5 5 5-5" />
  </Stroke>
);

export const PhotoIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4" />
  </Stroke>
);

export const PhotoOffIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
    <path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4" />
    <path d="M3 3l18 18" />
  </Stroke>
);

export const PinIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
    <circle cx="12" cy="10" r="2.3" />
  </Stroke>
);

export const PlayIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" />
  </svg>
);

export const PauseIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
    <rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
    <rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
  </svg>
);

/** Simplified glyphs on brand colours, so each network is recognisable at a glance. */
export function NetworkGlyph({ id }: { id: string }) {
  const white = { fill: "none", stroke: "#fff", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (id) {
    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
          <path {...white} d="M4.5 19.5l1.1-3.6A7.8 7.8 0 1 1 8.4 18.6Z" />
          <path fill="#fff" d="M9.3 8.2c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .5.4l.6 1.4c.1.2 0 .4-.1.6l-.4.5c-.1.1-.2.3 0 .5.3.6 1.4 1.8 2.6 2.3.2.1.4.1.5-.1l.5-.6c.2-.2.4-.2.6-.1l1.4.7c.2.1.3.2.3.4 0 .5-.2 1.1-.6 1.4-.5.4-1.3.6-2.2.3-1-.3-2.4-1-3.6-2.3-1.2-1.3-1.7-2.5-1.8-3.2-.1-.8.2-1.5.5-1.8Z" />
        </svg>
      );
    case "telegram":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
          <path fill="#fff" d="M20.2 4.6 3.9 10.9c-.9.4-.9 1.4 0 1.7l4 1.3 1.6 4.8c.2.6.9.8 1.4.4l2.3-1.9 4.2 3.1c.6.4 1.4.1 1.6-.6l2.7-12.7c.2-.9-.7-1.7-1.5-1.4Zm-3 3.6-7 6.3-.3 2.6-1-3.4 8.3-5.5Z" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
          <path fill="#fff" d="M17.6 3.5h3l-6.6 7.5 7.8 9.5h-6.1l-4.8-6-5.4 6h-3l7.1-8L2.2 3.5h6.2l4.3 5.5 4.9-5.5Zm-1 15.3h1.7L7.5 5.1H5.7l10.9 13.7Z" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
          <path fill="#fff" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21h3Z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
          <path fill="#fff" d="M5 9h3v10H5V9Zm1.5-4.8a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5ZM10 9h2.9v1.4c.4-.8 1.4-1.6 2.9-1.6 3.1 0 3.7 2 3.7 4.7V19h-3v-4.9c0-1.2 0-2.6-1.6-2.6s-1.9 1.2-1.9 2.5v5H10V9Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
          <rect {...white} x="4" y="4" width="16" height="16" rx="4.5" />
          <circle {...white} cx="12" cy="12" r="3.6" />
          <circle fill="#fff" cx="16.9" cy="7.1" r="1" />
        </svg>
      );
    case "snapchat":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
          <path
            fill="#fff"
            stroke="#111"
            strokeWidth="1.2"
            strokeLinejoin="round"
            d="M12 3.6c2.7 0 4.6 2 4.6 4.7v2.2l1.4-.5c.5-.1.9.3.8.7-.1.4-.9.7-1.6 1-.4.2-.4.5-.2.9.6 1.3 1.8 2.5 3.1 2.8.3.1.4.4.2.6-.4.5-1.5.7-2.2.8-.2.4-.2.9-.6 1-.6.1-1.4-.3-2.4 0-1 .3-1.7 1.6-3.1 1.6s-2.1-1.3-3.1-1.6c-1-.3-1.8.1-2.4 0-.4-.1-.4-.6-.6-1-.7-.1-1.8-.3-2.2-.8-.2-.2-.1-.5.2-.6 1.3-.3 2.5-1.5 3.1-2.8.2-.4.2-.7-.2-.9-.7-.3-1.5-.6-1.6-1-.1-.4.3-.8.8-.7l1.4.5V8.3c0-2.7 1.9-4.7 4.6-4.7Z"
          />
        </svg>
      );
    case "email":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
          <rect {...white} x="3.5" y="5.5" width="17" height="13" rx="2" />
          <path {...white} d="m4 7 8 6 8-6" />
        </svg>
      );
    default:
      return <ShareIcon size={20} />;
  }
}

export const NETWORK_BG: Record<string, string> = {
  whatsapp: "#25D366",
  telegram: "#229ED9",
  x: "#000000",
  facebook: "#1877F2",
  linkedin: "#0A66C2",
  instagram: "linear-gradient(45deg, #f9ce34 0%, #ee2a7b 50%, #6228d7 100%)",
  snapchat: "#FFFC00",
  email: "#3a4a50",
  more: "rgba(255,255,255,0.12)",
};

export const ExpandIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5" />
  </Stroke>
);

export const SunIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
  </Stroke>
);

export const MoonIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </Stroke>
);

/** Two lines, not three: the site menu (theme, language, sections). */
export const MenuIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M4 8.5h16M4 15.5h16" />
  </Stroke>
);

export const GlobeIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5S9.6 5.9 12 3.5Z" />
  </Stroke>
);
