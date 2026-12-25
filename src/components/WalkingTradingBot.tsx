import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

type BotPhase =
  | 'idle-home'
  | 'walk-left-1'
  | 'stop-wave'
  | 'walk-left-2'
  | 'trade-pause'
  | 'walk-right-home'
  | 'home-wave';

interface PhaseStep {
  phase: BotPhase;
  durationMs: number;
}

const CHOREOGRAPHY: PhaseStep[] = [
  { phase: 'idle-home', durationMs: 2200 },
  { phase: 'walk-left-1', durationMs: 2400 },
  { phase: 'stop-wave', durationMs: 2700 },
  { phase: 'walk-left-2', durationMs: 1900 },
  { phase: 'trade-pause', durationMs: 2400 },
  { phase: 'walk-right-home', durationMs: 3600 },
  { phase: 'home-wave', durationMs: 1700 },
];

export function WalkingTradingBot({
  assistantName,
  animOn,
  onOpen,
}: {
  assistantName: string;
  animOn: boolean;
  onOpen: () => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [walkScale, setWalkScale] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 0.56 : 1,
  );

  // Keep patrol distance proportional to screen width so the bot always stays comfortably visible
  useEffect(() => {
    const updateScale = () => {
      if (window.innerWidth < 480) {
        setWalkScale(0.48);
      } else if (window.innerWidth < 768) {
        setWalkScale(0.65);
      } else {
        setWalkScale(1);
      }
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Choreography state machine (pauses smoothly while user hovers so clicking is effortless)
  useEffect(() => {
    if (!animOn || isHovered) return;
    const current = CHOREOGRAPHY[stepIdx];
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => (prev + 1) % CHOREOGRAPHY.length);
    }, current.durationMs);
    return () => window.clearTimeout(timer);
  }, [animOn, isHovered, stepIdx]);

  // Natural eye-blinking loop (active both while walking and while stopped)
  useEffect(() => {
    if (!animOn) {
      setIsBlinking(false);
      return;
    }
    let outerTimer = 0;
    let closeTimer = 0;
    let doubleOpenTimer = 0;
    let doubleCloseTimer = 0;
    let blinkCount = 0;

    const scheduleNextBlink = () => {
      const delay = 2000 + ((blinkCount * 537) % 1300);
      outerTimer = window.setTimeout(() => {
        blinkCount += 1;
        setIsBlinking(true);
        closeTimer = window.setTimeout(() => {
          setIsBlinking(false);
          // Occasional cute double-blink every 3rd cycle
          if (blinkCount % 3 === 0) {
            doubleOpenTimer = window.setTimeout(() => {
              setIsBlinking(true);
              doubleCloseTimer = window.setTimeout(() => {
                setIsBlinking(false);
                scheduleNextBlink();
              }, 135);
            }, 145);
          } else {
            scheduleNextBlink();
          }
        }, 150);
      }, delay);
    };

    scheduleNextBlink();
    return () => {
      window.clearTimeout(outerTimer);
      window.clearTimeout(closeTimer);
      window.clearTimeout(doubleOpenTimer);
      window.clearTimeout(doubleCloseTimer);
    };
  }, [animOn]);

  const isWalkingLeft = false;
  const isWalkingRight = false;
  const isWalking = false;
  const isWaving = isHovered;
  const isTradingFocus = true;

  const targetX = 0;

  const moveDuration = 0.45;

  const bodyTilt = isWaving ? -2 : 0;
  const headTilt = isWaving ? 5 : 4;

  return (
    <motion.div
      animate={animOn && !isHovered ? { x: targetX } : undefined}
      transition={{ duration: moveDuration, ease: 'easeInOut' }}
      className="pointer-events-none relative"
    >
      <motion.button
        type="button"
        onClick={onOpen}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-label={`Open ${assistantName}`}
        title={assistantName}
        whileHover={animOn ? { scale: 1.07, y: -2 } : undefined}
        whileTap={animOn ? { scale: 0.95 } : undefined}
        className="pointer-events-auto group relative flex h-[56px] w-[60px] sm:h-[126px] sm:w-[136px] items-center justify-center bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-2xl"
      >
        {/* Subtle cyan ground aura */}
        <motion.span
          aria-hidden="true"
          animate={
            animOn
              ? {
                  scaleX: isWalking ? [0.82, 1.06, 0.82] : [0.92, 1.04, 0.92],
                  opacity: [0.35, 0.65, 0.35],
                }
              : undefined
          }
          transition={{ duration: isWalking ? 0.55 : 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 h-2 w-12 sm:h-3 sm:w-20 rounded-full bg-cyan-400/45 blur-[5px]"
        />

        {/* Animated 3D-Shaded Articulated Trading Robot SVG */}
        <motion.svg
          viewBox="0 0 164 162"
          className="relative z-10 h-full w-full overflow-visible drop-shadow-[0_10px_18px_rgba(6,182,212,0.45)]"
          animate={
            animOn
              ? {
                  y: isWalking ? [0, -4.5, 0, -4.5, 0] : [0, -2.5, 0],
                  rotate: bodyTilt,
                }
              : undefined
          }
          transition={
            isWalking
              ? {
                  y: { duration: 0.64, repeat: Infinity, ease: 'easeInOut' },
                  rotate: { duration: 0.35, ease: 'easeOut' },
                }
              : {
                  y: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
                  rotate: { duration: 0.35, ease: 'easeOut' },
                }
          }
        >
          <defs>
            {/* 3D glossy blue-silver robot shell matching rose-bot-mascot */}
            <radialGradient id="twrBotHeadGrad" cx="38%" cy="26%" r="72%">
              <stop offset="0%" stopColor="#EEF6FF" />
              <stop offset="35%" stopColor="#B8D0EE" />
              <stop offset="72%" stopColor="#7796C1" />
              <stop offset="100%" stopColor="#4A658E" />
            </radialGradient>

            <radialGradient id="twrBotBodyGrad" cx="35%" cy="28%" r="75%">
              <stop offset="0%" stopColor="#E4F0FF" />
              <stop offset="42%" stopColor="#A9C5E7" />
              <stop offset="78%" stopColor="#6E8CB7" />
              <stop offset="100%" stopColor="#445E86" />
            </radialGradient>

            <linearGradient id="twrBotVisorGrad" x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#1D2E49" />
              <stop offset="42%" stopColor="#0A1324" />
              <stop offset="100%" stopColor="#040812" />
            </linearGradient>

            <linearGradient id="twrBotVisorSheen" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.34" />
              <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="twrBotJointGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#334866" />
              <stop offset="100%" stopColor="#0E1729" />
            </linearGradient>

            <linearGradient id="twrBotEarGold" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>

            <linearGradient id="twrLaptopBody" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="50%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>

            <linearGradient id="twrLaptopScreen" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#071529" />
              <stop offset="100%" stopColor="#020812" />
            </linearGradient>

            <radialGradient id="twrScreenAura" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#10B981" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
            </radialGradient>

            <filter id="twrWarmGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="1.9" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Ground Shadow */}
          <ellipse cx="72" cy="153" rx="34" ry="5.5" fill="#020617" opacity="0.55" />

          {/* LEFT LEG (viewer's left) */}
          <motion.g
            style={{ transformOrigin: '58px 113px', transformBox: 'view-box' }}
            animate={
              animOn && isWalking
                ? {
                    rotate: [-18, 18, -18],
                    y: [0, -3.5, 0],
                  }
                : { rotate: 0, y: 0 }
            }
            transition={
              isWalking
                ? { duration: 0.64, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.25 }
            }
          >
            {/* Hip Joint */}
            <circle cx="58" cy="113" r="6.5" fill="url(#twrBotJointGrad)" />
            {/* Thigh */}
            <rect x="48" y="114" width="18" height="20" rx="8.5" fill="url(#twrBotBodyGrad)" />
            {/* Knee crease */}
            <rect x="52" y="128" width="9" height="2.4" rx="1.2" fill="#476188" opacity="0.7" />
            {/* Ankle joint */}
            <rect x="51" y="132" width="12" height="5" rx="2" fill="url(#twrBotJointGrad)" />
            {/* Chunky Boot */}
            <path
              d="M44 146 C44 138 50 135 58 135 C65 135 69 139 69 146 C69 149 66 150 56 150 C47 150 44 149 44 146 Z"
              fill="url(#twrBotBodyGrad)"
            />
            <path
              d="M45 147.5 Q56 150.5 68 147.5"
              stroke="#1E293B"
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
            />
          </motion.g>

          {/* RIGHT LEG (viewer's right) */}
          <motion.g
            style={{ transformOrigin: '84px 113px', transformBox: 'view-box' }}
            animate={
              animOn && isWalking
                ? {
                    rotate: [18, -18, 18],
                    y: [-3.5, 0, -3.5],
                  }
                : { rotate: 0, y: 0 }
            }
            transition={
              isWalking
                ? { duration: 0.64, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.25 }
            }
          >
            {/* Hip Joint */}
            <circle cx="84" cy="113" r="6.5" fill="url(#twrBotJointGrad)" />
            {/* Thigh */}
            <rect x="75" y="114" width="18" height="20" rx="8.5" fill="url(#twrBotBodyGrad)" />
            {/* Knee crease */}
            <rect x="80" y="128" width="9" height="2.4" rx="1.2" fill="#476188" opacity="0.7" />
            {/* Ankle joint */}
            <rect x="78" y="132" width="12" height="5" rx="2" fill="url(#twrBotJointGrad)" />
            {/* Chunky Boot */}
            <path
              d="M72 146 C72 139 76 135 84 135 C92 135 97 138 97 146 C97 149 94 150 85 150 C75 150 72 149 72 146 Z"
              fill="url(#twrBotBodyGrad)"
            />
            <path
              d="M73 147.5 Q85 150.5 96 147.5"
              stroke="#1E293B"
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
            />
          </motion.g>

          {/* FREE WAVING ARM (viewer's left) */}
          <motion.g
            style={{ transformOrigin: '46px 83px', transformBox: 'view-box' }}
            animate={
              !animOn
                ? { rotate: 0 }
                : isWaving
                  ? { rotate: [84, 116, 80, 114, 84] }
                  : isWalking
                    ? { rotate: [-15, 17, -15] }
                    : { rotate: [-18, -10, -18] }
            }
            transition={
              isWaving
                ? { duration: 0.95, repeat: Infinity, ease: 'easeInOut' }
                : isWalking
                  ? { duration: 0.64, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
            }
          >
            {/* Shoulder socket */}
            <circle cx="46" cy="83" r="6" fill="url(#twrBotJointGrad)" />
            {/* Upper Arm */}
            <rect
              x="33"
              y="81"
              width="12"
              height="18"
              rx="6"
              transform="rotate(20 39 90)"
              fill="url(#twrBotBodyGrad)"
            />
            {/* Elbow Joint */}
            <circle cx="34" cy="98" r="4.5" fill="url(#twrBotJointGrad)" />
            {/* Forearm */}
            <rect
              x="24"
              y="97"
              width="13"
              height="15"
              rx="6.5"
              transform="rotate(24 30 104)"
              fill="url(#twrBotBodyGrad)"
            />
            {/* Cute Gripper Hand */}
            <path
              d="M25 109 C20 111 19 117 23 119 M29 110 C32 114 31 119 27 120"
              stroke="#334866"
              strokeWidth="3.6"
              strokeLinecap="round"
              fill="none"
            />
          </motion.g>

          {/* TORSO / BODY */}
          <g>
            {/* Neck Joint */}
            <rect x="61" y="68" width="20" height="10" rx="4" fill="url(#twrBotJointGrad)" />
            {/* Pelvis / Lower Torso */}
            <path
              d="M52 103 Q71 122 90 103 L87 96 L55 96 Z"
              fill="url(#twrBotBodyGrad)"
            />
            {/* Chest Armor */}
            <path
              d="M47 82 C47 73 56 71 71 71 C86 71 95 73 95 82 C95 97 86 108 71 108 C56 108 47 97 47 82 Z"
              fill="url(#twrBotBodyGrad)"
            />
            {/* Glossy chest highlight */}
            <ellipse
              cx="62"
              cy="82"
              rx="8"
              ry="11"
              transform="rotate(-14 62 82)"
              fill="#FFFFFF"
              opacity="0.34"
            />
            {/* Subtle waist seam */}
            <path
              d="M53 102 Q71 109 89 102"
              stroke="#3B5378"
              strokeWidth="1.5"
              fill="none"
              opacity="0.6"
            />
          </g>

          {/* HEAD (with blinking glowing eyes + smile + gold ear pods) */}
          <motion.g
            style={{ transformOrigin: '71px 68px', transformBox: 'view-box' }}
            animate={
              animOn
                ? {
                    rotate: headTilt,
                    y: isTradingFocus ? [0, 1.2, 0] : [0, -1, 0],
                  }
                : undefined
            }
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Left Ear Pod */}
            <ellipse cx="32" cy="43" rx="6" ry="12" fill="url(#twrBotBodyGrad)" />
            <ellipse cx="31" cy="43" rx="3.2" ry="7.8" fill="url(#twrBotEarGold)" />

            {/* Right Ear Pod */}
            <ellipse cx="110" cy="43" rx="6" ry="12" fill="url(#twrBotBodyGrad)" />
            <ellipse cx="111" cy="43" rx="3.2" ry="7.8" fill="url(#twrBotEarGold)" />

            {/* Main Glossy Rounded Head */}
            <path
              d="M32 42 C32 17 50 7 71 7 C92 7 110 17 110 42 C110 62 94 71 71 71 C48 71 32 62 32 42 Z"
              fill="url(#twrBotHeadGrad)"
            />
            {/* Top-left glossy specular highlight */}
            <ellipse
              cx="56"
              cy="18"
              rx="18"
              ry="6"
              transform="rotate(-12 56 18)"
              fill="#FFFFFF"
              opacity="0.46"
            />

            {/* Dark Curved Face Visor */}
            <rect
              x="40"
              y="22"
              width="62"
              height="41"
              rx="16"
              fill="url(#twrBotVisorGrad)"
              stroke="#3B5378"
              strokeWidth="1.2"
            />
            {/* Curved Visor Glass Sheen */}
            <path
              d="M44 35 C44 25 51 24 71 24 C91 24 98 25 98 35 C86 41 56 41 44 35 Z"
              fill="url(#twrBotVisorSheen)"
            />

            {/* BLINKING GLOWING EYES */}
            <motion.g
              filter="url(#twrWarmGlow)"
              style={{ transformOrigin: '71px 42px', transformBox: 'view-box' }}
              animate={{
                scaleY: isBlinking ? 0.07 : 1,
              }}
              transition={{ duration: 0.09, ease: 'easeInOut' }}
            >
              <ellipse cx="57" cy="42" rx="5.8" ry="6.2" fill="#FFF4E6" />
              <ellipse cx="85" cy="42" rx="5.8" ry="6.2" fill="#FFF4E6" />
              {/* Tiny bright eye catchlights */}
              <circle cx="55.3" cy="39.8" r="1.4" fill="#FFFFFF" />
              <circle cx="83.3" cy="39.8" r="1.4" fill="#FFFFFF" />
            </motion.g>

            {/* CUTE GLOWING SMILE */}
            <path
              d={isWaving ? 'M62 52 Q71 60 80 52' : 'M64 52.5 Q71 58.2 78 52.5'}
              stroke="#FFEAD5"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
              filter="url(#twrWarmGlow)"
            />
          </motion.g>

          {/* LAPTOP-HOLDING ARM + MINI LIVE TRADING LAPTOP (viewer's right, clearly visible in front) */}
          <motion.g
            style={{ transformOrigin: '94px 83px', transformBox: 'view-box' }}
            animate={
              animOn
                ? {
                    y: isWalking ? [0, -1.8, 0] : [0, -1, 0],
                    rotate: isTradingFocus ? [0, -2.5, 0] : [0, 1.5, 0],
                  }
                : undefined
            }
            transition={{ duration: isWalking ? 0.64 : 2.1, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Right Shoulder Joint */}
            <circle cx="94" cy="83" r="5.8" fill="url(#twrBotJointGrad)" />
            {/* Upper Arm extending forward to support laptop */}
            <rect
              x="93"
              y="81"
              width="12"
              height="16"
              rx="6"
              transform="rotate(-24 99 89)"
              fill="url(#twrBotBodyGrad)"
            />
            {/* Forearm cradling the laptop */}
            <rect
              x="98"
              y="92"
              width="18"
              height="10.5"
              rx="5.2"
              transform="rotate(-12 107 97)"
              fill="url(#twrBotBodyGrad)"
            />

            {/* MINI CRYPTO TRADING LAPTOP */}
            <g transform="translate(96, 62)">
              {/* Glowing trading aura from laptop screen */}
              <circle cx="28" cy="18" r="24" fill="url(#twrScreenAura)" />

              {/* Laptop Display Lid / Bezel */}
              <rect
                x="6"
                y="0"
                width="44"
                height="30"
                rx="4.2"
                fill="url(#twrLaptopBody)"
                stroke="#38BDF8"
                strokeOpacity="0.65"
                strokeWidth="1.2"
              />
              {/* Inner Live Trading Terminal Screen */}
              <rect x="9" y="3" width="38" height="24" rx="2.2" fill="url(#twrLaptopScreen)" />

              {/* Subtle chart grid lines */}
              <line x1="9" y1="10" x2="47" y2="10" stroke="#1E3A5F" strokeWidth="0.6" opacity="0.6" />
              <line x1="9" y1="17" x2="47" y2="17" stroke="#1E3A5F" strokeWidth="0.6" opacity="0.6" />
              <line x1="9" y1="23" x2="47" y2="23" stroke="#1E3A5F" strokeWidth="0.6" opacity="0.6" />

              {/* Animated Trading Candlesticks (Bullish Green + Bearish Red) */}
              {/* Candle 1 (Green) */}
              <line x1="14" y1="16" x2="14" y2="25" stroke="#10B981" strokeWidth="1" />
              <motion.rect
                x="12.2"
                y="18"
                width="3.6"
                height="5.5"
                rx="0.6"
                fill="#10B981"
                initial={{ height: 5.5, y: 18 }}
                animate={animOn ? { height: [5.5, 7, 5.5], y: [18, 16.5, 18] } : undefined}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              />

              {/* Candle 2 (Red) */}
              <line x1="20.5" y1="14" x2="20.5" y2="23" stroke="#F43F5E" strokeWidth="1" />
              <motion.rect
                x="18.7"
                y="16"
                width="3.6"
                height="5"
                rx="0.6"
                fill="#F43F5E"
                initial={{ height: 5, y: 16 }}
                animate={animOn ? { height: [5, 3.8, 5], y: [16, 17.2, 16] } : undefined}
                transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
              />

              {/* Candle 3 (Green breakout) */}
              <line x1="27" y1="10" x2="27" y2="21" stroke="#34D399" strokeWidth="1" />
              <motion.rect
                x="25.2"
                y="12"
                width="3.6"
                height="7.5"
                rx="0.6"
                fill="#34D399"
                initial={{ height: 7.5, y: 12 }}
                animate={animOn ? { height: [7.5, 9.5, 7.5], y: [12, 10, 12] } : undefined}
                transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
              />

              {/* Candle 4 (Red pullback) */}
              <line x1="33.5" y1="11" x2="33.5" y2="19" stroke="#FB7185" strokeWidth="1" />
              <rect x="31.7" y="13" width="3.6" height="4.2" rx="0.6" fill="#FB7185" />

              {/* Candle 5 (Strong Live Bullish Candle) */}
              <line x1="40" y1="5.5" x2="40" y2="17" stroke="#22D3EE" strokeWidth="1" />
              <motion.rect
                x="38.2"
                y="7.5"
                width="3.6"
                height="7.5"
                rx="0.6"
                fill="#10B981"
                initial={{ height: 7.5, y: 7.5 }}
                animate={animOn ? { height: [7.5, 10.2, 6.5, 7.5], y: [7.5, 5.2, 8.5, 7.5] } : undefined}
                transition={{ duration: 1.15, repeat: Infinity, ease: 'easeInOut' }}
              />

              {/* Glowing Uptrend Signal Line */}
              <motion.path
                d="M12 22 L19 19 L27 14.5 L34 15.5 L42 7.5"
                stroke="#38BDF8"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                animate={animOn ? { opacity: [0.65, 1, 0.65] } : undefined}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              />

              {/* Blinking Live Trade Signal Dot on Top-Left of Laptop Screen */}
              <motion.circle
                cx="12.5"
                cy="6.5"
                r="1.6"
                fill="#34D399"
                animate={animOn ? { opacity: [1, 0.25, 1] } : undefined}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
              />
              {/* Tiny BTC ticker bar */}
              <rect x="16" y="5.5" width="11" height="2" rx="1" fill="#FACC15" opacity="0.85" />

              {/* Laptop Keyboard Base Deck */}
              <path
                d="M2 30.5 L53 30.5 L58 37.5 C58.6 38.4 58 39.5 56.8 39.5 L1.5 39.5 C0.3 39.5 -0.2 38.4 0.3 37.5 Z"
                fill="url(#twrLaptopBody)"
                stroke="#64748B"
                strokeWidth="0.9"
              />
              {/* Mini backlit keyboard strip */}
              <rect x="9" y="32.5" width="38" height="2.4" rx="1" fill="#38BDF8" opacity="0.45" />
              <rect x="23" y="36" width="11" height="1.8" rx="0.9" fill="#94A3B8" opacity="0.6" />
            </g>

            {/* Robot hand gripping front edge of laptop */}
            <circle cx="110" cy="100" r="4.2" fill="url(#twrBotBodyGrad)" stroke="#334866" strokeWidth="1.2" />
          </motion.g>
        </motion.svg>

        {/* Online Green Indicator Dot */}
        <span
          className="absolute top-1 right-1.5 sm:top-2.5 sm:right-3 z-20 flex h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 items-center justify-center rounded-full border-2 border-[#030712] bg-emerald-400 shadow-[0_0_8px_#34d399]"
          aria-hidden="true"
        />
      </motion.button>
    </motion.div>
  );
}
