import { useState } from 'react';
import { Bot, CheckCircle2, ExternalLink, ShieldAlert } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export function TradingBotPage() {
  const { config, navigate } = useSite();
  const b = config.tradingBot;

  const [maxDailyDrawdown, setMaxDailyDrawdown] = useState(3.0);
  const [perTradeRisk, setPerTradeRisk] = useState(1.0);
  const [maxConcurrent, setMaxConcurrent] = useState(2);

  const hasAndroid = Boolean(b.androidUrl && b.androidUrl.trim() !== '');
  const hasIos = Boolean(b.iosUrl && b.iosUrl.trim() !== '');
  const hasWeb = Boolean(b.webAppUrl && b.webAppUrl.trim() !== '');

  return (
    <div className="w-full px-3 py-12 sm:px-6 lg:px-8 sm:py-16 space-y-16">
      <div className="grid gap-10 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-widest text-cyan-300 uppercase">
            <Bot className="h-4 w-4" />
            <span>Algorithmic Execution Architecture</span>
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
            {b.title}
          </h1>
          <p className="text-lg sm:text-xl font-medium text-slate-200">{b.subtitle}</p>
          <p className="text-base sm:text-lg leading-relaxed text-slate-300">{b.description}</p>

          <div className="flex flex-wrap gap-3 pt-2">
            {hasWeb && !b.comingSoon ? (
              <a
                href={b.webAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm sm:text-base font-semibold text-white hover:bg-blue-500"
              >
                <span>Open Bot Console</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0A1328] px-5 py-3 text-sm sm:text-base font-medium text-slate-300 cursor-not-allowed"
              >
                <span>Bot Release — Coming Soon</span>
              </button>
            )}

            {hasAndroid && !b.comingSoon ? (
              <a
                href={b.androidUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0A1328] px-5 py-3 text-sm sm:text-base font-semibold text-white hover:border-cyan-400"
              >
                <span>Android Companion</span>
              </a>
            ) : (
              <span className="inline-flex items-center rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 text-sm text-slate-400">
                Android: Coming Soon
              </span>
            )}

            {hasIos && !b.comingSoon ? (
              <a
                href={b.iosUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0A1328] px-5 py-3 text-sm sm:text-base font-semibold text-white hover:border-cyan-400"
              >
                <span>iOS Companion</span>
              </a>
            ) : (
              <span className="inline-flex items-center rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 text-sm text-slate-400">
                iOS: Coming Soon
              </span>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-slate-800 bg-[#0A1328]">
          <img
            src={b.showcaseImageUrl}
            alt="Trade With Rose Trading Bot Hardware Core"
            referrerPolicy="no-referrer"
            className="h-full min-h-[320px] w-full object-cover"
          />
        </div>
      </div>

      {/* Interactive Risk Guardrail Configuration Preview */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#050B18] p-6 space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <p className="text-sm font-medium text-cyan-300">Interface Preview · Risk Parameter Model</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Execution & Drawdown Guardrail Planner
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm text-slate-300">
                <label htmlFor="bot-dd">Max Daily Drawdown Circuit Breaker</label>
                <span className="font-mono-tabular text-cyan-300">{maxDailyDrawdown.toFixed(1)}%</span>
              </div>
              <input
                id="bot-dd"
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={maxDailyDrawdown}
                onChange={(e) => setMaxDailyDrawdown(Number(e.target.value))}
                className="mt-1 w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm text-slate-300">
                <label htmlFor="bot-risk">Per-Position Risk Allocation</label>
                <span className="font-mono-tabular text-cyan-300">{perTradeRisk.toFixed(1)}%</span>
              </div>
              <input
                id="bot-risk"
                type="range"
                min={0.25}
                max={3}
                step={0.25}
                value={perTradeRisk}
                onChange={(e) => setPerTradeRisk(Number(e.target.value))}
                className="mt-1 w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm text-slate-300">
                <label htmlFor="bot-conc">Max Concurrent Open Positions</label>
                <span className="font-mono-tabular text-cyan-300">{maxConcurrent}</span>
              </div>
              <input
                id="bot-conc"
                type="range"
                min={1}
                max={5}
                step={1}
                value={maxConcurrent}
                onChange={(e) => setMaxConcurrent(Number(e.target.value))}
                className="mt-1 w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-4">
              <div className="text-sm text-slate-400">Worst-Case Simultaneous Exposure</div>
              <div className="mt-1 font-mono-tabular text-xl font-semibold text-white">
                {(perTradeRisk * maxConcurrent).toFixed(2)}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-4">
              <div className="text-sm text-slate-400">Pause Trigger Status</div>
              <div className="mt-1 font-mono-tabular text-xl font-semibold text-cyan-300">
                At -{maxDailyDrawdown.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0A1328]/80 p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Automation Principles</h2>
            <ul className="space-y-3">
              {b.capabilities.map((cap, idx) => (
                <li key={idx} className="flex items-start gap-3 text-base text-slate-300">
                  <CheckCircle2 className="h-5 w-5 text-cyan-300 mt-0.5 shrink-0" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-base font-semibold text-amber-300">
              <ShieldAlert className="h-5 w-5" />
              <span>Transparent Automation Risk Disclosure</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-300">{b.riskNotice}</p>
            <button
              type="button"
              onClick={() => navigate('/legal')}
              className="text-sm font-medium text-cyan-300 underline cursor-pointer pt-1"
            >
              Review Terms & Risk Policy
            </button>
          </div>
        </div>
      </div>

      {b.demoVideoUrl ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">Trading Bot Demonstration</h2>
          <video
            src={b.demoVideoUrl}
            controls
            playsInline
            className="w-full max-h-[480px] rounded-xl border border-slate-800 bg-black"
          />
        </div>
      ) : null}
    </div>
  );
}
