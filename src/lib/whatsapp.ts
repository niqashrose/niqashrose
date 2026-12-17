import type { WhatsAppSupportConfig } from '../types/cms';

export interface WhatsAppValidationResult {
  valid: boolean;
  error?: string;
  countryDigits: string;
  normalizedCountryCode: string;
  localDigits: string;
  e164Digits: string;
  displayInternational: string;
  clickToChatUrl: string;
}

export const DEFAULT_WHATSAPP_WELCOME_MESSAGE =
  'Hello! Welcome to Trade with Rose. I need assistance. Can you help me?';

export function sanitizeDigits(value: string): string {
  return String(value || '').replace(/\D+/g, '');
}

export function normalizeCountryCodeInput(raw: string): string {
  const digits = sanitizeDigits(raw).slice(0, 4);
  return digits ? `+${digits}` : '+92';
}

export function validateAndBuildWhatsApp(
  config: Partial<WhatsAppSupportConfig> | undefined,
): WhatsAppValidationResult {
  const countryRaw = typeof config?.countryCode === 'string' ? config.countryCode.trim() : '+92';
  const countryDigits = sanitizeDigits(countryRaw);
  const normalizedCountryCode = countryDigits ? `+${countryDigits}` : '+92';

  const phoneRaw = typeof config?.phoneNumber === 'string' ? config.phoneNumber.trim() : '';
  // Allow user to type spaces/dashes/parens; strip leading national trunk '0' when combined with country code
  const rawDigits = sanitizeDigits(phoneRaw);
  const localDigits =
    rawDigits.startsWith('0') && rawDigits.length > 7 ? rawDigits.replace(/^0+/, '') : rawDigits;

  const welcomeRaw =
    typeof config?.welcomeMessage === 'string' && config.welcomeMessage.trim()
      ? config.welcomeMessage.trim().slice(0, 500)
      : DEFAULT_WHATSAPP_WELCOME_MESSAGE;

  if (!countryDigits || countryDigits.length < 1 || countryDigits.length > 4) {
    return {
      valid: false,
      error: 'Country code must contain 1 to 4 digits (e.g. +92).',
      countryDigits,
      normalizedCountryCode,
      localDigits,
      e164Digits: '',
      displayInternational: '',
      clickToChatUrl: '',
    };
  }

  if (!localDigits) {
    return {
      valid: false,
      error: 'Enter your official WhatsApp business phone number.',
      countryDigits,
      normalizedCountryCode,
      localDigits: '',
      e164Digits: '',
      displayInternational: '',
      clickToChatUrl: '',
    };
  }

  if (localDigits.length < 6 || localDigits.length > 14) {
    return {
      valid: false,
      error: 'Phone number must contain between 6 and 14 digits (excluding country code).',
      countryDigits,
      normalizedCountryCode,
      localDigits,
      e164Digits: '',
      displayInternational: '',
      clickToChatUrl: '',
    };
  }

  const e164Digits = `${countryDigits}${localDigits}`;
  if (e164Digits.length < 7 || e164Digits.length > 15 || !/^[1-9]\d{6,14}$/.test(e164Digits)) {
    return {
      valid: false,
      error: 'Combined country code and phone number must form a valid 7–15 digit international number.',
      countryDigits,
      normalizedCountryCode,
      localDigits,
      e164Digits: '',
      displayInternational: '',
      clickToChatUrl: '',
    };
  }

  const candidateUrl = `https://wa.me/${e164Digits}?text=${encodeURIComponent(welcomeRaw)}`;
  try {
    const parsed = new URL(candidateUrl);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'wa.me') {
      return {
        valid: false,
        error: 'Generated WhatsApp URL failed security validation.',
        countryDigits,
        normalizedCountryCode,
        localDigits,
        e164Digits: '',
        displayInternational: '',
        clickToChatUrl: '',
      };
    }
  } catch {
    return {
      valid: false,
      error: 'Unable to construct a valid WhatsApp Click-to-Chat URL.',
      countryDigits,
      normalizedCountryCode,
      localDigits,
      e164Digits: '',
      displayInternational: '',
      clickToChatUrl: '',
    };
  }

  return {
    valid: true,
    countryDigits,
    normalizedCountryCode,
    localDigits,
    e164Digits,
    displayInternational: `+${countryDigits} ${localDigits}`,
    clickToChatUrl: candidateUrl,
  };
}
