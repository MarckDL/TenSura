import type { ReactNode } from "react";

export type IconProps = { size?: number | string; className?: string };

// Base común: SVG decorativo (aria-hidden), escala con `size` y hereda el color con currentColor.
export const Svg = ({ size = 24, className, children }: IconProps & { children: ReactNode }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
);

export const HouseIcon = (p: IconProps) => (
  <Svg {...p}><path d="M4 16 16 5l12 11" /><path d="M7 14v13h18V14" /><path d="M13 27v-8h6v8" /><path d="M22 8V5h3v6" /></Svg>
);

export const SwordsIcon = (p: IconProps) => (
  <Svg {...p}><path d="M5 5l13 13M5 5v5l2 1M5 5h5l1 2" /><path d="M27 5 14 18M27 5v5l-2 1M27 5h-5l-1 2" /><path d="M15 17l-5 5M17 17l5 5M8 24l-3 3M24 24l3 3M9 20l3 3M23 20l-3 3" /></Svg>
);

export const BustIcon = (p: IconProps) => (
  <Svg {...p}><circle cx="16" cy="11" r="5.5" /><path d="M5 28c0-6 5-10 11-10s11 4 11 10z" /></Svg>
);

export const BookIcon = (p: IconProps) => (
  <Svg {...p}><path d="M16 8c-3-2-7-2.5-11-2v18c4-.5 8 0 11 2 3-2 7-2.5 11-2V6c-4-.5-8 0-11 2z" /><path d="M16 8v18" /><path d="m21 11 1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L18 13.300l2-.3z" strokeWidth={1.2} /></Svg>
);

export const GearIcon = (p: IconProps) => (
  <Svg {...p}><circle cx="16" cy="16" r="4.5" /><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.400l2.8 2.8M6.8 25.200l2.8-2.800M22.4 9.6l2.8-2.8" /><circle cx="16" cy="16" r="9" /></Svg>
);

// Llama azul de las almas.
export const SoulFlameIcon = ({ size = 24, className }: IconProps) => (
  <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true" focusable="false">
    <defs><linearGradient id="sf-g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#1d4ed8" /><stop offset=".55" stopColor="#38bdf8" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient></defs>
    <path d="M16 3c1 5 8 9 8 16a8 8 0 0 1-16 0c0-4 2-6 4-8 .3 2 1.2 3 2.5 3.5C13.5 10 14 6 16 3z" fill="url(#sf-g)" />
    <path d="M16 14c.5 3 4 4.5 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4 .8.8 1.5 1 1.5 1S15.6 16 16 14z" fill="#e0f2fe" opacity=".85" />
  </svg>
);

// Orbe de magículas.
export const MagiculeOrbIcon = ({ size = 24, className }: IconProps) => (
  <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true" focusable="false">
    <defs><radialGradient id="mo-g" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#f5f3ff" /><stop offset=".45" stopColor="#a78bfa" /><stop offset="1" stopColor="#4c1d95" /></radialGradient></defs>
    <circle cx="16" cy="16" r="11" fill="url(#mo-g)" />
    <ellipse cx="12" cy="11" rx="3.5" ry="2" fill="#fff" opacity=".55" />
    <circle cx="22" cy="21" r="1.2" fill="#fff" opacity=".6" /><circle cx="19" cy="24" r=".8" fill="#fff" opacity=".5" />
  </svg>
);

// Iconos de estadísticas (HP, MP, STR, MAG, DEF, SPD).
export const StatIcon = ({ stat, size = 14 }: { stat: string; size?: number }) => {
  const paths: Record<string, ReactNode> = {
    hp: <path d="M16 27C6 20 4 14 4 10a6 6 0 0 1 12-1 6 6 0 0 1 12 1c0 4-2 10-12 17z" />,
    mp: <path d="M16 4c5 7 8 10 8 15a8 8 0 0 1-16 0c0-5 3-8 8-15z" />,
    str: <path d="M8 24 24 8M20 6l6 6M6 20l6 6" />,
    mag: <path d="m16 4 3 9 9 3-9 3-3 9-3-9-9-3 9-3z" />,
    def: <path d="M16 4 6 8v8c0 6 4 10 10 12 6-2 10-6 10-12V8z" />,
    spd: <path d="M18 3 7 18h8l-2 11 12-16h-8z" />,
  };
  return <Svg size={size}>{paths[stat] ?? <circle cx="16" cy="16" r="8" />}</Svg>;
};

export const AnvilIcon = (p: IconProps) => (
  <Svg {...p}><path d="M4 8h18c0 4-3 6-7 6v4h5v4H9v-4h4v-4C9 14 8 12 4 8z" /><path d="M22 8h6c0 3-3 5-6 5" /></Svg>
);
export const FlaskIcon = (p: IconProps) => (
  <Svg {...p}><path d="M12 4h8M14 4v8L6 25c-1 2 0 3 2 3h16c2 0 3-1 2-3l-8-13V4" /><path d="M10 21h12" /></Svg>
);
export const CoinsIcon = (p: IconProps) => (
  <Svg {...p}><circle cx="16" cy="16" r="11" /><path d="M16 9v14M12 13c0-2 8-2 8 0s-8 2-8 4 8 2 8 0" strokeWidth={1.4} /></Svg>
);
export const ShopIcon = (p: IconProps) => (
  <Svg {...p}><path d="M4 12 6 5h20l2 7c0 2-2 3-3 3s-3-1-3-3c0 2-2 3-3 3s-3-1-3-3c0 2-2 3-3 3s-3-1-3-3c0 2-2 3-3 3s-3-1-3-3z" /><path d="M7 16v11h18V16M13 27v-7h6v7" /></Svg>
);
export const ScrollIcon = (p: IconProps) => (
  <Svg {...p}><path d="M9 5h16v19a3 3 0 0 1-3 3H8a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3" /><path d="M13 11h8M13 16h8M13 21h5" /></Svg>
);
export const FlaskFuseIcon = (p: IconProps) => (
  <Svg {...p}><circle cx="11" cy="16" r="7" /><circle cx="21" cy="16" r="7" /></Svg>
);
export const CrownIcon = (p: IconProps) => (
  <Svg {...p}><path d="M5 24 4 10l7 6 5-9 5 9 7-6-1 14z" /><path d="M5 28h22" /></Svg>
);
export const UpArrowIcon = (p: IconProps) => (
  <Svg {...p}><path d="M16 27V6M8 14l8-8 8 8" /></Svg>
);
export const HammerIcon = (p: IconProps) => (
  <Svg {...p}><path d="M5 12 12 5l5 5-2 2 2 2 2-2 3 3-9 9-3-3 2-2-2-2-2 2z" /><path d="m21 17 6 6" /></Svg>
);
export const LeafIcon = (p: IconProps) => (
  <Svg {...p}><path d="M6 26C6 14 13 6 27 5c0 14-7 21-17 21" /><path d="M6 26c5-8 9-11 14-14" /></Svg>
);
