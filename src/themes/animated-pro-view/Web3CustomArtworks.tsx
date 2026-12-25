import type {
  Web3CoreServiceItem,
  Web3CounterStat,
  Web3FirmHighlight,
  Web3PillarItem,
  Web3WorkShowcaseItem,
} from './web3PageData';

/* Custom SVG backdrop for the NFTs Extended Card */
export function Web3NftMosaicArtwork() {
  const blocks = [
    { x: 24, y: 34, c: '#FFDE1A', o: 0.7 },
    { x: 64, y: 22, c: '#F59E0B', o: 0.55 },
    { x: 108, y: 30, c: '#FFFFFF', o: 0.4 },
    { x: 152, y: 26, c: '#FFDE1A', o: 0.65 },
    { x: 204, y: 32, c: '#F59E0B', o: 0.5 },
    { x: 256, y: 20, c: '#FFDE1A', o: 0.7 },
    { x: 300, y: 38, c: '#FFFFFF', o: 0.35 },
    { x: 40, y: 175, c: '#F59E0B', o: 0.55 },
    { x: 96, y: 184, c: '#FFDE1A', o: 0.75 },
    { x: 156, y: 178, c: '#FFFFFF', o: 0.38 },
    { x: 214, y: 188, c: '#FFDE1A', o: 0.6 },
    { x: 274, y: 174, c: '#F59E0B', o: 0.5 },
  ];
  return (
    <svg
      viewBox="0 0 360 240"
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="nftBgGlow" cx="50%" cy="55%" r="60%">
          <stop offset="0%" stopColor="#FFDE1A" stopOpacity="0.32" />
          <stop offset="55%" stopColor="#422006" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#070709" stopOpacity="1" />
        </radialGradient>
      </defs>
      <rect width="360" height="240" fill="#070709" />
      <rect width="360" height="240" fill="url(#nftBgGlow)" />
      {/* Subtle perspective grid */}
      <g stroke="rgba(255,222,26,0.16)" strokeWidth="0.9">
        <line x1="0" y1="60" x2="360" y2="60" />
        <line x1="0" y1="120" x2="360" y2="120" />
        <line x1="0" y1="180" x2="360" y2="180" />
        <line x1="60" y1="0" x2="60" y2="240" />
        <line x1="120" y1="0" x2="120" y2="240" />
        <line x1="180" y1="0" x2="180" y2="240" />
        <line x1="240" y1="0" x2="240" y2="240" />
        <line x1="300" y1="0" x2="300" y2="240" />
      </g>
      {blocks.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={b.y}
          width="14"
          height="14"
          rx="2.5"
          fill={b.c}
          fillOpacity={b.o}
        />
      ))}
      <text
        x="180"
        y="142"
        textAnchor="middle"
        fill="#FFFFFF"
        fillOpacity="0.94"
        fontSize="68"
        fontWeight="800"
        letterSpacing="8"
        fontFamily="Montserrat, sans-serif"
      >
        NFT
      </text>
      <text
        x="182"
        y="144"
        textAnchor="middle"
        fill="none"
        stroke="#FFDE1A"
        strokeWidth="1.4"
        fontSize="68"
        fontWeight="800"
        letterSpacing="8"
        fontFamily="Montserrat, sans-serif"
      >
        NFT
      </text>
    </svg>
  );
}

