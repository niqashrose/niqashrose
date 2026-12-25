import { useSite } from '../context/SiteContext';

export function AboutPage() {
  const { config, navigate } = useSite();
  const a = config.about;

  return (
    <div className="w-full px-3.5 py-6 sm:px-6 lg:px-8 sm:py-16 space-y-6 sm:space-y-14">
      <div className="space-y-2.5 sm:space-y-4">
        <p className="text-xs sm:text-sm font-semibold tracking-widest text-cyan-300 uppercase">
          About {config.brandName}
        </p>
        <h1 className="font-display text-3xl font-bold text-white sm:text-5xl lg:text-[3.25rem]">
          {a.headline}
        </h1>
        <p className="text-base leading-relaxed text-slate-300 sm:text-xl">
          {config.heroSubtitle}
        </p>
      </div>

      <div className="grid gap-3.5 sm:gap-6 md:grid-cols-2">
        <div className="rounded-xl sm:rounded-2xl border border-slate-800 bg-[#0A1328]/85 p-3.5 sm:p-7 space-y-2 sm:space-y-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">01. Our Vision</h2>
          <p className="text-sm sm:text-base leading-relaxed text-slate-300">{a.vision}</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-800 bg-[#0A1328]/85 p-3.5 sm:p-7 space-y-2 sm:space-y-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">02. Our Mission</h2>
          <p className="text-sm sm:text-base leading-relaxed text-slate-300">{a.mission}</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-800 bg-[#0A1328]/85 p-3.5 sm:p-7 space-y-2 sm:space-y-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">03. Trading Philosophy</h2>
          <p className="text-sm sm:text-base leading-relaxed text-slate-300">{a.philosophy}</p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-slate-800 bg-[#0A1328]/85 p-3.5 sm:p-7 space-y-2 sm:space-y-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">04. Technology & Education</h2>
          <p className="text-sm sm:text-base leading-relaxed text-slate-300">{a.technologySummary}</p>
        </div>
      </div>

      <div className="rounded-xl sm:rounded-2xl border border-slate-800 bg-[#050B18] p-4 sm:p-8 flex flex-col gap-4 sm:gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Understand the Market. Embrace the Future.
          </h3>
          <p className="mt-2 text-base text-slate-400">{a.communitySummary}</p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/academy')}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm sm:text-base font-semibold text-white hover:bg-blue-500 cursor-pointer"
          >
            Explore Academy
          </button>
          <button
            type="button"
            onClick={() => navigate('/community')}
            className="rounded-xl border border-slate-700 px-5 py-3 text-sm sm:text-base font-semibold text-slate-200 hover:border-cyan-400 cursor-pointer"
          >
            Community
          </button>
        </div>
      </div>
    </div>
  );
}
