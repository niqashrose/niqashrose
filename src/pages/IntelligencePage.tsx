import { TradingStudio } from '../components/TradingStudio';
import { AIIntelligenceStudio } from '../components/AIIntelligenceStudio';
import { useSite } from '../context/SiteContext';
import { CinematicSectionBackdrop, ScrollReveal } from '../components/CinematicSectionBackdrop';

export function IntelligencePage() {
  const { config } = useSite();

  return (
    <div className="relative overflow-hidden">
      <CinematicSectionBackdrop variant="intelligence" />
      <div className="relative z-10 w-full px-3.5 py-6 sm:px-6 lg:px-8 sm:py-16 space-y-6 sm:space-y-14">
        <ScrollReveal>
          <div className="max-w-5xl space-y-2 sm:space-y-3">
            <p className="text-xs sm:text-sm font-semibold tracking-widest text-violet-300 uppercase">
              Trading Intelligence & Visualization Studio
            </p>
            <h1 className="font-display text-3xl font-bold sm:text-5xl lg:text-[3.25rem]">
              <span className="twr-text-gradient-purple">
                Interactive Market Mechanics & Deep-Reasoning AI
              </span>
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-lg">
              Study how price interacts with resting liquidity, Fair Value Gaps, Order Blocks, and risk geometry through interactive simulations, paired with deep-reasoning AI concept analysis.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.06}>
          <TradingStudio />
        </ScrollReveal>

        {config.aiTech.enabled && (
          <ScrollReveal delay={0.12}>
            <AIIntelligenceStudio />
          </ScrollReveal>
        )}
      </div>
    </div>
  );
}
