import type { ReactNode } from "react";
import clsx from "clsx";

const INK = "#3a2620";
const RUST = "#a63f22";
const RUST_DARK = "#7e2c14";
const IVORY = "#fffaf2";
const GOLD = "#e3a33c";
const SAND = "#f3e2c4";
const LEAF = "#5f8a3a";

/**
 * The hanging shop signboard used above every section title: a rust plate on a
 * string from a nail. `short` replaces a long label on phones so it fits.
 */
export function SignPlate({ children, short, center = false, className }: { children: ReactNode; short?: ReactNode; center?: boolean; className?: string }) {
  return (
    <p className={clsx("vm-bz-plate", center && "vm-bz-plate-center", className)}>
      <span className="vm-bz-plate-board">
        <i aria-hidden="true" />
        {short ? (
          <>
            <span className="vm-bz-plate-long">{children}</span>
            <span className="vm-bz-plate-short">{short}</span>
          </>
        ) : (
          <span>{children}</span>
        )}
        <i aria-hidden="true" />
      </span>
    </p>
  );
}

/** Striped shop awning (shamiana) with a scalloped edge. */
export function Awning({ className }: { className?: string }) {
  const stripes = 11;
  const w = 40;
  return (
    <svg className={className} viewBox={`0 0 ${stripes * w} 66`} fill="none" aria-hidden="true">
      {Array.from({ length: stripes }, (_, i) => {
        const fill = i % 2 ? IVORY : RUST;
        const x = i * w;
        return (
          <g key={i}>
            <rect x={x} y="1" width={w} height="44" fill={fill} />
            <path d={`M${x} 44 a${w / 2} ${w / 2} 0 0 0 ${w} 0 Z`} fill={fill} stroke={INK} strokeWidth="2" />
          </g>
        );
      })}
      <rect x="1" y="1" width={stripes * w - 2} height="43" stroke={INK} strokeWidth="2" />
    </svg>
  );
}

