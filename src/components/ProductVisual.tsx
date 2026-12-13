import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductVisualProps {
  src: string;
  alt: string;
  className?: string;
}

function StudioSvgRender({ kind }: { kind: string }) {
  switch (kind) {
    case 'lamp':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F4F5" />
          <ellipse cx="160" cy="204" rx="58" ry="8" fill="#E4E4E7" />
          <rect x="116" y="192" width="88" height="12" rx="4" fill="#27272A" />
          <path d="M168 192 L188 78 L112 56" stroke="#18181B" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="188" cy="78" r="6" fill="#2563EB" />
          <rect x="76" y="48" width="76" height="12" rx="6" fill="#18181B" />
          <path d="M84 60 L144 60 L164 140 L64 140 Z" fill="#2563EB" opacity="0.1" />
        </svg>
      );
    case 'gan':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F4F5" />
          <ellipse cx="160" cy="196" rx="64" ry="8" fill="#E4E4E7" />
          <rect x="106" y="68" width="108" height="124" rx="14" fill="#1E293B" />
          <rect x="114" y="76" width="92" height="108" rx="10" fill="#0F172A" />
          <rect x="128" y="94" width="64" height="26" rx="4" fill="#1E293B" stroke="#334155" strokeWidth="1" />
          <text x="160" y="111" textAnchor="middle" fill="#60A5FA" fontSize="12" fontFamily="monospace" fontWeight="600">140W GaN</text>
          <rect x="132" y="138" width="14" height="6" rx="3" fill="#94A3B8" />
          <rect x="153" y="138" width="14" height="6" rx="3" fill="#94A3B8" />
          <rect x="174" y="138" width="14" height="6" rx="3" fill="#94A3B8" />
          <rect x="148" y="156" width="24" height="8" rx="2" fill="#2563EB" />
        </svg>
      );
    case 'mic':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F4F5" />
          <ellipse cx="160" cy="204" rx="52" ry="8" fill="#E4E4E7" />
          <rect x="122" y="192" width="76" height="10" rx="5" fill="#18181B" />
          <rect x="156" y="154" width="8" height="40" fill="#3F3F46" />
          <path d="M126 112 C126 164 194 164 194 112" stroke="#27272A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <rect x="136" y="54" width="48" height="86" rx="24" fill="#18181B" />
          <rect x="140" y="58" width="40" height="44" rx="20" fill="#52525B" />
          <line x1="142" y1="74" x2="178" y2="74" stroke="#27272A" strokeWidth="2" />
          <line x1="142" y1="86" x2="178" y2="86" stroke="#27272A" strokeWidth="2" />
          <circle cx="160" cy="118" r="5" fill="#2563EB" />
        </svg>
      );
    case 'flask':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F4F5" />
          <ellipse cx="160" cy="202" rx="44" ry="8" fill="#E4E4E7" />
          <rect x="130" y="64" width="60" height="134" rx="12" fill="#1E293B" />
          <rect x="134" y="42" width="52" height="22" rx="4" fill="#0F172A" />
          <rect x="144" y="34" width="32" height="10" rx="3" fill="#2563EB" />
          <rect x="136" y="68" width="10" height="122" rx="4" fill="#334155" opacity="0.5" />
        </svg>
      );
    case 'deskmat':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F4F5" />
          <polygon points="48,162 248,176 286,96 86,84" fill="#334155" />
          <polygon points="48,162 248,176 248,182 48,168" fill="#1E293B" />
          <polygon points="86,84 286,96 278,112 78,100" fill="#78350F" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#F4F4F5" />
          <rect x="96" y="56" width="128" height="128" rx="16" fill="#E2E8F0" />
          <rect x="116" y="76" width="88" height="88" rx="10" fill="#CBD5E1" />
          <circle cx="160" cy="120" r="18" fill="#2563EB" opacity="0.85" />
        </svg>
      );
  }
}

export function ProductVisual({ src, alt, className = '' }: ProductVisualProps) {
  const [errored, setErrored] = useState(false);

  if (src?.startsWith('svg:')) {
    const kind = src.slice(4);
    return (
      <div className={`w-full h-full overflow-hidden bg-zinc-100 ${className}`}>
        <StudioSvgRender kind={kind} />
      </div>
    );
  }

  if (!src || errored) {
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 p-4 text-center ${className}`}>
        <Package className="w-8 h-8 mb-2 stroke-[1.5]" />
        <span className="text-xs font-medium text-slate-500 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
