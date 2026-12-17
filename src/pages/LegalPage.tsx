import { useSite } from '../context/SiteContext';

export function LegalPage() {
  const { config } = useSite();

  return (
    <div className="w-full px-3 py-12 sm:px-6 lg:px-8 sm:py-16 space-y-10">
      <div>
        <p className="text-sm font-semibold tracking-widest text-cyan-300 uppercase">
          Legal & Compliance
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-5xl">
          Privacy Policy, Terms & Risk Disclaimer
        </h1>
      </div>

      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-800 bg-[#0A1328]/85 p-6 sm:p-7 space-y-2.5">
          <h2 className="font-display text-2xl font-semibold text-white">Risk Disclaimer</h2>
          <p className="text-base leading-relaxed text-slate-300 whitespace-pre-wrap">
            {config.legal.riskDisclaimer}
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#0A1328]/85 p-6 sm:p-7 space-y-2.5">
          <h2 className="font-display text-2xl font-semibold text-white">Privacy Policy</h2>
          <p className="text-base leading-relaxed text-slate-300 whitespace-pre-wrap">
            {config.legal.privacyPolicy}
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#0A1328]/85 p-6 sm:p-7 space-y-2.5">
          <h2 className="font-display text-2xl font-semibold text-white">Terms and Conditions</h2>
          <p className="text-base leading-relaxed text-slate-300 whitespace-pre-wrap">
            {config.legal.termsAndConditions}
          </p>
        </section>
      </div>
    </div>
  );
}