/** A small kirana counter: awning, shelves of jars, tarazu, garland and sacks of grain. */
export function KiranaShop({ className }: { className?: string }) {
  const stripes = 10;
  const jar = (x: number, y: number, fill: string, lid: string) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y + 4} width="28" height="26" rx="4" fill={IVORY} stroke={INK} strokeWidth="2" />
      <rect x={x + 2} y={y + 16} width="24" height="12" rx="2" fill={fill} />
      <rect x={x - 1} y={y} width="30" height="7" rx="2" fill={lid} stroke={INK} strokeWidth="2" />
    </g>
  );
  return (
    <svg className={className} viewBox="0 0 360 250" fill="none" role="img" aria-label="A kirana shop counter">
      {/* Frame and back wall */}
      <rect x="34" y="62" width="292" height="168" fill="#f6e7d3" stroke={INK} strokeWidth="2.5" />
      <rect x="34" y="62" width="10" height="168" fill={RUST} stroke={INK} strokeWidth="2.5" />
      <rect x="316" y="62" width="10" height="168" fill={RUST} stroke={INK} strokeWidth="2.5" />
      {/* Shelves */}
      <rect x="44" y="72" width="272" height="7" fill={RUST} stroke={INK} strokeWidth="2" />
      <rect x="50" y="112" width="160" height="6" fill={RUST} stroke={INK} strokeWidth="2" />
      <rect x="50" y="146" width="160" height="6" fill={RUST} stroke={INK} strokeWidth="2" />
      <line x1="128" y1="79" x2="128" y2="152" stroke={INK} strokeWidth="2" />
      {jar(58, 80, GOLD, LEAF)}
      {jar(92, 80, "#c0412b", RUST)}
      {jar(140, 80, LEAF, LEAF)}
      {jar(174, 80, "#e8a13a", RUST)}
      {jar(58, 117, "#e8a13a", LEAF)}
      {jar(92, 117, "#c0412b", RUST)}
      {/* Tarazu on the counter */}
      <path d="M262 92v64" stroke={INK} strokeWidth="3" />
      <circle cx="262" cy="90" r="5" fill={GOLD} stroke={INK} strokeWidth="2" />
      <path d="M222 100h80" stroke={GOLD} strokeWidth="5" strokeLinecap="round" />
      <path d="M222 100h80" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity=".6" />
      <path d="M226 102l-12 30M226 102l12 30M298 102l-12 30M298 102l12 30" stroke={INK} strokeWidth="1.5" />
      <path d="M210 132h32a16 9 0 0 1-32 0Z" fill={GOLD} stroke={INK} strokeWidth="2" />
      <path d="M282 132h32a16 9 0 0 1-32 0Z" fill={GOLD} stroke={INK} strokeWidth="2" />
      <path d="M250 156h24l4 6h-32Z" fill={RUST} stroke={INK} strokeWidth="2" />
      {/* Marigold garland */}
      {[0, 1, 2, 3, 4, 5].map(i => (
        <g key={i}>
          <circle cx={i % 2 ? 300 : 308} cy={84 + i * 10} r="5.5" fill="#f2a12e" stroke="#c46a12" strokeWidth="1.5" />
          {i % 2 ? <path d={`M${294} ${86 + i * 10}c-6 0-8 4-8 6 4 0 7-2 8-6Z`} fill={LEAF} /> : null}
        </g>
      ))}
      {/* Counter */}
      <rect x="38" y="160" width="284" height="10" rx="2" fill="#e8b65a" stroke={INK} strokeWidth="2.5" />
      <rect x="44" y="170" width="272" height="60" fill={RUST} stroke={INK} strokeWidth="2.5" />
      <rect x="128" y="180" width="70" height="38" rx="2" fill={IVORY} stroke={INK} strokeWidth="2" />
      <rect x="210" y="180" width="96" height="38" rx="2" fill={IVORY} stroke={INK} strokeWidth="2" />
      <path d="M220 188v20" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      {/* Awning */}
      <rect x="44" y="6" width="272" height="7" rx="2" fill={RUST} stroke={INK} strokeWidth="2" />
      {Array.from({ length: stripes }, (_, i) => {
        const fill = i % 2 ? IVORY : RUST;
        const tl = 44 + 27.2 * i;
        const tr = 44 + 27.2 * (i + 1);
        const bl = 22 + 31.6 * i;
        const br = 22 + 31.6 * (i + 1);
        return (
          <g key={i}>
            <path d={`M${tl} 13H${tr}L${br} 50H${bl}Z`} fill={fill} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <path d={`M${bl} 50a${(br - bl) / 2} 11 0 0 0 ${br - bl} 0Z`} fill={fill} stroke={INK} strokeWidth="2" />
          </g>
        );
      })}
      {/* Sacks of grain in front */}
      <path d="M14 196c-2-16 8-28 22-30h22c14 2 22 14 20 30-2 18-6 34-30 36-28 2-32-18-34-36Z" fill={SAND} stroke={INK} strokeWidth="2.5" />
      <ellipse cx="47" cy="170" rx="30" ry="9" fill="#e8a13a" stroke={INK} strokeWidth="2" />
      <path d="M32 200h28v22H32Z" fill={LEAF} opacity=".85" />
      <path d="M70 202c-2-14 6-24 18-26h18c12 2 20 12 18 26-2 16-6 30-27 32-25 2-25-16-27-32Z" fill={IVORY} stroke={INK} strokeWidth="2.5" />
      <ellipse cx="97" cy="178" rx="24" ry="8" fill={IVORY} stroke={INK} strokeWidth="2" />
      {[86, 94, 102, 108, 90, 98].map((x, i) => (
        <circle key={i} cx={x} cy={i < 4 ? 175 : 171} r="2.2" fill="#d9c39b" />
      ))}
      <rect x="88" y="196" width="18" height="22" rx="2" fill={LEAF} stroke={INK} strokeWidth="1.5" />
      <path d="M97 202v12M93 206l4 3 4-3" stroke={IVORY} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Red bahi-khata ledger tied with a gold ribbon. */
export function KhataIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="10" y="7" width="44" height="52" rx="3" fill={RUST} stroke={INK} strokeWidth="2.5" />
      <path d="M17 7v52" stroke={RUST_DARK} strokeWidth="3" />
      <path d="M35 7v52M10 33h44" stroke={GOLD} strokeWidth="3" />
      <path d="M35 33c-6-8-12-6-11-1 1 4 8 3 11 1Zm0 0c6-8 12-6 11-1-1 4-8 3-11 1Z" fill={GOLD} stroke={INK} strokeWidth="1.5" />
      <path d="M35 33l-6 9M35 33l6 9" stroke={GOLD} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** A tied jute bori (sack) with a sprout: stock. */
export function BoriIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M22 22c-8 4-14 14-14 24 0 8 8 13 24 13s24-5 24-13c0-10-6-20-14-24Z" fill={SAND} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M24 14c2-6 14-6 16 0l-3 8H27Z" fill={SAND} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M22 22h20" stroke={RUST} strokeWidth="4" strokeLinecap="round" />
      <path d="M32 50V38" stroke={LEAF} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M32 42c-6 0-8-5-8-7 5 0 8 3 8 7Zm0-2c6 0 8-5 8-7-5 0-8 3-8 7Z" fill={LEAF} />
      <path d="M50 46l8 4-6 4" fill={RUST} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

/** A loaded tempo: purchases arriving from suppliers. */
export function TempoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="10" y="12" width="13" height="12" fill={GOLD} stroke={INK} strokeWidth="2" />
      <rect x="22" y="16" width="11" height="8" fill="#e8b65a" stroke={INK} strokeWidth="2" />
      <path d="M14 12l3 4 3-4" stroke={RUST} strokeWidth="1.5" />
      <rect x="5" y="24" width="34" height="20" rx="2" fill={RUST} stroke={INK} strokeWidth="2.5" />
      <path d="M39 28h11l8 9v7H39Z" fill={RUST} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M43 31h6l5 6H43Z" fill={IVORY} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 34h28" stroke={RUST_DARK} strokeWidth="2" />
      <circle cx="16" cy="47" r="6" fill={INK} />
      <circle cx="16" cy="47" r="2.5" fill={GOLD} />
      <circle cx="48" cy="47" r="6" fill={INK} />
      <circle cx="48" cy="47" r="2.5" fill={GOLD} />
    </svg>
  );
}

/** Brass tarazu (weighing scale) above the pricing plans. */
export function TarazuIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="8" r="4" fill={GOLD} stroke={INK} strokeWidth="2" />
      <path d="M32 12v38" stroke={INK} strokeWidth="3.5" />
      <path d="M10 18h44" stroke={GOLD} strokeWidth="5" strokeLinecap="round" />
      <path d="M10 18h44" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
      <path d="M12 20 5 36M12 20l7 16M52 20l-7 16M52 20l7 16" stroke={INK} strokeWidth="1.5" />
      <path d="M3 36h18a9 6 0 0 1-18 0Z" fill={GOLD} stroke={INK} strokeWidth="2" />
      <path d="M43 36h18a9 6 0 0 1-18 0Z" fill={GOLD} stroke={INK} strokeWidth="2" />
      <path d="M22 52h20l4 6H18Z" fill={RUST} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
