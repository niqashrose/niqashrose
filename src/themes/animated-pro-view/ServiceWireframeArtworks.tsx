import { motion } from 'motion/react';
import type { ServiceArtworkKey } from './servicesShowcaseData';

const GOLD = '#FFDE1A';
const WIRE = 'rgba(255, 255, 255, 0.28)';
const WIRE_BRIGHT = 'rgba(255, 255, 255, 0.48)';
const SURFACE = '#090A0F';
const SURFACE_ALT = '#11131B';

function IsoCube({
  x,
  y,
  size = 38,
  outlineOnly = false,
  stroke = WIRE,
}: {
  x: number;
  y: number;
  size?: number;
  outlineOnly?: boolean;
  stroke?: string;
}) {
  const dx = size * 0.866;
  const dy = size * 0.5;
  const h = size;
  const top = `M ${x} ${y - h} L ${x + dx} ${y - dy} L ${x} ${y} L ${x - dx} ${y - dy} Z`;
  const left = `M ${x - dx} ${y - dy} L ${x} ${y} L ${x} ${y + h} L ${x - dx} ${y + dy} Z`;
  const right = `M ${x + dx} ${y - dy} L ${x} ${y} L ${x} ${y + h} L ${x + dx} ${y + dy} Z`;

  return (
    <g>
      <path d={top} fill={outlineOnly ? 'none' : SURFACE_ALT} stroke={stroke} strokeWidth="1.35" strokeLinejoin="round" />
      <path d={left} fill={outlineOnly ? 'none' : SURFACE} stroke={stroke} strokeWidth="1.35" strokeLinejoin="round" />
      <path d={right} fill={outlineOnly ? 'none' : '#050609'} stroke={stroke} strokeWidth="1.35" strokeLinejoin="round" />
    </g>
  );
}

function GearShape({
  cx,
  cy,
  outerR,
  innerR,
  teeth = 8,
  fill = 'none',
  stroke = GOLD,
  strokeWidth = 1.4,
}: {
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  teeth?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
}) {
  const pts: string[] = [];
  const midR = outerR * 0.78;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.22) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.45) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.72) / teeth) * Math.PI * 2;
    pts.push(`${cx + Math.cos(a0) * midR},${cy + Math.sin(a0) * midR}`);
    pts.push(`${cx + Math.cos(a1) * outerR},${cy + Math.sin(a1) * outerR}`);
    pts.push(`${cx + Math.cos(a2) * outerR},${cy + Math.sin(a2) * outerR}`);
    pts.push(`${cx + Math.cos(a3) * midR},${cy + Math.sin(a3) * midR}`);
  }
  return (
    <g>
      <polygon
        points={pts.join(' ')}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <circle cx={cx} cy={cy} r={innerR} fill="#000000" stroke={stroke} strokeWidth={strokeWidth} />
    </g>
  );
}

