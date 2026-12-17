import { useMemo } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Phone,
  RotateCcw,
  Save,
} from 'lucide-react';
import {
  DEFAULT_WHATSAPP_SUPPORT,
  type SiteConfig,
  type WhatsAppSupportConfig,
} from '../../types/cms';
import { mergeSiteConfig } from '../../context/SiteContext';
import {
  DEFAULT_WHATSAPP_WELCOME_MESSAGE,
  normalizeCountryCodeInput,
  validateAndBuildWhatsApp,
} from '../../lib/whatsapp';

const COUNTRY_CODE_PRESETS = [
  { code: '+92', label: 'Pakistan (+92)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+1', label: 'US / Canada (+1)' },
  { code: '+966', label: 'Saudi Arabia (+966)' },
];

export function WhatsAppSupportModule({
  draft,
  setDraft,
  onSaveDraft,
  onPublishDirect,
  onNotify,
  onError,
  saving,
}: {
  draft: SiteConfig;
  setDraft: (next: SiteConfig) => void;
  onSaveDraft: () => Promise<void>;
  onPublishDirect: (nextConfig: SiteConfig, label: string) => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  saving: boolean;
}) {
  const merged = mergeSiteConfig(draft);
  const wa: WhatsAppSupportConfig = {
    ...DEFAULT_WHATSAPP_SUPPORT,
    ...(merged.whatsappSupport || {}),
  };

  const validation = useMemo(() => validateAndBuildWhatsApp(wa), [wa]);

  const updateWhatsApp = (patch: Partial<WhatsAppSupportConfig>) => {
    setDraft({
      ...merged,
      whatsappSupport: {
        ...wa,
        ...patch,
      },
    });
  };

  const validateBeforePersist = (): boolean => {
    const trimmedPhone = wa.phoneNumber.trim();
    if (!wa.enabled && !trimmedPhone) {
      return true;
    }
    if (!validation.valid) {
      onError(validation.error || 'Please enter a valid WhatsApp business phone number.');
      return false;
    }
    return true;
  };

  const handleSaveDraftClick = async () => {
    if (!validateBeforePersist()) return;
    await onSaveDraft();
  };

  const handlePublishClick = async () => {
    if (!validateBeforePersist()) return;
    await onPublishDirect(merged, 'WhatsApp Support Settings Update');
  };

  const resetWelcomeMessage = () => {
    updateWhatsApp({ welcomeMessage: DEFAULT_WHATSAPP_WELCOME_MESSAGE });
    onNotify('Restored default WhatsApp welcome message in draft.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#4ADE80]">
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Official Click-to-Chat Integration</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white uppercase tracking-wide">
            WHATSAPP SUPPORT SETTINGS
          </h2>
          <p className="text-sm text-slate-400">
            Configure your official business WhatsApp number, country code, and pre-filled support message for the floating WhatsApp Support button alongside Rose AI Assistant.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveDraftClick}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1328] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#4ADE80] cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5 text-[#4ADE80]" />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handlePublishClick}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50 shadow-lg shadow-emerald-950/50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save & Publish Live'}</span>
          </button>
        </div>
      </div>

      {/* Main Settings Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-5">
          {/* Enable / Disable Toggle */}
          <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3.5 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">Enable WhatsApp Support Button</div>
              <div className="text-xs text-slate-400">
                Displays the green WhatsApp Support floating button above Rose AI across all public website pages once a valid phone number is saved.
              </div>
            </div>
            <input
              type="checkbox"
              checked={wa.enabled}
              onChange={(e) => updateWhatsApp({ enabled: e.target.checked })}
              className="h-4 w-4 accent-[#25D366] shrink-0"
            />
          </label>

          {/* Country Code + Quick Presets */}
          <div className="space-y-2.5">
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">Country Code</span>
                <input
                  type="text"
                  value={wa.countryCode}
                  onChange={(e) =>
                    updateWhatsApp({ countryCode: e.target.value.replace(/[^\d+]/g, '').slice(0, 6) })
                  }
                  onBlur={() => updateWhatsApp({ countryCode: normalizeCountryCodeInput(wa.countryCode) })}
                  placeholder="+92"
                  maxLength={6}
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2.5 font-mono-tabular text-sm text-white focus:border-[#25D366] focus:outline-none"
                />
              </label>

              <label className="sm:col-span-2 block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">WhatsApp Business Phone Number</span>
                <div className="relative">
                  <Phone className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={wa.phoneNumber}
                    onChange={(e) =>
                      updateWhatsApp({
                        phoneNumber: e.target.value.replace(/[^\d\s()-]/g, '').slice(0, 24),
                      })
                    }
                    placeholder="Enter business number (e.g. 300 1234567)"
                    maxLength={24}
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] pl-9 pr-3 py-2.5 font-mono-tabular text-sm text-white placeholder:text-slate-500 focus:border-[#25D366] focus:outline-none"
                  />
                </div>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-slate-400 mr-1">Quick Codes:</span>
              {COUNTRY_CODE_PRESETS.map((preset) => (
                <button
                  key={preset.code}
                  type="button"
                  onClick={() => updateWhatsApp({ countryCode: preset.code })}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                    normalizeCountryCodeInput(wa.countryCode) === preset.code
                      ? 'border-[#25D366]/70 bg-emerald-950/60 text-[#86EFAC]'
                      : 'border-slate-800 bg-[#050B18] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Welcome Message */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="wa-welcome-msg" className="text-xs font-medium text-slate-300">
                Pre-filled Welcome Message
              </label>
              <button
                type="button"
                onClick={resetWelcomeMessage}
                className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Default</span>
              </button>
            </div>
            <textarea
              id="wa-welcome-msg"
              rows={3}
              maxLength={500}
              value={wa.welcomeMessage}
              onChange={(e) => updateWhatsApp({ welcomeMessage: e.target.value })}
              placeholder={DEFAULT_WHATSAPP_WELCOME_MESSAGE}
              className="w-full rounded-xl border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#25D366] focus:outline-none"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Pre-populated automatically when a visitor clicks WhatsApp Support.</span>
              <span className="font-mono-tabular">{wa.welcomeMessage.length}/500</span>
            </div>
          </div>
        </div>

        {/* Live Validation & Click-to-Chat URL Preview */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-display text-base font-bold text-white">
              Live Click-to-Chat Verification
            </h3>

            {!wa.phoneNumber.trim() ? (
              <div className="rounded-xl border border-amber-500/35 bg-amber-950/30 p-4 text-xs text-amber-200 flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold">Business Number Required</div>
                  <p className="text-amber-200/85 leading-relaxed">
                    No WhatsApp phone number is configured yet. Enter your official WhatsApp Business number on the left; until saved, the public floating button remains hidden.
                  </p>
                </div>
              </div>
            ) : !validation.valid ? (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/35 p-4 text-xs text-rose-200 flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold">Invalid Number Format</div>
                  <p>{validation.error}</p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#25D366]/40 bg-emerald-950/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#86EFAC]">
                    <CheckCircle2 className="h-4 w-4 text-[#25D366]" />
                    <span>Valid International Number</span>
                  </span>
                  <span className="font-mono-tabular text-xs font-bold text-white">
                    {validation.displayInternational}
                  </span>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#040916] p-3 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Official Click-to-Chat URL
                  </div>
                  <div className="font-mono-tabular text-[11px] text-cyan-200 break-all">
                    {validation.clickToChatUrl}
                  </div>
                </div>

                <a
                  href={validation.clickToChatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-bold text-[#03210F] hover:brightness-105 transition-all"
                >
                  <span>Test Official WhatsApp Link</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#050B18] p-4 text-xs text-slate-400 space-y-1.5">
            <div className="font-semibold text-slate-200">Desktop &amp; Mobile Behavior</div>
            <p className="leading-relaxed">
              Uses the official <span className="font-mono-tabular text-slate-200">wa.me</span> universal link—automatically opening the native WhatsApp app on Android/iOS and WhatsApp Web on desktop, positioned cleanly above the Rose AI Assistant button.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
