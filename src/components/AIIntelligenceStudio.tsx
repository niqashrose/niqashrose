import { useState } from 'react';
import { Brain, Send } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { TradeWithRoseLoader } from './TradeWithRoseLoader';

const PRESET_QUERIES = [
  'Explain how Fair Value Gaps interact with buy-side liquidity sweeps on BTC 4H charts.',
  'How should a trader size positions during elevated ETH volatility without over-leveraging?',
  'Compare Change of Character (CHoCH) versus a false liquidity sweep at range highs.',
];

export function AIIntelligenceStudio() {
  const { config } = useSite();
  const [prompt, setPrompt] = useState(PRESET_QUERIES[0]);
  const [focusAsset, setFocusAsset] = useState('BTC/USDT');
  const [timeframe, setTimeframe] = useState('4H');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    analysis: string;
    modelUsed: string;
    thinkingLevel: string;
    disclaimer: string;
  } | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, focusAsset, timeframe }),
      });
      const data = (await resp.json()) as {
        analysis?: string;
        modelUsed?: string;
        thinkingLevel?: string;
        disclaimer?: string;
        error?: string;
      };
      if (!resp.ok || !data.analysis) {
        setError(data.error || 'Unable to complete market structure analysis.');
        return;
      }
      setResult({
        analysis: data.analysis,
        modelUsed: data.modelUsed || 'gemini-4-hydrogen',
        thinkingLevel: data.thinkingLevel || 'HIGH',
        disclaimer: data.disclaimer || 'Educational market analysis only. Not financial advice.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error reaching AI intelligence service.');
    } finally {
      setLoading(false);
    }
  };

  if (!config.aiTech.aiAssistantEnabled) {
    return null;
  }

  return (
    <div className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-[#061028]/95 via-[#091230]/90 to-[#120D2D]/95 p-3 sm:p-7 shadow-[0_22px_52px_-26px_rgba(6,182,212,0.4)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#06B6D4] via-[#38BDF8] to-[#7C3AED]" />
      <div className="grid gap-3.5 sm:gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-3 sm:space-y-4">
          <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#050B18]">
            {config.aiTech.backgroundVideoUrl ? (
              <video
                src={config.aiTech.backgroundVideoUrl}
                autoPlay
                loop
                muted
                playsInline
                className="h-32 sm:h-48 w-full object-cover opacity-80"
              />
            ) : (
              <img
                src={config.aiTech.showcaseImageUrl}
                alt="Neural intelligence matrix"
                referrerPolicy="no-referrer"
                className="h-32 sm:h-48 w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#050B18] via-transparent to-transparent" />
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-cyan-300">
              <Brain className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>Deep Reasoning Market Intelligence · High Thinking Mode</span>
            </div>
            <h3 className="mt-1.5 sm:mt-2 font-display text-xl sm:text-[1.75rem] font-semibold text-white">
              {config.aiTech.title}
            </h3>
            <p className="mt-1.5 sm:mt-2.5 text-sm sm:text-base leading-relaxed text-slate-300">
              {config.aiTech.description}
            </p>
          </div>

          <div className="space-y-2 sm:space-y-2.5">
            <div className="text-xs sm:text-sm font-medium text-slate-400">Sample Research Prompts</div>
            <div className="space-y-1.5 sm:space-y-2">
              {PRESET_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setPrompt(q)}
                  className="block w-full rounded-lg border border-slate-800 bg-[#050B18] px-2.5 py-2 sm:px-3.5 sm:py-2.5 text-left text-xs sm:text-sm text-slate-300 hover:border-cyan-500/40 hover:text-white transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3 sm:space-y-4">
          <form onSubmit={handleAnalyze} className="space-y-3 sm:space-y-4 rounded-xl border border-slate-800 bg-[#050B18] p-3 sm:p-5">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="ai-asset" className="block text-sm font-medium text-slate-400">
                  Focus Pair
                </label>
                <select
                  id="ai-asset"
                  value={focusAsset}
                  onChange={(e) => setFocusAsset(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#0A1328] px-3.5 py-2.5 text-base text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="BTC/USDT">BTC/USDT</option>
                  <option value="ETH/USDT">ETH/USDT</option>
                  <option value="SOL/USDT">SOL/USDT</option>
                  <option value="BNB/USDT">BNB/USDT</option>
                  <option value="XRP/USDT">XRP/USDT</option>
                </select>
              </div>
              <div>
                <label htmlFor="ai-tf" className="block text-sm font-medium text-slate-400">
                  Timeframe Context
                </label>
                <select
                  id="ai-tf"
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#0A1328] px-3.5 py-2.5 text-base text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="15M">15M Intraday</option>
                  <option value="1H">1H Structure</option>
                  <option value="4H">4H Swing</option>
                  <option value="1D">1D Macro</option>
                  <option value="1W">1W Cycle</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="ai-prompt" className="block text-sm font-medium text-slate-400">
                Market Concept or Structure Question
              </label>
              <textarea
                id="ai-prompt"
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask about liquidity sweeps, FVG mitigation, risk sizing, or market structure..."
                className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#0A1328] px-4 py-3 text-base text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-slate-500">
                Educational analysis only · Never financial advice
              </span>
              <button
                type="submit"
                disabled={loading || prompt.trim().length < 4}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-base font-medium text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
              >
                {loading ? <TradeWithRoseLoader inline /> : <Send className="h-4 w-4" />}
                <span>{loading ? 'Reasoning...' : 'Analyze Concept'}</span>
              </button>
            </div>
          </form>

          {loading && (
            <div className="rounded-xl border border-cyan-500/25 bg-[#050B18]/90 py-4">
              <TradeWithRoseLoader size="sm" message="Synthesizing market structure context..." />
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-base text-rose-200">
              {error}
            </div>
          )}

          {result && (
            <div className="rounded-xl border border-slate-800 bg-[#050B18] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 text-sm text-slate-400">
                <span>
                  Model: <strong className="text-cyan-300">{result.modelUsed}</strong> · Thinking:{' '}
                  <strong className="text-white">{result.thinkingLevel}</strong>
                </span>
                <span>{result.disclaimer}</span>
              </div>
              <div className="whitespace-pre-wrap text-base leading-relaxed text-slate-200">
                {result.analysis}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
