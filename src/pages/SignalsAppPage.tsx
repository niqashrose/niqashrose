import { CheckCircle2, Download, ShieldAlert, Smartphone } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export function SignalsAppPage() {
  const { config, navigate } = useSite();
  const s = config.signalsApp;

  const hasAndroid = Boolean(s.androidApkUrl && s.androidApkUrl.trim() !== '');
  const hasIos = Boolean(s.iosAppUrl && s.iosAppUrl.trim() !== '');

  return (
    <div className="w-full px-3 py-12 sm:px-6 lg:px-8 sm:py-16 space-y-16">
      {/* Hero Split */}
      <div className="grid gap-10 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-widest text-cyan-300 uppercase">
            <Smartphone className="h-4 w-4" />
            <span>Trade With Rose Mobile Product</span>
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
            {s.title}
          </h1>
          <p className="text-lg sm:text-xl font-medium text-slate-200">{s.subtitle}</p>
          <p className="text-base sm:text-lg leading-relaxed text-slate-300">{s.description}</p>

          <div className="flex flex-wrap gap-3 pt-2">
            {hasAndroid && !s.comingSoon ? (
              <a
                href={s.androidApkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm sm:text-base font-semibold text-white hover:bg-blue-500"
              >
                <Download className="h-4 w-4" />
                <span>Download Android APK</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0A1328] px-5 py-3 text-sm sm:text-base font-medium text-slate-300 cursor-not-allowed"
              >
                <Download className="h-4 w-4 text-cyan-300" />
                <span>Android APK — Coming Soon</span>
              </button>
            )}

            {hasIos && !s.comingSoon ? (
              <a
                href={s.iosAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0A1328] px-5 py-3 text-sm sm:text-base font-semibold text-white hover:border-cyan-400"
              >
                <span>iOS App Store</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#050B18] px-5 py-3 text-sm sm:text-base font-medium text-slate-400 cursor-not-allowed"
              >
                <span>iOS App — Coming Soon</span>
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-slate-800 bg-[#0A1328]">
          <img
            src={s.showcaseImageUrl}
            alt="Trade With Rose Signals App Smartphone Showcase"
            referrerPolicy="no-referrer"
            className="h-full min-h-[320px] w-full object-cover"
          />
        </div>
      </div>

      {/* Interactive Interface Preview Mockup + Features */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Smartphone Signal Card Preview */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#050B18] p-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-sm font-semibold text-cyan-300">Signals Interface Preview</span>
            <span className="text-xs sm:text-sm text-slate-400">Sample Card Layout</span>
          </div>

          <div className="mt-5 mx-auto max-w-xs rounded-[28px] border-2 border-slate-700 bg-[#030712] p-4 shadow-2xl space-y-4">
            <div className="flex items-center justify-between text-xs sm:text-sm text-slate-400">
              <span className="font-semibold text-white">TWR Signals</span>
              <span>4H Structure</span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-bold text-white">BTC / USDT</span>
                <span className="text-xs sm:text-sm font-semibold text-cyan-300">Example Long Frame</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm font-mono-tabular">
                <div className="rounded bg-[#050B18] p-2.5">
                  <div className="text-slate-400">Entry Zone</div>
                  <div className="mt-0.5 text-white">Structural OB</div>
                </div>
                <div className="rounded bg-[#050B18] p-2.5">
                  <div className="text-slate-400">Invalidation SL</div>
                  <div className="mt-0.5 text-rose-400">Swing Low</div>
                </div>
                <div className="rounded bg-[#050B18] p-2.5">
                  <div className="text-slate-400">Target 1</div>
                  <div className="mt-0.5 text-emerald-400">1 : 1.8 R</div>
                </div>
                <div className="rounded bg-[#050B18] p-2.5">
                  <div className="text-slate-400">Target 2</div>
                  <div className="mt-0.5 text-emerald-400">1 : 3.0 R</div>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Sample UI demonstration showing how setups present entry zones, invalidation levels, and risk ratios.
              </p>
            </div>
          </div>
        </div>

        {/* Features + Installation Guide */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0A1328]/80 p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Core Signal Capabilities</h2>
            <ul className="space-y-3">
              {s.features.map((feat, i) => (
                <li key={i} className="flex items-start gap-3 text-base text-slate-300">
                  <CheckCircle2 className="h-5 w-5 text-cyan-300 mt-0.5 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0A1328]/80 p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Installation Guide</h2>
            <ol className="space-y-3">
              {s.installSteps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3 text-base text-slate-300">
                  <span className="font-mono-tabular text-sm font-semibold text-cyan-300 mt-0.5">
                    0{idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Demo Video Section */}
      {s.demoVideoUrl ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">Signals App Walkthrough</h2>
          <video
            src={s.demoVideoUrl}
            controls
            playsInline
            className="w-full max-h-[480px] rounded-xl border border-slate-800 bg-black"
          />
        </div>
      ) : null}

      {/* Risk Disclosure */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#050B18] p-5 text-sm leading-relaxed text-slate-400">
        <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-200">Educational & Risk Notice:</strong> Signals provide structured market commentary and technical levels only. You retain full responsibility for trade execution and risk sizing.{' '}
          <button type="button" onClick={() => navigate('/legal')} className="text-cyan-300 underline cursor-pointer">
            Read full Risk Disclaimer
          </button>
          .
        </div>
      </div>
    </div>
  );
}
