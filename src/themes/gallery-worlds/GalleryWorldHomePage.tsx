import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Eye,
  EyeOff,
  Mail,
  MessageCircle,
  Minus,
  Plus,
  Send,
} from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { getAllCatalogApps } from '../../utils/appCatalog';
import { useAndroidApkStatus } from '../../components/AndroidAppDownloadButton';
import { SOCIAL_PLATFORMS, SocialBrandSvg } from '../../components/SocialBrandIcons';
import { ANIMATED_PRO_FAQS, ANIMATED_PRO_WHY_ITEMS } from '../animated-pro-view/themeConfig';
import { useLiveUniverseMarket } from '../intelligence-universe/useLiveUniverseMarket';
import {
  GALLERY_WORLD_SPECS,
  getActiveChapter,
  type GalleryWorldDesignId,
} from './worldCatalog';
import { GalleryWorldEngine3D } from './GalleryWorldEngine3D';

interface GalleryWorldHomePageProps {
  designId: GalleryWorldDesignId;
  onOpenEnquiry: (topic?: string) => void;
  external3DStageActive?: boolean;
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return `$${p.toLocaleString(undefined, { maximumFractionDigits: 1 })}`;
  if (p >= 1) return `$${p.toFixed(2)}`;
  return `$${p.toFixed(4)}`;
}