/* Custom SVG backdrop for Wallet Development Extended Card */
export function Web3WalletGrowthArtwork() {
  return (
    <svg
      viewBox="0 0 360 240"
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="walletGlow" cx="55%" cy="62%" r="55%">
          <stop offset="0%" stopColor="#FFDE1A" stopOpacity="0.34" />
          <stop offset="65%" stopColor="#1F1707" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#070709" stopOpacity="1" />
        </radialGradient>
      </defs>
      <rect width="360" height="240" fill="#070709" />
      <rect width="360" height="240" fill="url(#walletGlow)" />
      {/* Ascending golden trend line */}
      <polyline
        points="20,185 88,162 130,174 205,126 248,136 322,68"
        fill="none"
        stroke="#FFDE1A"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon
        points="322,68 308,68 320,82"
        fill="#FFDE1A"
      />
      {/* Orbiting coin badges */}
      <g fill="rgba(255,222,26,0.18)" stroke="#FFDE1A" strokeWidth="1.5">
        <circle cx="84" cy="112" r="14" />
        <circle cx="272" cy="96" r="16" />
        <circle cx="294" cy="166" r="11" />
      </g>
      <text x="84" y="117" textAnchor="middle" fill="#FFDE1A" fontSize="13" fontWeight="700">
        ₿
      </text>
      <text x="272" y="101" textAnchor="middle" fill="#FFDE1A" fontSize="14" fontWeight="700">
        Ξ
      </text>
      {/* Matte leather-dark Web3 hardware wallet */}
      <rect
        x="128"
        y="98"
        width="104"
        height="76"
        rx="14"
        fill="#16161C"
        stroke="#FFDE1A"
        strokeWidth="2"
      />
      <rect x="136" y="106" width="88" height="60" rx="10" fill="#1F1F27" stroke="rgba(255,255,255,0.14)" />
      <rect x="200" y="126" width="38" height="22" rx="6" fill="#2A2A35" stroke="#FFDE1A" strokeWidth="1.5" />
      <circle cx="212" cy="137" r="4" fill="#FFDE1A" />
    </svg>
  );
}

/* 3D Isometric Grey + Gold Icons for "When You Need Web 3.0 Services" */
export function Web3PillarIcon({ kind }: { kind: Web3PillarItem['id'] }) {
  if (kind === 'blockchain') {
    return (
      <svg viewBox="0 0 120 120" className="h-24 w-24 shrink-0" aria-hidden="true">
        {/* Golden connecting chain bars */}
        <path d="M40 36 L60 24 L80 36 M36 74 L60 92 L84 74 M32 54 L60 66 L88 54" fill="none" stroke="#FFDE1A" strokeWidth="4" strokeLinecap="round" />
        {/* 4 Silver-grey 3D cubes */}
        {[
          { x: 60, y: 26 },
          { x: 32, y: 54 },
          { x: 88, y: 54 },
          { x: 60, y: 86 },
        ].map((c, idx) => (
          <g key={idx} transform={`translate(${c.x}, ${c.y})`}>
            <polygon points="0,-13 13,-6 0,1 -13,-6" fill="#D4D4D8" />
            <polygon points="-13,-6 0,1 0,15 -13,8" fill="#71717A" />
            <polygon points="13,-6 0,1 0,15 13,8" fill="#A1A1AA" />
          </g>
        ))}
        {/* Center core block */}
        <g transform="translate(60, 56)">
          <polygon points="0,-12 12,-5 0,2 -12,-5" fill="#F4F4F5" />
          <polygon points="-12,-5 0,2 0,14 -12,7" fill="#52525B" />
          <polygon points="12,-5 0,2 0,14 12,7" fill="#8E8E98" />
        </g>
      </svg>
    );
  }
  if (kind === 'decentralized') {
    return (
      <svg viewBox="0 0 120 120" className="h-24 w-24 shrink-0" aria-hidden="true">
        {/* Radial grey arrows */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <g key={deg} transform={`translate(60,60) rotate(${deg})`}>
            <path d="M0,-24 L0,-44 M-5,-39 L0,-46 L5,-39" fill="none" stroke="#9CA3AF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="0" cy="-50" r="3" fill="#FFDE1A" />
          </g>
        ))}
        {/* Center golden coin */}
        <circle cx="60" cy="60" r="22" fill="#EAB308" />
        <circle cx="60" cy="60" r="18" fill="#FFDE1A" />
        <path d="M52 54 L60 54 L60 66 M68 58 L60 58" fill="none" stroke="#523A00" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="60" cy="66" r="2.2" fill="#523A00" />
        <circle cx="68" cy="58" r="2.2" fill="#523A00" />
      </svg>
    );
  }
  if (kind === 'security') {
    return (
      <svg viewBox="0 0 120 120" className="h-24 w-24 shrink-0" aria-hidden="true">
        {/* Circuit stems */}
        <path d="M22 48 L36 48 M20 68 L38 68 M98 52 L82 52 M96 74 L80 74" stroke="#FFDE1A" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="20" cy="48" r="2.5" fill="#FFDE1A" />
        <circle cx="18" cy="68" r="2.5" fill="#FFDE1A" />
        <circle cx="100" cy="52" r="2.5" fill="#FFDE1A" />
        <circle cx="98" cy="74" r="2.5" fill="#FFDE1A" />
        {/* Golden top padlock shackle */}
        <path d="M44 46 V32 C44 21 76 21 76 32 V46" fill="none" stroke="#FFDE1A" strokeWidth="6" strokeLinecap="round" />
        {/* Layered 3D Shield */}
        <path d="M60 28 L92 38 V62 C92 81 78 94 60 100 C42 94 28 81 28 62 V38 Z" fill="#A1A1AA" />
        <path d="M60 32 L88 41 V61 C88 78 75 90 60 95 V32 Z" fill="#71717A" />
        {/* Gold checkmark */}
        <path d="M47 64 L57 74 L75 52" fill="none" stroke="#FFDE1A" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" className="h-24 w-24 shrink-0" aria-hidden="true">
      {/* Diagonal neural pins */}
      {[45, 135, 225, 315].map((deg) => (
        <g key={deg} transform={`translate(60,60) rotate(${deg})`}>
          <line x1="0" y1="-26" x2="0" y2="-44" stroke="#71717A" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="0" cy="-46" r="5" fill="#A1A1AA" />
        </g>
      ))}
      <circle cx="60" cy="60" r="26" fill="#EAB308" />
      <circle cx="60" cy="60" r="22" fill="#FFDE1A" />
      <rect x="44" y="45" width="32" height="30" rx="6" fill="#27272A" />
      <text x="60" y="65" textAnchor="middle" fill="#F4F4F5" fontSize="15" fontWeight="800" fontFamily="Montserrat, sans-serif">
        AI
      </text>
    </svg>
  );
}

