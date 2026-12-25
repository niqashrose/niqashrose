import { motion } from 'motion/react';
import {
  DIGITAL_FINE_TUNED_HEADER,
  FINE_TUNED_LETS_TALK,
  FINE_TUNED_SERVICES,
} from './servicesShowcaseData';
import { ServiceWireframeArtwork } from './ServiceWireframeArtworks';

interface DigitalFineTunedServicesSectionProps {
  reducedMotion?: boolean;
  standalone?: boolean;
  onOpenEnquiry: (topic?: string) => void;
}

export function DigitalFineTunedServicesSection({
  reducedMotion = false,
  standalone = false,
  onOpenEnquiry,
}: DigitalFineTunedServicesSectionProps) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  return (
    <section
      aria-label="Our Services — Digital Fine Tuned"
      data-testid="digital-fine-tuned-services"
      className={`relative w-full overflow-hidden text-white ${
        standalone
          ? 'bg-transparent py-8 sm:py-20'
          : 'border-t border-white/10 bg-transparent py-10 sm:py-24'
      }`}
    >
      <div className="relative z-10 mx-auto w-full max-w-6xl px-3.5 sm:px-8 lg:px-12">
        {/* Centered Header */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-3xl text-center space-y-3 sm:space-y-4 pb-8 sm:pb-16 rounded-2xl bg-[#05050A]/70 px-3 py-4 backdrop-blur-sm sm:rounded-none sm:bg-transparent sm:px-0 sm:pt-0 sm:backdrop-blur-none"
        >
          <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.22em] sm:tracking-[0.26em] text-[#FFDE1A]">
            Our Services
          </p>
          <HeadingTag
            style={{ textWrap: 'balance' }}
            className="font-display text-3xl sm:text-5xl lg:text-[62px] font-extrabold tracking-tight text-white leading-[1.08]"
          >
            {DIGITAL_FINE_TUNED_HEADER.titleWords.map((word, idx) => (
              <span key={word} className={idx > 0 ? 'ml-2 sm:ml-3 inline-block' : 'inline-block'}>
                {word}
              </span>
            ))}
          </HeadingTag>
          <p className="mx-auto max-w-2xl text-[13px] sm:text-base leading-relaxed text-slate-200 sm:text-slate-300">
            {DIGITAL_FINE_TUNED_HEADER.subtitle}
          </p>
        </motion.div>

        {/* Alternating Black & Gold Exploded Wireframe Service Rows */}
        <div className="space-y-10 sm:space-y-24">
          {FINE_TUNED_SERVICES.map((service) => {
            const isArtRight = service.artworkSide === 'right';
            return (
              <div
                key={service.id}
                className="grid items-center gap-6 sm:gap-10 lg:grid-cols-12 lg:gap-14"
              >
                {/* Wireframe Illustration Column */}
                <div
                  className={`lg:col-span-6 ${isArtRight ? 'lg:order-2' : 'lg:order-1'}`}
                >
                  <ServiceWireframeArtwork
                    artwork={service.id}
                    reducedMotion={reducedMotion}
                  />
                </div>

                {/* Editorial Copy Column */}
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.25 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className={`lg:col-span-6 space-y-3.5 sm:space-y-5 rounded-2xl bg-[#05050A]/75 p-4 backdrop-blur-sm sm:rounded-none sm:bg-transparent sm:p-0 sm:backdrop-blur-none ${isArtRight ? 'lg:order-1' : 'lg:order-2'}`}
                >
                  <h3 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-white leading-[1.15]">
                    {service.title}
                  </h3>

                  <div className="space-y-3 sm:space-y-4 text-[13.5px] sm:text-[15px] leading-[1.72] sm:leading-[1.78] text-slate-200 sm:text-slate-300">
                    {service.paragraphs.map((text, pIdx) => {
                      const hasInlineLink = pIdx === 0 && service.inlineHighlightText;
                      return (
                        <p key={pIdx}>
                          {text}
                          {hasInlineLink && (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenEnquiry(service.enquiryTopic)}
                                className="inline font-semibold text-[#FFDE1A] underline underline-offset-4 decoration-[#FFDE1A]/75 hover:text-white transition cursor-pointer"
                              >
                                {service.inlineHighlightText}
                              </button>
                              {service.inlineHighlightSuffix}
                            </>
                          )}
                        </p>
                      );
                    })}
                  </div>

                  {service.ctaLabel && (
                    <div className="pt-1 sm:pt-2">
                      <button
                        type="button"
                        onClick={() => onOpenEnquiry(service.enquiryTopic)}
                        className="dr-outline-pill inline-flex min-h-[44px] sm:min-h-[46px] items-center justify-center rounded-full border border-[#FFDE1A]/70 bg-black/65 px-6 sm:px-7 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-white backdrop-blur-sm transition hover:border-[#FFDE1A] hover:text-[#FFDE1A] cursor-pointer whitespace-nowrap"
                      >
                        {service.ctaLabel}
                      </button>
                    </div>
                  )}
                </motion.div>
              </div>
            );
          })}
        </div>

        {/* Centered Bottom Let's Talk Conversion Band */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl pt-12 sm:pt-32 pb-4 sm:pb-6 text-center space-y-4 sm:space-y-5 rounded-2xl bg-[#05050A]/70 px-4 py-6 mt-6 sm:mt-0 sm:rounded-none sm:bg-transparent sm:px-0 sm:pb-6"
        >
          <h3 className="font-display text-2xl sm:text-5xl font-extrabold tracking-tight text-white">
            {FINE_TUNED_LETS_TALK.heading}
          </h3>
          <p className="text-[13.5px] sm:text-base leading-relaxed text-slate-200 sm:text-slate-300">
            {FINE_TUNED_LETS_TALK.subtitle}
          </p>
          <div className="pt-1 sm:pt-2">
            <button
              type="button"
              onClick={() => onOpenEnquiry(FINE_TUNED_LETS_TALK.enquiryTopic)}
              className="inline-flex min-h-[46px] sm:min-h-[50px] min-w-[190px] sm:min-w-[210px] items-center justify-center rounded-full bg-[#FFDE1A] px-8 sm:px-10 py-3 sm:py-3.5 text-sm sm:text-base font-bold text-black shadow-[0_0_28px_rgba(255,222,26,0.28)] transition hover:brightness-105 cursor-pointer whitespace-nowrap"
            >
              {FINE_TUNED_LETS_TALK.ctaLabel}
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