export function BlockchainWireframe({ reducedMotion = false }: { reducedMotion?: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[430px] select-none">
      <svg viewBox="0 0 420 340" className="w-full h-auto overflow-visible" aria-hidden="true">
        {/* Diagonal Gold Blockchain Links */}
        <g stroke={GOLD} strokeWidth="1.5" strokeLinecap="round" opacity="0.9">
          <line x1="150" y1="115" x2="215" y2="178" />
          <line x1="215" y1="178" x2="292" y2="152" />
          <line x1="150" y1="115" x2="112" y2="235" />
          <line x1="215" y1="178" x2="188" y2="275" />
          <line x1="215" y1="178" x2="288" y2="255" />
        </g>

        {/* Connection Node Dots */}
        <g fill={GOLD}>
          <circle cx="150" cy="115" r="3" />
          <circle cx="215" cy="178" r="3.5" />
          <circle cx="292" cy="152" r="3" />
          <circle cx="112" cy="235" r="3" />
          <circle cx="188" cy="275" r="3" />
          <circle cx="288" cy="255" r="3" />
        </g>

        {/* Floating Mini Gold Wireframe Cubes */}
        <motion.g
          initial={reducedMotion ? false : { y: 10, opacity: 0.4 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <IsoCube x={72} y={48} size={13} outlineOnly stroke={GOLD} />
          <IsoCube x={365} y={132} size={12} outlineOnly stroke={GOLD} />
          <IsoCube x={294} y={66} size={17} outlineOnly stroke="rgba(255,255,255,0.22)" />
        </motion.g>

        {/* Main Isometric Network Cubes */}
        <motion.g
          initial={reducedMotion ? false : { scale: 0.9, opacity: 0.55 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <IsoCube x={150} y={115} size={35} stroke={WIRE_BRIGHT} />
          <IsoCube x={292} y={152} size={31} stroke={WIRE} />
          <IsoCube x={112} y={235} size={36} stroke={WIRE} />
          <IsoCube x={288} y={255} size={34} stroke={WIRE} />
          <IsoCube x={188} y={275} size={30} stroke={WIRE} />
        </motion.g>

        {/* Central Focal Hero Cube */}
        <motion.g
          initial={reducedMotion ? false : { y: -12, opacity: 0.6 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        >
          <IsoCube x={215} y={178} size={40} stroke={WIRE_BRIGHT} />
        </motion.g>
      </svg>
    </div>
  );
}

export function MobileAppWireframe({ reducedMotion = false }: { reducedMotion?: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[440px] select-none">
      <svg viewBox="0 0 440 340" className="w-full h-auto overflow-visible" aria-hidden="true">
        {/* Left Floating UI Window Cards */}
        <motion.g
          initial={reducedMotion ? false : { x: 24, opacity: 0.35 }}
          whileInView={{ x: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <rect x="28" y="96" width="96" height="72" rx="2" fill={SURFACE} stroke={WIRE} strokeWidth="1.2" />
          <rect x="38" y="112" width="26" height="22" fill="none" stroke={GOLD} strokeWidth="1.1" />
          <line x1="72" y1="116" x2="112" y2="116" stroke={GOLD} strokeWidth="1.2" />
          <line x1="72" y1="126" x2="108" y2="126" stroke={WIRE} strokeWidth="1.2" />
          <line x1="72" y1="136" x2="100" y2="136" stroke={WIRE} strokeWidth="1.2" />

          <rect x="12" y="182" width="84" height="54" rx="2" fill={SURFACE} stroke={WIRE} strokeWidth="1.2" />
          <rect x="44" y="246" width="98" height="62" rx="2" fill={SURFACE} stroke={WIRE} strokeWidth="1.2" />
          <rect x="54" y="280" width="14" height="14" fill="none" stroke={WIRE} strokeWidth="1.1" />
          <rect x="74" y="280" width="14" height="14" fill="none" stroke={WIRE} strokeWidth="1.1" />
          <rect x="94" y="280" width="14" height="14" fill="none" stroke={WIRE} strokeWidth="1.1" />
          <rect x="114" y="280" width="14" height="14" fill="none" stroke={WIRE} strokeWidth="1.1" />
        </motion.g>

        {/* Top Wireframe Browser + Left Gears */}
        <motion.g
          initial={reducedMotion ? false : { y: 18, opacity: 0.4 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <rect x="182" y="18" width="128" height="70" rx="2" fill={SURFACE} stroke={WIRE} strokeWidth="1.2" />
          <line x1="182" y1="30" x2="310" y2="30" stroke={WIRE} strokeWidth="1" />
          <circle cx="136" cy="48" r="3" fill="none" stroke={WIRE} />
          <GearShape cx={136} cy={48} outerR={14} innerR={5} fill="none" stroke={GOLD} strokeWidth={1.3} />
          <GearShape cx={116} cy={72} outerR={16} innerR={6} fill="none" stroke={WIRE} strokeWidth={1.3} />
          <GearShape cx={148} cy={78} outerR={12} innerR={4.5} fill="none" stroke={WIRE} strokeWidth={1.3} />
        </motion.g>

        {/* Phone 1 (Left Device with Gold Sidebar & UI Skeleton) */}
        <motion.g
          initial={reducedMotion ? false : { y: 14, opacity: 0.55 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <rect x="148" y="64" width="126" height="248" rx="18" fill={SURFACE_ALT} stroke={WIRE_BRIGHT} strokeWidth="1.5" />
          <rect x="155" y="72" width="112" height="232" rx="13" fill={SURFACE} stroke={WIRE} strokeWidth="1" />
          <path d="M 164 88 L 169 83 L 174 88 V 94 H 164 Z" fill="none" stroke={GOLD} strokeWidth="1.2" />
          {[0, 1, 2, 3, 4].map((row) => (
            <g key={row} transform={`translate(0, ${row * 34})`}>
              <rect x="164" y="108" width="18" height="20" fill="none" stroke={GOLD} strokeWidth="1.15" />
              <line x1="188" y1="112" x2="216" y2="112" stroke={GOLD} strokeWidth="1.2" strokeDasharray="3 2" />
              <line x1="188" y1="119" x2="214" y2="119" stroke={WIRE} strokeWidth="1.1" />
              <line x1="188" y1="126" x2="212" y2="126" stroke={WIRE} strokeWidth="1.1" />
            </g>
          ))}
        </motion.g>

        {/* Phone 2 (Right Foreground Device) */}
        <motion.g
          initial={reducedMotion ? false : { y: -14, opacity: 0.6 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.68, ease: [0.16, 1, 0.3, 1] }}
        >
          <rect x="220" y="72" width="132" height="256" rx="18" fill={SURFACE_ALT} stroke={WIRE_BRIGHT} strokeWidth="1.5" />
          <rect x="228" y="80" width="116" height="240" rx="13" fill={SURFACE} stroke={WIRE} strokeWidth="1" />
          <path d="M 239 97 L 244 92 L 249 97 V 103 H 239 Z" fill="none" stroke={WIRE_BRIGHT} strokeWidth="1.2" />
          <line x1="322" y1="95" x2="334" y2="95" stroke={WIRE_BRIGHT} strokeWidth="1.3" />
          <line x1="322" y1="99" x2="334" y2="99" stroke={WIRE_BRIGHT} strokeWidth="1.3" />
          <line x1="322" y1="103" x2="334" y2="103" stroke={WIRE_BRIGHT} strokeWidth="1.3" />
          <rect x="238" y="114" width="96" height="20" rx="3" fill="none" stroke={WIRE} strokeWidth="1.15" />
          <text x="246" y="127" fill="rgba(255,255,255,0.45)" fontSize="9" fontFamily="Montserrat, sans-serif">
            Text
          </text>
          <circle cx="321" cy="124" r="4" fill="none" stroke={WIRE_BRIGHT} strokeWidth="1.1" />
          {[0, 1, 2, 3].map((row) => (
            <g key={row} transform={`translate(0, ${row * 38})`}>
              <rect x="238" y="148" width="24" height="24" fill="none" stroke={WIRE} strokeWidth="1.2" />
              <line x1="270" y1="154" x2="328" y2="154" stroke={WIRE_BRIGHT} strokeWidth="1.3" />
              <line x1="270" y1="162" x2="322" y2="162" stroke={WIRE} strokeWidth="1.2" />
              <line x1="270" y1="170" x2="310" y2="170" stroke={WIRE} strokeWidth="1.2" />
            </g>
          ))}
        </motion.g>

        {/* Right Gold Check Bubble + Rotating Gears Cluster */}
        <motion.g
          initial={reducedMotion ? false : { x: -16, opacity: 0.45 }}
          whileInView={{ x: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
        >
          <circle cx="384" cy="108" r="19" fill={SURFACE} stroke={GOLD} strokeWidth="1.4" />
          <rect x="374" y="99" width="20" height="16" rx="2" fill="none" stroke={GOLD} strokeWidth="1.3" />
          <path d="M 379 107 L 383 111 L 390 103" fill="none" stroke={GOLD} strokeWidth="1.6" strokeLinecap="round" />

          <GearShape cx={395} cy={194} outerR={24} innerR={8} fill={GOLD} stroke={GOLD} strokeWidth={1.2} />
          <GearShape cx={374} cy={222} outerR={12} innerR={4} fill={GOLD} stroke={GOLD} strokeWidth={1} />
          <GearShape cx={398} cy={242} outerR={16} innerR={5.5} fill="none" stroke={GOLD} strokeWidth={1.3} />
          <GearShape cx={372} cy={252} outerR={12} innerR={4} fill="none" stroke={WIRE} strokeWidth={1.2} />
        </motion.g>
      </svg>
    </div>
  );
}

export function WebDevWireframe({ reducedMotion = false }: { reducedMotion?: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[430px] select-none">
      <svg viewBox="0 0 430 330" className="w-full h-auto overflow-visible" aria-hidden="true">
        {/* Desktop Monitor Frame */}
        <motion.g
          initial={reducedMotion ? false : { scale: 0.94, opacity: 0.55 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <rect x="110" y="54" width="248" height="166" rx="8" fill={SURFACE_ALT} stroke={WIRE_BRIGHT} strokeWidth="1.5" />
          <rect x="120" y="64" width="228" height="140" rx="4" fill={SURFACE} stroke={WIRE} strokeWidth="1" />
          {/* Monitor Stand */}
          <path d="M 216 220 L 208 258 H 260 L 252 220 Z" fill={SURFACE_ALT} stroke={WIRE} strokeWidth="1.4" />
          <line x1="176" y1="258" x2="292" y2="258" stroke={WIRE_BRIGHT} strokeWidth="2" strokeLinecap="round" />
        </motion.g>

        {/* Floating Overlapping Code Panels Inside & Across Screen */}
        <motion.g
          initial={reducedMotion ? false : { x: 18, y: 10, opacity: 0.4 }}
          whileInView={{ x: 0, y: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
        >
          <rect x="166" y="42" width="144" height="104" rx="3" fill={SURFACE} stroke={WIRE_BRIGHT} strokeWidth="1.2" />
          <line x1="178" y1="58" x2="240" y2="58" stroke={GOLD} strokeWidth="2" />
          <line x1="178" y1="70" x2="288" y2="70" stroke={WIRE_BRIGHT} strokeWidth="1.8" />
          <line x1="188" y1="82" x2="274" y2="82" stroke={WIRE} strokeWidth="1.6" />
          <line x1="188" y1="94" x2="262" y2="94" stroke={WIRE} strokeWidth="1.6" />
          <line x1="178" y1="106" x2="292" y2="106" stroke={WIRE_BRIGHT} strokeWidth="1.8" />
          <line x1="188" y1="118" x2="248" y2="118" stroke={GOLD} strokeWidth="1.8" opacity="0.85" />
          <line x1="178" y1="130" x2="276" y2="130" stroke={WIRE} strokeWidth="1.6" />

          {/* Lower Code Block Card */}
          <rect x="234" y="138" width="138" height="86" rx="3" fill={SURFACE_ALT} stroke={WIRE} strokeWidth="1.2" />
          <line x1="246" y1="154" x2="328" y2="154" stroke={WIRE_BRIGHT} strokeWidth="1.6" />
          <line x1="246" y1="166" x2="352" y2="166" stroke={WIRE} strokeWidth="1.4" />
          <line x1="246" y1="178" x2="338" y2="178" stroke={GOLD} strokeWidth="1.6" opacity="0.8" />
          <line x1="246" y1="190" x2="316" y2="190" stroke={WIRE} strokeWidth="1.4" />
          <line x1="246" y1="202" x2="344" y2="202" stroke={WIRE} strokeWidth="1.4" />
        </motion.g>

        {/* Left Gold Badge Tiles (?, Mail, HTTP) */}
        <motion.g
          initial={reducedMotion ? false : { x: -16, opacity: 0.3 }}
          whileInView={{ x: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
        >
          <rect x="52" y="72" width="38" height="38" rx="6" fill={SURFACE_ALT} stroke={GOLD} strokeWidth="1.2" />
          <text x="71" y="98" textAnchor="middle" fill={GOLD} fontSize="20" fontWeight="700" fontFamily="Montserrat, sans-serif">
            ?
          </text>

          <rect x="74" y="128" width="34" height="28" rx="4" fill={SURFACE_ALT} stroke={WIRE_BRIGHT} strokeWidth="1.2" />
          <path d="M 79 133 L 91 143 L 103 133" fill="none" stroke={GOLD} strokeWidth="1.3" />

          <rect x="70" y="176" width="46" height="28" rx="4" fill={SURFACE_ALT} stroke={GOLD} strokeWidth="1.2" />
          <text x="93" y="194" textAnchor="middle" fill={GOLD} fontSize="11" fontWeight="700" fontFamily="Montserrat, sans-serif">
            HTTP
          </text>
        </motion.g>
      </svg>
    </div>
  );
}

export function DesignWireframe({ reducedMotion = false }: { reducedMotion?: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[440px] select-none">
      <svg viewBox="0 0 440 340" className="w-full h-auto overflow-visible" aria-hidden="true">
        {/* Top Floating Chat Bubble + Gold Gear */}
        <motion.g
          initial={reducedMotion ? false : { y: 16, opacity: 0.4 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <rect x="116" y="28" width="66" height="44" rx="4" fill={SURFACE} stroke={WIRE} strokeWidth="1.2" />
          <line x1="128" y1="44" x2="170" y2="44" stroke={WIRE} strokeWidth="1.2" />
          <line x1="128" y1="53" x2="162" y2="53" stroke={WIRE} strokeWidth="1.2" />
          <GearShape cx={224} cy={72} outerR={36} innerR={13} fill="none" stroke={GOLD} strokeWidth={1.3} />
        </motion.g>

        {/* Gold Dashed Cloud Frame Top Right */}
        <motion.g
          initial={reducedMotion ? false : { x: -18, opacity: 0.4 }}
          whileInView={{ x: 0, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        >
          <path
            d="M 304 128 H 378 C 392 128 400 116 398 103 C 396 92 385 85 374 87 C 369 68 349 58 331 64 C 316 68 308 82 308 94 C 296 94 288 104 288 114 C 288 122 295 128 304 128 Z"
            fill="none"
            stroke={GOLD}
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />
          <line x1="342" y1="90" x2="342" y2="114" stroke={GOLD} strokeWidth="1.3" />
          <path d="M 335 107 L 342 115 L 349 107" fill="none" stroke={GOLD} strokeWidth="1.3" />
        </motion.g>

        {/* Main Wireframe UI Canvas Window */}
        <motion.g
          initial={reducedMotion ? false : { scale: 0.94, opacity: 0.55 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <rect x="48" y="84" width="292" height="196" rx="4" fill={SURFACE} stroke={WIRE_BRIGHT} strokeWidth="1.3" />
          <line x1="48" y1="108" x2="340" y2="108" stroke={WIRE} strokeWidth="1" />
          <circle cx="304" cy="96" r="4" fill="none" stroke={WIRE_BRIGHT} strokeWidth="1.3" />
          <circle cx="320" cy="96" r="4" fill="#FFFFFF" />

          {/* Side Gear Inside Window */}
          <GearShape cx={96} cy={166} outerR={24} innerR={9} fill="none" stroke={WIRE} strokeWidth={1.2} />

          {/* Center Photo Frame Placeholder Wireframe */}
          <rect x="134" y="128" width="134" height="86" fill={SURFACE_ALT} stroke={WIRE_BRIGHT} strokeWidth="1.2" />
          <circle cx="158" cy="148" r="8" fill="none" stroke={WIRE} strokeWidth="1.2" />
          <path d="M 142 204 L 182 162 L 210 188 L 232 170 L 260 204 Z" fill="none" stroke={WIRE_BRIGHT} strokeWidth="1.2" />

          {/* Overlapping Right Component Card */}
          <rect x="230" y="168" width="128" height="72" rx="3" fill={SURFACE_ALT} stroke={WIRE} strokeWidth="1.2" />
          <line x1="244" y1="186" x2="338" y2="186" stroke={WIRE_BRIGHT} strokeWidth="1.4" />
          <line x1="244" y1="198" x2="318" y2="198" stroke={GOLD} strokeWidth="1.4" opacity="0.85" />
          <line x1="244" y1="210" x2="330" y2="210" stroke={WIRE} strokeWidth="1.4" />
        </motion.g>
      </svg>
    </div>
  );
}

export function MarketingWireframe({ reducedMotion = false }: { reducedMotion?: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[430px] select-none">
      <svg viewBox="0 0 430 330" className="w-full h-auto overflow-visible" aria-hidden="true">
        {/* Sweeping Gold Sound Halo Curve Behind Megaphone Handle */}
        <motion.path
          initial={reducedMotion ? false : { pathLength: 0.4, opacity: 0.3 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          d="M 122 54 C 76 74 68 128 118 148 C 148 160 174 148 186 130"
          fill="none"
          stroke={GOLD}
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Sculpted Matte-Black Wireframe Isometric Megaphone */}
        <motion.g
          initial={reducedMotion ? false : { scale: 0.93, opacity: 0.5 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.68, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Rear Acoustic Cap */}
          <path
            d="M 124 114 L 154 102 L 178 190 L 148 202 C 122 192 110 142 124 114 Z"
            fill={SURFACE_ALT}
            stroke={WIRE}
            strokeWidth="1.3"
          />

          {/* Handle Grip */}
          <path
            d="M 176 190 L 210 198 L 222 288 C 222 298 186 300 184 288 Z"
            fill={SURFACE}
            stroke={WIRE_BRIGHT}
            strokeWidth="1.4"
          />
          <rect x="210" y="218" width="12" height="32" rx="4" fill={SURFACE_ALT} stroke={WIRE} strokeWidth="1.2" />

          {/* Expanding Megaphone Cone */}
          <path
            d="M 152 102 L 296 34 C 334 52 368 148 340 242 L 178 190 Z"
            fill={SURFACE}
            stroke={WIRE_BRIGHT}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* Front Elliptical Bell Mouth */}
          <ellipse
            cx="318"
            cy="138"
            rx="46"
            ry="106"
            transform="rotate(-14 318 138)"
            fill="#05060A"
            stroke={WIRE_BRIGHT}
            strokeWidth="1.6"
          />
          <ellipse
            cx="318"
            cy="138"
            rx="38"
            ry="94"
            transform="rotate(-14 318 138)"
            fill="none"
            stroke={WIRE}
            strokeWidth="1.1"
          />

          {/* Gold Inner Sound Cone Nozzle & Ring */}
          <ellipse
            cx="306"
            cy="142"
            rx="12"
            ry="24"
            transform="rotate(-14 306 142)"
            fill={SURFACE_ALT}
            stroke={GOLD}
            strokeWidth="1.4"
          />
          <ellipse
            cx="309"
            cy="142"
            rx="5"
            ry="9"
            transform="rotate(-14 309 142)"
            fill="none"
            stroke={GOLD}
            strokeWidth="1.2"
          />
        </motion.g>
      </svg>
    </div>
  );
}

export function ServiceWireframeArtwork({
  artwork,
  reducedMotion = false,
}: {
  artwork: ServiceArtworkKey;
  reducedMotion?: boolean;
}) {
  switch (artwork) {
    case 'blockchain':
      return <BlockchainWireframe reducedMotion={reducedMotion} />;
    case 'mobile-app':
      return <MobileAppWireframe reducedMotion={reducedMotion} />;
    case 'web-development':
      return <WebDevWireframe reducedMotion={reducedMotion} />;
    case 'design':
      return <DesignWireframe reducedMotion={reducedMotion} />;
    case 'marketing':
      return <MarketingWireframe reducedMotion={reducedMotion} />;
  }
}