export function GalleryWorldHomePage({
  designId,
  onOpenEnquiry,
  external3DStageActive = false,
}: GalleryWorldHomePageProps) {
  const spec = GALLERY_WORLD_SPECS[designId];
  const { config, navigate, reducedMotion } = useSite();
  const market = useLiveUniverseMarket();
  const apk = useAndroidApkStatus();

  const scrollProgressRef = useRef(0);
  const marketRef = useRef(market);
  marketRef.current = market;

  const [activeChapterId, setActiveChapterId] = useState(spec.chapters[0].id);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);

  // Contact form state (real POST /api/contact)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const catalogApps = useMemo(() => getAllCatalogApps(config), [config]);

  // Reset active chapter & webgl flag when design changes
  useEffect(() => {
    setActiveChapterId(spec.chapters[0].id);
    setWebglLost(false);
  }, [designId, spec]);

  // Scroll tracking driving 3D camera trajectory
  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrollProgressRef.current = p;
      const ch = getActiveChapter(spec.chapters, p);
      setActiveChapterId((prev) => (prev === ch.id ? prev : ch.id));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [spec]);

  // Keyboard shortcut H to toggle bottom dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'h') {
        setHudCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const flyToChapter = useCallback(
    (index: number) => {
      const ch = spec.chapters[index];
      if (!ch) return;
      const el = document.getElementById(`gw-${designId}-${ch.id}`);
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        return;
      }
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      window.scrollTo({
        top: maxScroll * ((ch.start + ch.end) * 0.5),
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [designId, reducedMotion, spec],
  );

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    if (!name.trim() || !email.trim() || !message.trim()) {
      setFormErr('Please complete your name, email, and message.');
      return;
    }
    setSending(true);
    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim().slice(0, 100),
          email: email.trim().slice(0, 160),
          subject: `${spec.name} Inquiry`,
          message: message.trim().slice(0, 2500),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setFormErr(data.error || 'Unable to send message right now.');
        return;
      }
      setSentOk(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setFormErr('Network error while sending request. Please try again.');
    } finally {
      setSending(false);
    }
  };

  // Distinct surface radius/frame character per design layoutStyle
  const panelShape =
    spec.layoutStyle === 'foundry-blueprint'
      ? 'rounded-lg border-2'
      : spec.layoutStyle === 'cyber-grid'
        ? 'rounded-xl border'
        : spec.layoutStyle === 'command-ops'
          ? 'rounded-xl border'
          : 'rounded-2xl border';

  const activeChapter =
    spec.chapters.find((c) => c.id === activeChapterId) || spec.chapters[0];

  const socialEntries = useMemo(() => {
    const map = config.socialLinks || ({} as Record<string, string>);
    return SOCIAL_PLATFORMS.filter((p) => Boolean(map[p.key]?.trim())).map((p) => ({
      ...p,
      url: map[p.key],
    }));
  }, [config.socialLinks]);

  return (
    <div
      data-testid={`gallery-world-home-${designId}`}
      className="relative w-full text-white"
      style={{ backgroundColor: external3DStageActive ? 'transparent' : spec.bgHex }}
    >
      {/* Full-Viewport Sticky 3D WebGL Canvas (suppressed when persistent website-wide stage is active) */}
      {!external3DStageActive && (
        <div className="fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden">
          {webglLost ? (
            <div
              className="flex h-full w-full items-center justify-center p-6 text-center"
              style={{
                background: `radial-gradient(circle at 50% 35%, ${spec.accentHex}24, ${spec.bgHex} 72%)`,
              }}
            >
              <div className="max-w-md space-y-2 rounded-xl border border-white/15 bg-black/80 p-5">
                <p className="text-sm font-bold text-white">{spec.name}</p>
                <p className="text-xs text-slate-300">
                  Interactive 3D rendering paused on this device; all live content and controls remain
                  fully accessible below.
                </p>
              </div>
            </div>
          ) : (
            <GalleryWorldEngine3D
              designId={designId}
              scrollProgressRef={scrollProgressRef}
              marketRef={marketRef}
              reducedMotion={reducedMotion}
              onContextLost={() => setWebglLost(true)}
            />
          )}
        </div>
      )}

      {/* Scroll-Driven Cinematic Content Layer (keeps center viewport airy so 3D world shines) */}
      <div
        className={`relative z-10 transition-opacity duration-300 ${
          zenMode ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        {/* CHAPTER 1: OPENING HERO & WORLD ARRIVAL */}
        <section
          id={`gw-${designId}-${spec.chapters[0].id}`}
          className="min-h-[96vh] flex items-end lg:items-center py-12 sm:py-20 px-4 sm:px-8 lg:px-12"
        >
          <div className="mx-auto w-full max-w-7xl grid lg:grid-cols-12 gap-8 items-end">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className={`lg:col-span-6 p-6 sm:p-8 space-y-5 ${panelShape}`}
              style={{
                backgroundColor: `${spec.surfaceHex}E6`,
                borderColor: spec.borderTint,
              }}
            >
              <p
                className="text-xs font-bold tracking-[0.2em] uppercase"
                style={{ color: spec.accentHex }}
              >
                {spec.heroEyebrow}
              </p>

              <h1
                style={{ textWrap: 'balance' }}
                className="font-display text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight leading-[1.08] text-white"
              >
                {config.brandName}{' '}
                <span style={{ color: spec.accentHex }}>{spec.heroAccentWord}</span>
              </h1>

              <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                {config.heroSubtitle || config.tagline}
              </p>

              {spec.visualRepresentationNote && (
                <p className="text-xs leading-relaxed text-slate-400 border-t border-white/10 pt-3">
                  {spec.visualRepresentationNote}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenEnquiry(`${spec.name} Consultation`)}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg px-6 py-2.5 text-xs sm:text-sm font-extrabold text-black transition hover:brightness-110 cursor-pointer whitespace-nowrap shrink-0"
                  style={{ backgroundColor: spec.accentHex }}
                >
                  <span>Talk to Expert</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/market')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-white/25 bg-black/70 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Activity className="h-4 w-4" />
                  <span>Live Market</span>
                </button>
                {apk.ready && (
                  <a
                    href={apk.endpoint}
                    download={apk.filename}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#FFDE1A]/50 bg-[#1B1707] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#FFDE1A] hover:bg-[#FFDE1A] hover:text-black transition whitespace-nowrap shrink-0"
                  >
                    <Download className="h-4 w-4" />
                    <span>Android App</span>
                  </a>
                )}
              </div>
            </motion.div>

            {/* Right open viewport breathing room so 3D architecture takes center stage */}
            <div className="hidden lg:block lg:col-span-6" />
          </div>
        </section>

        {/* CHAPTER 2: LIVE MARKET PULSE & TELEMETRY */}
        <section
          id={`gw-${designId}-${spec.chapters[1].id}`}
          className="min-h-[85vh] flex items-center py-16 px-4 sm:px-8 lg:px-12"
        >
          <div className="mx-auto w-full max-w-7xl grid lg:grid-cols-12 gap-8 items-center">
            <div className="hidden lg:block lg:col-span-6" />
            <div
              className={`lg:col-span-6 p-6 sm:p-8 space-y-5 ${panelShape}`}
              style={{
                backgroundColor: `${spec.surfaceHex}EB`,
                borderColor: spec.borderTint,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p
                    className="text-xs font-bold uppercase tracking-[0.18em]"
                    style={{ color: spec.chapters[1].accentHex }}
                  >
                    {spec.chapters[1].eyebrow}
                  </p>
                  <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-white">
                    {spec.chapters[1].title}
                  </h2>
                </div>
                <span className="text-xs font-mono font-semibold text-slate-300">
                  {market.status === 'live'
                    ? 'Live Exchange Feed'
                    : market.status === 'cached'
                      ? 'Cached Snapshot'
                      : 'Syncing Feed'}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-slate-300">
                Real-time prices and orderbook telemetry sourced directly from Trade With Rose
                market endpoints — mirrored directly onto the 3D displays around you.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(market.coins.length > 0 ? market.coins.slice(0, 6) : []).map((coin) => {
                  const up = coin.change24h >= 0;
                  return (
                    <button
                      key={coin.symbol}
                      type="button"
                      onClick={() => navigate(`/market/${coin.symbol}`)}
                      className="rounded-lg border border-white/12 bg-black/75 p-3 text-left hover:border-[#FFDE1A]/60 transition cursor-pointer"
                    >
                      <div className="text-xs font-bold text-slate-300">{coin.symbol}/USDT</div>
                      <div className="mt-1 font-mono text-sm sm:text-base font-extrabold text-white tabular-nums">
                        {fmtPrice(coin.price)}
                      </div>
                      <div
                        className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                          up ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {up ? '+' : ''}
                        {coin.change24h.toFixed(2)}%
                      </div>
                    </button>
                  );
                })}
                {market.coins.length === 0 && (
                  <div className="col-span-full rounded-lg border border-white/10 bg-black/60 p-4 text-xs text-slate-400">
                    Connecting to authorized live market feed…
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/market')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-extrabold text-black cursor-pointer"
                  style={{ backgroundColor: spec.secondaryHex }}
                >
                  <span>Open Full Market Terminal</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/intelligence')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/20 bg-black/60 px-4 py-2 text-xs font-bold text-white hover:border-white/50 cursor-pointer"
                >
                  <span>AI Intelligence Studio</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 3: OFFICIAL ECOSYSTEM APPS & TECHNOLOGY SUITE */}
        <section
          id={`gw-${designId}-${spec.chapters[2].id}`}
          className="min-h-[85vh] flex items-center py-16 px-4 sm:px-8 lg:px-12"
        >
          <div className="mx-auto w-full max-w-7xl grid lg:grid-cols-12 gap-8 items-center">
            <div
              className={`lg:col-span-7 p-6 sm:p-8 space-y-5 ${panelShape}`}
              style={{
                backgroundColor: `${spec.surfaceHex}EB`,
                borderColor: spec.borderTint,
              }}
            >
              <div>
                <p
                  className="text-xs font-bold uppercase tracking-[0.18em]"
                  style={{ color: spec.chapters[2].accentHex }}
                >
                  {spec.chapters[2].eyebrow}
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-white">
                  {spec.chapters[2].title}
                </h2>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                {catalogApps.slice(0, 4).map((app) => (
                  <button
                    key={app.slug}
                    type="button"
                    onClick={() => navigate(`/app/${app.slug}`)}
                    className="group rounded-xl border border-white/12 bg-black/75 p-4 text-left hover:border-[#FFDE1A]/55 transition cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-white group-hover:text-[#FFDE1A] transition-colors">
                        {app.title}
                      </h3>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#FFDE1A]" />
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300 line-clamp-2">
                      {app.subtitle || app.shortDescription || app.description}
                    </p>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/services')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-4 py-2 text-xs font-bold text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] cursor-pointer"
                >
                  <span>Explore Services</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/web3')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-4 py-2 text-xs font-bold text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] cursor-pointer"
                >
                  <span>Web 3.0 Architecture</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/videos')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-4 py-2 text-xs font-bold text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] cursor-pointer"
                >
                  <span>Video Briefings</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="hidden lg:block lg:col-span-5" />
          </div>
        </section>

        {/* CHAPTER 4: WHY CHOOSE US & FAQ ACCORDION */}
        <section
          id={`gw-${designId}-${spec.chapters[3].id}`}
          className="min-h-[85vh] flex items-center py-16 px-4 sm:px-8 lg:px-12"
        >
          <div className="mx-auto w-full max-w-7xl grid lg:grid-cols-12 gap-6 items-start">
            <div
              className={`lg:col-span-5 p-6 sm:p-7 space-y-4 ${panelShape}`}
              style={{
                backgroundColor: `${spec.surfaceHex}EC`,
                borderColor: spec.borderTint,
              }}
            >
              <p
                className="text-xs font-bold uppercase tracking-[0.18em]"
                style={{ color: spec.chapters[3].accentHex }}
              >
                {spec.chapters[3].eyebrow}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                {spec.chapters[3].title}
              </h2>
              <div className="space-y-3">
                {ANIMATED_PRO_WHY_ITEMS.slice(0, 4).map((item, idx) => (
                  <div key={item.title} className="border-t border-white/10 pt-3">
                    <h3 className="text-sm font-bold text-white">
                      0{idx + 1}. {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div
              className={`lg:col-span-7 p-6 sm:p-7 space-y-3 ${panelShape}`}
              style={{
                backgroundColor: `${spec.surfaceHex}EC`,
                borderColor: 'rgba(255,255,255,0.14)',
              }}
            >
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                Frequently Asked Questions
              </h3>
              <div className="divide-y divide-white/10">
                {ANIMATED_PRO_FAQS.slice(0, 5).map((faq, idx) => {
                  const open = openFaqIdx === idx;
                  return (
                    <div key={faq.id} className="py-3">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(open ? -1 : idx)}
                        className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <span className="text-sm font-semibold text-white">{faq.question}</span>
                        {open ? (
                          <Minus className="h-4 w-4 shrink-0 text-[#FFDE1A]" />
                        ) : (
                          <Plus className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.p
                            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
                            className="overflow-hidden pt-2 text-xs sm:text-sm leading-relaxed text-slate-300"
                          >
                            {faq.answer}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 5: PANORAMA & DIRECT CONTACT + SOCIAL CHANNELS */}
        <section
          id={`gw-${designId}-${spec.chapters[4].id}`}
          className="min-h-[90vh] flex items-center py-16 pb-28 px-4 sm:px-8 lg:px-12"
        >
          <div className="mx-auto w-full max-w-7xl grid lg:grid-cols-12 gap-6 items-start">
            <div
              className={`lg:col-span-7 p-6 sm:p-8 space-y-5 ${panelShape}`}
              style={{
                backgroundColor: `${spec.surfaceHex}F0`,
                borderColor: spec.borderTint,
              }}
            >
              <div>
                <p
                  className="text-xs font-bold uppercase tracking-[0.18em]"
                  style={{ color: spec.chapters[4].accentHex }}
                >
                  {spec.chapters[4].eyebrow}
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-4xl font-extrabold text-white">
                  Connect With {config.brandName}
                </h2>
              </div>

              {sentOk ? (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/50 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-300 font-bold">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Message Sent Successfully</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200">
                    Thank you! Our team received your inquiry and will respond shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSentOk(false)}
                    className="rounded-lg bg-[#FFDE1A] px-4 py-2 text-xs font-bold text-black cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  {formErr && (
                    <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
                      {formErr}
                    </div>
                  )}
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full rounded-lg border border-white/15 bg-black/75 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address"
                      className="w-full rounded-lg border border-white/15 bg-black/75 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                    />
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your trading, AI, or Web 3.0 goals..."
                    className="w-full rounded-lg border border-white/15 bg-black/75 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FFDE1A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-extrabold text-black transition hover:brightness-105 disabled:opacity-50 cursor-pointer"
                    style={{ backgroundColor: spec.accentHex }}
                  >
                    <Send className="h-4 w-4" />
                    <span>{sending ? 'Sending…' : 'Send Message'}</span>
                  </button>
                </form>
              )}
            </div>

            <div
              className={`lg:col-span-5 p-6 sm:p-7 space-y-4 ${panelShape}`}
              style={{
                backgroundColor: `${spec.surfaceHex}F0`,
                borderColor: 'rgba(255,255,255,0.14)',
              }}
            >
              <h3 className="font-display text-lg font-bold text-white">Direct Channels</h3>
              <div className="space-y-2.5 text-xs sm:text-sm">
                <a
                  href={`mailto:${config.contact.supportEmail || 'support@tradewithrose.com'}`}
                  className="flex items-center gap-3 rounded-lg border border-white/12 bg-black/70 p-3 text-slate-200 hover:border-[#FFDE1A]/60"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#FFDE1A]" />
                  <span className="truncate">
                    {config.contact.supportEmail || 'support@tradewithrose.com'}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => onOpenEnquiry(`${spec.name} Direct Desk`)}
                  className="flex w-full items-center gap-3 rounded-lg border border-white/12 bg-black/70 p-3 text-left text-slate-200 hover:border-[#FFDE1A]/60 cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Open Consultation Drawer</span>
                </button>
              </div>

              {socialEntries.length > 0 && (
                <div className="pt-2 border-t border-white/10">
                  <p className="text-xs font-semibold text-slate-400 mb-2.5">Official Community</p>
                  <div className="flex flex-wrap gap-2">
                    {socialEntries.map((s) => (
                      <a
                        key={s.key}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={s.name}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-black/75 text-slate-200 hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition"
                      >
                        <SocialBrandSvg platform={s.key} className="h-4 w-4" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Collapsible Bottom World Navigation Dock (Zero Viewport Occlusion, solid obsidian surface) */}
      <div className="fixed bottom-4 left-1/2 z-[180] -translate-x-1/2 max-w-[94vw] flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHudCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#050811]/95 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:border-[#FFDE1A] hover:text-white cursor-pointer whitespace-nowrap"
          >
            {hudCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>{hudCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
          </button>
          <button
            type="button"
            onClick={() => setZenMode((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#050811]/95 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:border-[#FFDE1A] hover:text-white cursor-pointer whitespace-nowrap"
          >
            {zenMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{zenMode ? 'Show Panels' : '3D View'}</span>
          </button>
        </div>

        {!hudCollapsed && (
          <div
            className="flex items-center gap-1 overflow-x-auto rounded-xl border px-2 py-1.5 shadow-2xl"
            style={{
              backgroundColor: '#050811F2',
              borderColor: spec.borderTint,
            }}
          >
            <span className="hidden sm:inline-flex items-center gap-1 px-2 text-[11px] font-bold text-slate-300 whitespace-nowrap">
              <Compass className="h-3.5 w-3.5" style={{ color: spec.accentHex }} />
              <span>{activeChapter.shortLabel}</span>
            </span>
            {spec.chapters.map((ch, idx) => {
              const active = ch.id === activeChapterId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => flyToChapter(idx)}
                  className="rounded-lg px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                  style={
                    active
                      ? { backgroundColor: spec.accentHex, color: '#000000' }
                      : { color: '#CBD5E1' }
                  }
                >
                  {ch.shortLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
