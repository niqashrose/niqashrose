import { useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Play, Search, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { VIDEO_CATEGORIES, type VideoCategory, type VideoItem } from '../types/cms';

export function VideoGalleryShowcase({
  isHomepage = false,
  maxItems,
}: {
  isHomepage?: boolean;
  maxItems?: number;
}) {
  const { videos, config, navigate, reducedMotion } = useSite();
  const [selectedCategory, setSelectedCategory] = useState<'All' | VideoCategory>('All');
  const [search, setSearch] = useState('');
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [showSimultaneousGrid, setShowSimultaneousGrid] = useState(false);

  const animOn = config.designTheme.animations.enabled && !reducedMotion;

  const visibleVideos = useMemo(() => {
    const filtered = videos.filter((v) => {
      if (!v.isPublished) return false;
      if (selectedCategory !== 'All' && v.category !== selectedCategory) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return v.title.toLowerCase().includes(q) || v.description.toLowerCase().includes(q);
      }
      return true;
    });
    return maxItems ? filtered.slice(0, maxItems) : filtered;
  }, [videos, selectedCategory, search, maxItems]);

  return (
    <div data-testid="video-gallery-showcase" className="space-y-3.5 sm:space-y-8">
      <div className="flex flex-col gap-2.5 sm:gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs sm:text-sm font-semibold tracking-widest text-sky-300 uppercase">
            Cinematic Video Library
          </p>
          {isHomepage ? (
            <h2 className="mt-1 sm:mt-2 font-display text-2xl font-bold tracking-tight sm:text-4xl lg:text-[2.65rem] leading-tight">
              <span className="twr-text-gradient">
                Trading Analysis, Education & AI Briefings
              </span>
            </h2>
          ) : (
            <h1 className="mt-1 sm:mt-2 font-display text-2xl font-bold sm:text-5xl leading-tight">
              <span className="twr-text-gradient">
                Trading Analysis, Education & Technology Briefings
              </span>
            </h1>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {!isHomepage && (
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-2.5 sm:top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search videos..."
                className="w-full rounded-lg border border-sky-500/30 bg-[#08122B] pl-9 pr-3 py-2 sm:py-2.5 text-sm sm:text-base text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          )}
          {isHomepage && (
            <button
              type="button"
              onClick={() => navigate('/videos')}
              className="twr-radius inline-flex items-center gap-1.5 sm:gap-2 border border-sky-500/35 bg-[#081533]/80 px-3 py-1.5 sm:px-4.5 sm:py-2.5 text-xs sm:text-base font-medium text-white hover:border-cyan-400 cursor-pointer"
            >
              <span>Open Full Video Gallery</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-sky-300" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 rounded-xl border border-cyan-500/35 bg-[#07132B]/90 p-2.5 sm:p-4 shadow-lg shadow-cyan-950/40">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
            <Play className="h-4 w-4 sm:h-5 sm:w-5 fill-current" />
          </div>
          <div className="min-w-0">
            <h4 className="font-display text-sm sm:text-base font-semibold text-white truncate">
              Simultaneous Video Theme Command Grid
            </h4>
            <p className="text-[11px] sm:text-xs text-slate-300 line-clamp-1 sm:line-clamp-none">
              Play all 6 HD hero trading bot and cyberpunk vault videos simultaneously together in real-time.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowSimultaneousGrid(!showSimultaneousGrid)}
          className="w-full sm:w-auto shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-white shadow hover:brightness-110 cursor-pointer transition-all"
        >
          {showSimultaneousGrid ? 'Hide Simultaneous Grid' : '▶ Play All Videos Together'}
        </button>
      </div>

      {showSimultaneousGrid && (
        <div className="rounded-xl sm:rounded-2xl border border-cyan-500/40 bg-[#040919] p-3 sm:p-6 space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm sm:text-lg font-bold text-white flex items-center gap-2">
              <span className="inline-block h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-emerald-400 animate-ping" />
              Live Simultaneous Multi-Video Feed (All Feeds Active)
            </h3>
            <span className="text-[11px] sm:text-xs font-mono text-cyan-300 bg-cyan-950/80 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded border border-cyan-500/30">
              {config.heroVideos.filter(v => v.enabled).length} Active Streams
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {config.heroVideos.filter(v => v.enabled).map((hero) => (
              <div key={hero.id} className="relative overflow-hidden rounded-lg sm:rounded-xl border border-sky-500/30 bg-black aspect-video group">
                <video
                  src={hero.videoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full object-cover contrast-[1.05] saturate-[1.08]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-1.5 sm:p-3 pointer-events-none">
                  <div className="min-w-0">
                    <div className="text-[9px] sm:text-[11px] font-semibold text-cyan-300 uppercase truncate">{hero.category}</div>
                    <div className="text-[11px] sm:text-xs font-bold text-white line-clamp-1">{hero.title}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Filter Bar — horizontal single-row scroll on mobile, wrapped on sm+ */}
      <div className="flex flex-nowrap overflow-x-auto twr-tabs-scroll gap-1.5 pb-1 sm:flex-wrap sm:overflow-visible sm:gap-2 sm:pb-0">
        {(['All', ...VIDEO_CATEGORIES] as const).map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white shadow-lg shadow-blue-950/60'
                  : 'border border-slate-800 bg-[#071128]/80 text-slate-300 hover:border-sky-400/50 hover:text-white'
              }`}
            >
              {cat === 'All' ? 'All Categories' : cat}
            </button>
          );
        })}
      </div>

      {/* Video Grid with Smooth Category Transitions */}
      {visibleVideos.length === 0 ? (
        <div className="rounded-xl sm:rounded-2xl border border-slate-800 bg-[#071128]/75 p-6 sm:p-12 text-center text-sm sm:text-base text-slate-400">
          No published videos match your filter. Administrators can add and publish YouTube or uploaded MP4 briefings in the Admin Panel.
        </div>
      ) : (
        <motion.div
          layout={animOn}
          data-testid="video-cards-grid"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {visibleVideos.map((video, idx) => {
              const thumb = video.thumbnailUrl || config.heroBannerUrl;
              const playable = Boolean(video.youtubeId || video.videoUrl);
              return (
                <motion.button
                  key={video.id}
                  layout={animOn}
                  initial={animOn ? { opacity: 0, scale: 0.96, y: 12 } : false}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={animOn ? { opacity: 0, scale: 0.94 } : undefined}
                  transition={{ duration: 0.3, delay: idx * 0.03 }}
                  whileHover={animOn ? { y: -4 } : undefined}
                  type="button"
                  onClick={() => setActiveVideo(video)}
                  className="group relative overflow-hidden rounded-xl sm:rounded-2xl border border-sky-500/20 bg-[#07112A]/85 text-left transition-colors duration-300 hover:border-cyan-400/60 hover:shadow-[0_18px_42px_-16px_rgba(56,189,248,0.35)] cursor-pointer flex flex-col"
                >
                  {/* Animated Top Accent Line */}
                  <div className="h-[2px] w-full bg-gradient-to-r from-[#2563EB] via-[#38BDF8] to-[#7C3AED] opacity-60 transition-opacity duration-300 group-hover:opacity-100" />

                  <div className="relative h-24 sm:h-48 w-full overflow-hidden bg-[#040919]">
                    <img
                      src={thumb}
                      alt={video.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050B1C] via-[#050B1C]/25 to-transparent flex items-center justify-center">
                      <motion.span
                        whileHover={animOn ? { scale: 1.15 } : undefined}
                        className="relative flex h-8 w-8 sm:h-13 sm:w-13 items-center justify-center rounded-full border border-sky-300/50 bg-[#030712]/80 text-sky-300 shadow-[0_0_24px_rgba(56,189,248,0.4)] transition-colors group-hover:border-cyan-300 group-hover:bg-blue-600/85 group-hover:text-white"
                      >
                        <Play className="h-3.5 w-3.5 sm:h-5 sm:w-5 ml-0.5 fill-current" />
                      </motion.span>
                    </div>
                    <span className="absolute bottom-1.5 right-1.5 sm:bottom-2.5 sm:right-3 font-mono-tabular text-[10px] sm:text-xs font-semibold text-sky-200 bg-[#02050E]/85 border border-sky-500/25 px-1.5 py-0.5 sm:px-2 rounded">
                      {video.duration || 'Briefing'}
                    </span>
                  </div>

                  <div className="p-2.5 sm:p-5 space-y-1 sm:space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-[10px] sm:text-sm text-sky-300 font-medium truncate">
                        {video.category}
                        <span className="hidden sm:inline">
                          {' '}· {playable ? 'Stream Ready' : 'Briefing Summary'}
                        </span>
                      </div>
                      <h3 className="mt-0.5 sm:mt-1.5 font-display text-xs sm:text-xl font-semibold text-white transition-colors group-hover:text-cyan-200 line-clamp-2 leading-snug">
                        {video.title}
                      </h3>
                      <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-sm leading-snug sm:leading-relaxed text-slate-300/90 line-clamp-2 sm:line-clamp-3">
                        {video.description}
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Fullscreen Video Playback Modal */}
      <AnimatePresence>
        {activeVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={animOn ? { scale: 0.94, opacity: 0 } : false}
              animate={{ scale: 1, opacity: 1 }}
              exit={animOn ? { scale: 0.95, opacity: 0 } : undefined}
              className="w-full max-w-4xl overflow-hidden rounded-2xl border border-cyan-500/35 bg-[#040919] shadow-2xl shadow-blue-950/80"
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
                <div>
                  <div className="text-sm font-medium text-sky-300">{activeVideo.category}</div>
                  <h3 className="font-display text-xl font-semibold text-white">{activeVideo.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  aria-label="Close video player"
                  className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="aspect-video w-full bg-black">
                {activeVideo.youtubeId ? (
                  <iframe
                    title={activeVideo.title}
                    src={`https://www.youtube.com/embed/${encodeURIComponent(activeVideo.youtubeId)}?autoplay=1`}
                    className="h-full w-full"
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                ) : activeVideo.videoUrl ? (
                  <video
                    src={activeVideo.videoUrl}
                    controls
                    autoPlay
                    playsInline
                    className="h-full w-full"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
                    <img
                      src={activeVideo.thumbnailUrl || config.heroBannerUrl}
                      alt={activeVideo.title}
                      referrerPolicy="no-referrer"
                      className="max-h-56 rounded-xl object-cover opacity-85"
                    />
                    <p className="max-w-lg text-sm text-slate-300">
                      {activeVideo.description}
                    </p>
                    <p className="text-xs text-slate-400">
                      Upload an MP4/WebM file or attach a YouTube video ID in the Admin Panel to stream this lesson.
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
