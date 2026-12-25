import { ArrowRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export function CustomPage({ slug }: { slug: string }) {
  const { customPages, isAdmin, navigate } = useSite();
  const page = customPages.find((p) => p.slug === slug);

  if (!page || (!page.isPublished && !isAdmin)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold text-white">Page Not Found</h1>
        <p className="text-base text-slate-400">
          The requested page could not be located or has not been published yet.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="twr-btn-primary px-6 py-3 text-base font-semibold text-white cursor-pointer"
        >
          Return Home
        </button>
      </div>
    );
  }

  const isAnimatedPro =
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-website-theme') === 'animated-pro-view';

  return (
    <div
      style={{
        backgroundColor: page.backgroundColor || (isAnimatedPro ? 'transparent' : 'var(--twr-bg)'),
      }}
      className="min-h-screen"
    >
      {!page.isPublished && isAdmin && (
        <div className="border-b border-amber-500/40 bg-amber-950/50 px-4 py-2.5 text-center text-sm font-medium text-amber-200">
          Administrator Draft Preview — This custom page is not yet published to public visitors.
        </div>
      )}

      {page.sections.map((section) => {
        const bgStyle = section.backgroundColor ? { backgroundColor: section.backgroundColor } : undefined;
        const handleBtnClick = () => {
          if (!section.buttonUrl) return;
          if (section.buttonUrl.startsWith('/')) {
            navigate(section.buttonUrl);
          } else {
            window.location.href = section.buttonUrl;
          }
        };

        if (section.type === 'hero') {
          return (
            <section
              key={section.id}
              style={bgStyle}
              className="relative overflow-hidden border-b border-slate-800/80 py-20 sm:py-28"
            >
              {section.mediaUrl && (
                <div className="absolute inset-0">
                  <img
                    src={section.mediaUrl}
                    alt={section.heading}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover opacity-30"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#030712]/70 to-[#030712]" />
                </div>
              )}
              <div className="relative z-10 w-full px-3.5 sm:px-6 lg:px-8 space-y-5">
                {section.subheading && (
                  <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">
                    {section.subheading}
                  </p>
                )}
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight">
                  {section.heading || page.title}
                </h1>
                {section.body && (
                  <p className="max-w-3xl text-base sm:text-lg leading-relaxed text-slate-300 whitespace-pre-line">
                    {section.body}
                  </p>
                )}
                {section.buttonLabel && section.buttonUrl && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleBtnClick}
                      className="twr-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-white cursor-pointer"
                    >
                      <span>{section.buttonLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </section>
          );
        }

        if (section.type === 'video') {
          return (
            <section key={section.id} style={bgStyle} className="twr-section-spacing border-b border-slate-800/80">
              <div className="w-full px-3.5 sm:px-6 lg:px-8 space-y-6">
                <div>
                  {section.subheading && (
                    <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">
                      {section.subheading}
                    </p>
                  )}
                  <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">{section.heading}</h2>
                  {section.body && <p className="mt-3 text-base sm:text-lg text-slate-300 leading-relaxed">{section.body}</p>}
                </div>
                {section.mediaUrl && (
                  <div className="twr-card overflow-hidden">
                    <video src={section.mediaUrl} controls playsInline className="w-full aspect-video bg-black" />
                  </div>
                )}
              </div>
            </section>
          );
        }

        if (section.type === 'cta') {
          return (
            <section key={section.id} style={bgStyle} className="twr-section-spacing border-b border-slate-800/80">
              <div className="w-full px-3.5 sm:px-6 lg:px-8">
                <div className="twr-card p-8 sm:p-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                    {section.subheading && (
                      <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">
                        {section.subheading}
                      </p>
                    )}
                    <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">{section.heading}</h2>
                    {section.body && <p className="text-base sm:text-lg text-slate-300 leading-relaxed">{section.body}</p>}
                  </div>
                  {section.buttonLabel && section.buttonUrl && (
                    <button
                      type="button"
                      onClick={handleBtnClick}
                      className="twr-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-white shrink-0 cursor-pointer"
                    >
                      <span>{section.buttonLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </section>
          );
        }

        // 'content', 'media', or 'features'
        return (
          <section key={section.id} style={bgStyle} className="twr-section-spacing border-b border-slate-800/80">
            <div className="w-full px-3.5 sm:px-6 lg:px-8 grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className={section.mediaUrl ? 'lg:col-span-6 space-y-4' : 'lg:col-span-12 space-y-4'}>
                {section.subheading && (
                  <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">
                    {section.subheading}
                  </p>
                )}
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">{section.heading}</h2>
                {section.body && (
                  <p className="text-base sm:text-lg leading-relaxed text-slate-300 whitespace-pre-line">
                    {section.body}
                  </p>
                )}
                {section.buttonLabel && section.buttonUrl && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleBtnClick}
                      className="twr-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-white cursor-pointer"
                    >
                      <span>{section.buttonLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
              {section.mediaUrl && (
                <div className="lg:col-span-6 twr-card overflow-hidden">
                  <img
                    src={section.mediaUrl}
                    alt={section.heading}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-[420px] object-cover"
                  />
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