/* Overhanging Top 3D Icons for "Our Services That Matters!" */
export function Web3ServeTopBadge({ kind }: { kind: Web3CoreServiceItem['id'] }) {
  if (kind === 'metaverse') {
    return (
      <svg viewBox="0 0 80 64" className="h-16 w-20" aria-hidden="true">
        <path d="M22 18 H58 C66 18 72 26 70 42 C68 50 61 52 55 46 L48 39 H32 L25 46 C19 52 12 50 10 42 C8 26 14 18 22 18 Z" fill="#52525B" stroke="#A1A1AA" strokeWidth="1.5" />
        <rect x="20" y="27" width="12" height="4" rx="2" fill="#FFDE1A" />
        <rect x="24" y="23" width="4" height="12" rx="2" fill="#FFDE1A" />
        <circle cx="54" cy="26" r="3" fill="#FFDE1A" />
        <circle cx="60" cy="31" r="3" fill="#FFDE1A" />
        <circle cx="48" cy="31" r="3" fill="#E4E4E7" />
      </svg>
    );
  }
  if (kind === 'wallets') {
    return (
      <svg viewBox="0 0 80 64" className="h-16 w-20" aria-hidden="true">
        <circle cx="44" cy="18" r="11" fill="#FFDE1A" />
        <rect x="18" y="20" width="44" height="34" rx="7" fill="#3F3F46" stroke="#A1A1AA" strokeWidth="1.5" />
        <rect x="44" y="31" width="22" height="12" rx="4" fill="#FFDE1A" />
        <circle cx="51" cy="37" r="2.5" fill="#18181B" />
      </svg>
    );
  }
  if (kind === 'exchange') {
    return (
      <svg viewBox="0 0 80 64" className="h-16 w-20" aria-hidden="true">
        <polygon points="14,14 64,22 64,54 14,44" fill="#FFDE1A" stroke="#FDE047" strokeWidth="1.5" />
        <polygon points="14,14 64,22 64,30 14,22" fill="#27272A" />
        <circle cx="20" cy="19" r="1.5" fill="#FFDE1A" />
        <circle cx="26" cy="20" r="1.5" fill="#FFDE1A" />
        <text x="39" y="42" textAnchor="middle" fill="#18181B" fontSize="11" fontWeight="800" fontFamily="Montserrat, sans-serif">
          WEB 3.0
        </text>
      </svg>
    );
  }
  if (kind === 'nft-marketplace') {
    return (
      <svg viewBox="0 0 80 64" className="h-16 w-20" aria-hidden="true">
        <rect x="16" y="18" width="44" height="34" rx="6" fill="#3F3F46" stroke="#A1A1AA" strokeWidth="1.5" />
        <rect x="23" y="25" width="30" height="4" rx="2" fill="#71717A" />
        <rect x="23" y="34" width="18" height="4" rx="2" fill="#71717A" />
        <circle cx="53" cy="43" r="11" fill="#27272A" stroke="#FFDE1A" strokeWidth="2" />
        <text x="53" y="47" textAnchor="middle" fill="#FFDE1A" fontSize="9" fontWeight="800">
          NFT
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 64" className="h-16 w-20" aria-hidden="true">
      <circle cx="48" cy="22" r="11" fill="#52525B" stroke="#71717A" strokeWidth="3" strokeDasharray="4 2" />
      <circle cx="52" cy="40" r="11" fill="#52525B" stroke="#71717A" strokeWidth="3" strokeDasharray="4 2" />
      <circle cx="29" cy="31" r="13" fill="#FFDE1A" />
      <text x="29" y="36" textAnchor="middle" fill="#18181B" fontSize="14" fontWeight="900">
        $
      </text>
    </svg>
  );
}

/* Outline Yellow Icons for Stats Row */
export function Web3CounterIcon({ kind }: { kind: Web3CounterStat['id'] }) {
  if (kind === 'experience') {
    return (
      <svg viewBox="0 0 56 56" className="h-12 w-12 shrink-0 text-[#FFDE1A]" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <rect x="8" y="16" width="40" height="28" rx="4" />
        <path d="M20 16 V11 C20 9.5 21 8.5 22.5 8.5 H33.5 C35 8.5 36 9.5 36 11 V16" />
        <path d="M8 27 H48" />
        <rect x="24" y="25" width="8" height="5" rx="1" />
      </svg>
    );
  }
  if (kind === 'professionals') {
    return (
      <svg viewBox="0 0 56 56" className="h-12 w-12 shrink-0 text-[#FFDE1A]" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <circle cx="28" cy="17" r="6" />
        <circle cx="15" cy="21" r="4.5" />
        <circle cx="41" cy="21" r="4.5" />
        <path d="M18 44 V34 C18 29 22 26 28 26 C34 26 38 29 38 34 V44" />
        <path d="M8 44 V36 C8 32 11 29.5 15 29.5" />
        <path d="M48 44 V36 C48 32 45 29.5 41 29.5" />
      </svg>
    );
  }
  if (kind === 'projects') {
    return (
      <svg viewBox="0 0 56 56" className="h-12 w-12 shrink-0 text-[#FFDE1A]" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <rect x="10" y="12" width="36" height="25" rx="3" />
        <path d="M6 42 H50" strokeLinecap="round" />
        <path d="M28 18 V29 M23 23 L28 18 L33 23" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 56 56" className="h-12 w-12 shrink-0 text-[#FFDE1A]" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <circle cx="28" cy="28" r="19" />
      <circle cx="22" cy="23" r="1.8" fill="currentColor" />
      <circle cx="34" cy="23" r="1.8" fill="currentColor" />
      <path d="M19 32 C22 37 34 37 37 32" strokeLinecap="round" />
    </svg>
  );
}

/* 3D Badges inside Staggered "Catch The Best Web 3.0 Development Firm" Circles */
export function Web3FirmCircleIcon({ kind }: { kind: Web3FirmHighlight['id'] }) {
  if (kind === 'tech-team') {
    return (
      <svg viewBox="0 0 96 96" className="h-20 w-20" aria-hidden="true">
        <circle cx="34" cy="36" r="11" fill="#F59E0B" />
        <circle cx="62" cy="36" r="11" fill="#FFDE1A" />
        <path d="M18 68 C18 55 26 50 34 50 C42 50 50 55 50 68 Z" fill="#52525B" />
        <path d="M46 68 C46 55 54 50 62 50 C70 50 78 55 78 68 Z" fill="#71717A" />
        <polyline points="24,78 40,68 54,75 72,64" fill="none" stroke="#FFDE1A" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'support') {
    return (
      <svg viewBox="0 0 96 96" className="h-20 w-20" aria-hidden="true">
        <circle cx="48" cy="38" r="15" fill="#E4E4E7" />
        <path d="M31 38 C31 25 65 25 65 38" fill="none" stroke="#52525B" strokeWidth="6" />
        <circle cx="31" cy="40" r="5" fill="#FFDE1A" />
        <circle cx="65" cy="40" r="5" fill="#FFDE1A" />
        <rect x="30" y="54" width="36" height="20" rx="6" fill="#FFDE1A" />
        <rect x="36" y="58" width="24" height="14" rx="3" fill="#D4D4D8" />
      </svg>
    );
  }
  if (kind === 'resourceful') {
    return (
      <svg viewBox="0 0 96 96" className="h-20 w-20" aria-hidden="true">
        <rect x="20" y="54" width="14" height="20" rx="3" fill="#FACC15" />
        <rect x="40" y="44" width="14" height="30" rx="3" fill="#FFDE1A" />
        <rect x="60" y="34" width="14" height="40" rx="3" fill="#F59E0B" />
        <polyline points="22,44 42,32 54,36 74,22" fill="none" stroke="#71717A" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <polygon points="76,20 65,20 74,30" fill="#71717A" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 96 96" className="h-20 w-20" aria-hidden="true">
      <circle cx="48" cy="48" r="24" fill="#D4D4D8" />
      <circle cx="48" cy="48" r="16" fill="#71717A" />
      <circle cx="48" cy="48" r="8" fill="#FFDE1A" />
      <path d="M74 22 L49 47" stroke="#FFDE1A" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="74" cy="22" r="4" fill="#52525B" />
    </svg>
  );
}

/* Framed UI Preview Card Graphics for "Our Work" Showcase */
export function Web3WorkMockupScreen({ item }: { item: Web3WorkShowcaseItem }) {
  return (
    <div
      className="relative aspect-[16/11] w-full overflow-hidden rounded-xl border border-white/15 p-4 sm:p-5 flex flex-col justify-between"
      style={{
        background: `radial-gradient(circle at 75% 22%, ${item.accentColor}30, #232428 72%)`,
      }}
    >
      {/* Framed mini laptop display */}
      <div className="mx-auto w-full max-w-[92%] rounded-lg border border-white/15 bg-[#1B1C20] p-3.5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white/30" />
            <span className="h-2 w-2 rounded-full bg-white/20" />
            <span className="h-2 w-2 rounded-full bg-white/20" />
          </div>
          <span
            className="text-[10px] font-bold uppercase tracking-wider"
            style={{ color: item.accentColor }}
          >
            {item.screenBadge}
          </span>
        </div>
        <div className="space-y-1.5">
          <h4 className="font-display text-sm sm:text-base font-extrabold text-white leading-snug">
            {item.screenHeadline}
          </h4>
          <p className="text-[11px] text-slate-400 leading-relaxed">{item.screenSubline}</p>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[10px] font-semibold text-slate-300">
            Web3 Core
          </div>
          <div className="rounded border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[10px] font-semibold text-slate-300">
            On-Chain
          </div>
          <div
            className="rounded px-2 py-1.5 text-[10px] font-bold text-black text-center"
            style={{ backgroundColor: item.accentColor }}
          >
            Live Build
          </div>
        </div>
      </div>

      {/* Bottom project title + arrow matching reference */}
      <div className="flex items-center justify-between pt-3">
        <div>
          <div className="font-display text-lg font-extrabold text-white">{item.title}</div>
          <div className="text-xs text-slate-400">{item.tagline}</div>
        </div>
        <span className="text-xl text-white transition-transform group-hover:translate-x-1">→</span>
      </div>
    </div>
  );
}
