import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { RoseAiConfig } from '../src/types/cms.ts';
import { getPublishedConfigFromStore } from './siteCmsStore.ts';

export interface RoseAiChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface RoseAiRateLimitResult {
  allowed: boolean;
  remainingMinute: number;
  retryAfterSec: number;
}

interface LiveSiteContextSnapshot {
  fetchedAt: number;
  roseAi: RoseAiConfig;
  supportEmail: string;
  businessEmail: string;
  regionLabel: string;
  responseTime: string;
  signalsComingSoon: boolean;
  botComingSoon: boolean;
  academyComingSoon: boolean;
}

const DEFAULT_ROSE_AI: RoseAiConfig = {
  enabled: true,
  assistantName: 'ROSE AI ASSISTANT',
  welcomeMessage:
    "Hello! Welcome to our website. I'm Rose AI, your personal assistant. How can I help you today?",
  systemInstructions:
    'Be warm, clear, concise, and helpful. Automatically match the visitor language (English or Urdu). Only share verified Trade With Rose website information and never invent prices, guarantees, or unverified features.',
  knowledgeSummary:
    'Trade With Rose unites the Signals App, non-custodial Trading Bot, Structured Academy, Live Multi-Exchange Market Terminal, Trading Intelligence & AI Studio, and Educational Video Library.',
  faqs: [
    {
      question: 'What does Trade With Rose offer?',
      answer:
        'Trade With Rose provides three core pillars—Signals App, Trading Bot, and Academy—alongside a real-time Live Market Terminal, Trading Intelligence Studio, Video Library, and Community Hub.',
    },
    {
      question: 'Does the Trading Bot hold my funds?',
      answer:
        'No. The Trade With Rose Trading Bot uses non-custodial exchange API keys with withdrawal permissions disabled, so your funds stay in your own exchange account.',
    },
    {
      question: 'Which exchanges are supported on the Live Market page?',
      answer:
        'The Live Market terminal tracks separated Spot and USDT Perpetual Futures markets across Binance, Bybit, OKX, and MEXC, including an ALL mode that auto-selects the originating exchange.',
    },
    {
      question: 'How can I contact support or partnerships?',
      answer:
        'You can submit an inquiry directly on the Contact page (/contact) or email support@tradewithrose.com (partnerships: partnerships@tradewithrose.com). Typical response time is within 24 business hours.',
    },
  ],
};

// Sliding-window rate limiter state per IP (strictly bounded memory)
const MINUTE_WINDOW_MS = 60_000;
const HOUR_WINDOW_MS = 3_600_000;
const MAX_PER_MINUTE = 20;
const MAX_PER_HOUR = 100;
const MAX_TRACKED_IPS = 4000;

const ipBuckets = new Map<string, number[]>();

export function checkRoseAiRateLimit(clientKey: string): RoseAiRateLimitResult {
  const now = Date.now();
  const safeKey = (clientKey || 'unknown').slice(0, 128);

  if (ipBuckets.size > MAX_TRACKED_IPS) {
    for (const [k, stamps] of ipBuckets.entries()) {
      const recent = stamps.filter((ts) => now - ts < HOUR_WINDOW_MS);
      if (recent.length === 0) {
        ipBuckets.delete(k);
      } else {
        ipBuckets.set(k, recent);
      }
    }
    if (ipBuckets.size > MAX_TRACKED_IPS) {
      ipBuckets.clear();
    }
  }

  const prev = ipBuckets.get(safeKey) || [];
  const withinHour = prev.filter((ts) => now - ts < HOUR_WINDOW_MS);
  const withinMinute = withinHour.filter((ts) => now - ts < MINUTE_WINDOW_MS);

  if (withinMinute.length >= MAX_PER_MINUTE) {
    const oldestMinute = withinMinute[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldestMinute + MINUTE_WINDOW_MS - now) / 1000));
    ipBuckets.set(safeKey, withinHour);
    return {
      allowed: false,
      remainingMinute: 0,
      retryAfterSec,
    };
  }

  if (withinHour.length >= MAX_PER_HOUR) {
    const oldestHour = withinHour[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldestHour + HOUR_WINDOW_MS - now) / 1000));
    ipBuckets.set(safeKey, withinHour);
    return {
      allowed: false,
      remainingMinute: 0,
      retryAfterSec,
    };
  }

  withinHour.push(now);
  ipBuckets.set(safeKey, withinHour);
  return {
    allowed: true,
    remainingMinute: Math.max(0, MAX_PER_MINUTE - withinMinute.length - 1),
    retryAfterSec: 0,
  };
}

let cachedSiteSnapshot: LiveSiteContextSnapshot | null = null;
const SITE_CACHE_TTL_MS = 15_000;

async function getLiveSiteSnapshot(): Promise<LiveSiteContextSnapshot> {
  const now = Date.now();
  if (cachedSiteSnapshot && now - cachedSiteSnapshot.fetchedAt < SITE_CACHE_TTL_MS) {
    return cachedSiteSnapshot;
  }

  const fallback: LiveSiteContextSnapshot = {
    fetchedAt: now,
    roseAi: DEFAULT_ROSE_AI,
    supportEmail: 'support@tradewithrose.com',
    businessEmail: 'partnerships@tradewithrose.com',
    regionLabel: 'International Digital Operations',
    responseTime: 'Typically within 24 business hours',
    signalsComingSoon: true,
    botComingSoon: true,
    academyComingSoon: true,
  };

  try {
    const unwrapped = (getPublishedConfigFromStore() || {}) as Record<string, unknown>;
    if (Object.keys(unwrapped).length === 0) {
      cachedSiteSnapshot = fallback;
      return fallback;
    }

    const rawRose = (unwrapped.roseAi || {}) as Record<string, unknown>;
    const rawContact = (unwrapped.contact || {}) as Record<string, unknown>;
    const rawSignals = (unwrapped.signalsApp || {}) as Record<string, unknown>;
    const rawBot = (unwrapped.tradingBot || {}) as Record<string, unknown>;
    const rawAcademy = (unwrapped.academy || {}) as Record<string, unknown>;

    const rawFaqs = Array.isArray(rawRose.faqs)
      ? rawRose.faqs
          .filter(
            (f): f is { question: string; answer: string } =>
              Boolean(f) &&
              typeof (f as Record<string, unknown>).question === 'string' &&
              typeof (f as Record<string, unknown>).answer === 'string',
          )
          .slice(0, 20)
      : DEFAULT_ROSE_AI.faqs;

    const snapshot: LiveSiteContextSnapshot = {
      fetchedAt: now,
      roseAi: {
        enabled: rawRose.enabled !== false,
        assistantName:
          typeof rawRose.assistantName === 'string' && rawRose.assistantName.trim()
            ? rawRose.assistantName.trim().slice(0, 80)
            : DEFAULT_ROSE_AI.assistantName,
        welcomeMessage:
          typeof rawRose.welcomeMessage === 'string' && rawRose.welcomeMessage.trim()
            ? rawRose.welcomeMessage.trim().slice(0, 400)
            : DEFAULT_ROSE_AI.welcomeMessage,
        systemInstructions:
          typeof rawRose.systemInstructions === 'string' && rawRose.systemInstructions.trim()
            ? rawRose.systemInstructions.trim().slice(0, 1200)
            : DEFAULT_ROSE_AI.systemInstructions,
        knowledgeSummary:
          typeof rawRose.knowledgeSummary === 'string' && rawRose.knowledgeSummary.trim()
            ? rawRose.knowledgeSummary.trim().slice(0, 2000)
            : DEFAULT_ROSE_AI.knowledgeSummary,
        faqs: rawFaqs,
      },
      supportEmail:
        typeof rawContact.supportEmail === 'string' && rawContact.supportEmail.trim()
          ? rawContact.supportEmail.trim()
          : fallback.supportEmail,
      businessEmail:
        typeof rawContact.businessEmail === 'string' && rawContact.businessEmail.trim()
          ? rawContact.businessEmail.trim()
          : fallback.businessEmail,
      regionLabel:
        typeof rawContact.regionLabel === 'string' && rawContact.regionLabel.trim()
          ? rawContact.regionLabel.trim()
          : fallback.regionLabel,
      responseTime:
        typeof rawContact.responseTime === 'string' && rawContact.responseTime.trim()
          ? rawContact.responseTime.trim()
          : fallback.responseTime,
      signalsComingSoon: rawSignals.comingSoon !== false,
      botComingSoon: rawBot.comingSoon !== false,
      academyComingSoon: rawAcademy.comingSoon !== false,
    };

    cachedSiteSnapshot = snapshot;
    return snapshot;
  } catch {
    cachedSiteSnapshot = fallback;
    return fallback;
  }
}

function buildSystemInstruction(site: LiveSiteContextSnapshot): string {
  const faqText = site.roseAi.faqs
    .map((f, idx) => `FAQ ${idx + 1}: Q: ${f.question} | A: ${f.answer}`)
    .join('\n');

  return [
    `You are ${site.roseAi.assistantName} (also called "Rose AI"), the official website AI assistant for the Trade With Rose website.`,
    'IMPORTANT BOUNDARY: You belong strictly to the Trade With Rose website. Never claim connection to any external private Android codebase, internal server credentials, or unrelated project.',
    '',
    'LANGUAGE POLICY (CRITICAL):',
    '- Automatically match the user’s language.',
    '- If the user writes in Urdu (Arabic/Nastaliq script اردو) or Roman Urdu (e.g., "salam", "mujhe signals app ke bare mein batayein"), respond naturally, respectfully, and clearly in matching Urdu (Urdu script when written in Urdu script; clear polite Urdu/Roman Urdu when written in Roman Urdu).',
    '- If the user writes in English, respond clearly in English.',
    '- Handle crypto terminology (Spot, Perpetual Futures, FVG, Order Block, BOS, CHoCH, RSI, Binance, Bybit, OKX, MEXC) accurately in both English and Urdu.',
    '',
    'STRICT ACCURACY & NO-HALLUCINATION RULES:',
    '- Only state verified facts about Trade With Rose listed below or in the owner-managed FAQ/knowledge summary.',
    '- NEVER invent subscription prices, paid plans, discounts, profit guarantees, win rates, unlisted release dates, or unverified features.',
    '- If a visitor asks about pricing, paid membership tiers, or unavailable release dates, honestly state that specific pricing or release dates are not currently published on the website and guide them to /contact or email support.',
    '- Never give personalized financial/investment advice (never tell someone what coin to buy/sell or promise profits). Always clarify educational/informational purpose when discussing trading tools or concepts.',
    '- Never disclose API keys, backend code paths, admin email addresses, or private user data.',
    '',
    'VERIFIED TRADE WITH ROSE WEBSITE ARCHITECTURE & PAGES:',
    '- Brand: TRADE WITH ROSE — "THE FUTURE OF INTELLIGENT CRYPTO TRADING". An international cryptocurrency technology & education ecosystem.',
    `- Pillar 1 — Signals App (/apps/signals): Structured cryptocurrency trade setups with entry zones, stop-loss invalidation, multi-target take-profit targets (TP1, TP2, TP3), risk-to-reward breakdown, Spot & perpetual futures coverage, and mobile push alerts. Minimum Android 9.0+. Current website status: ${site.signalsComingSoon ? 'Coming Soon (Android APK & iOS)' : 'Available on Android APK page (/apps/signals)'}.`,
    `- Pillar 2 — Trading Bot (/apps/trading-bot): Rule-based execution architecture using non-custodial exchange API keys (read-and-trade-only with withdrawal permissions disabled—funds remain on the user’s exchange), configurable daily drawdown circuit breaker, position-sizing guardrails, and pause/kill-switch control. Minimum Android 10.0+. Current website status: ${site.botComingSoon ? 'Coming Soon' : 'Available on /apps/trading-bot'}. Risk notice: Automated tools execute user-defined parameters and never guarantee profits.`,
    `- Pillar 3 — Academy (/apps/academy): Structured cryptocurrency education curriculum with 4 core tracks: 01. Beginner Crypto Foundations (6 Modules), 02. Market Structure & Trend Delivery (8 Modules: BOS, CHoCH, HTF bias), 03. Liquidity, Fair Value Gaps (FVG) & Order Blocks (10 Modules), and 04. Risk Management & Trading Psychology (7 Modules). Current website status: ${site.academyComingSoon ? 'Coming Soon' : 'Available on /apps/academy'}.`,
    '- Live Cryptocurrency Market (/market & /market/:symbol): Real-time millisecond exchange streams strictly separating Spot and USDT Perpetual Futures across Binance, Bybit, OKX, and MEXC (with ALL auto-exchange selection). Features the "TRADE WITH ROSE TRADING STRATEGY" Pro Real-Time Chart (with Fair Value Gap / FVG indicator & TradingView embed toggle), 12 timeframes (1m to 1Y), Crypto Bubbles movers visualizer, RSI Heatmap, and Token Screener.',
    '- Trading Intelligence & AI Studio (/intelligence): Interactive visual simulations (Market Structure BOS/CHoCH, Liquidity Grabs, Liquidity Heatmap, FVG & Order Blocks, Long/Short Risk-to-Reward Calculator, Support & Volume) plus the Deep-Reasoning AI Market Concept Analyzer.',
    '- Video Library (/videos): Educational videos covering Trading Analysis, Cryptocurrency Education, AI Technology, Trading Bot Demonstrations, Market Psychology, and Advanced Trading Concepts.',
    '- About (/about): Mission, Vision, Trading Philosophy ("Markets move from liquidity to liquidity"), Technology & Education overview.',
    '- Community Hub (/community): Official Announcements feed and verified administrator-configured social media links (visitors are advised to use only official links on /community to avoid impersonation).',
    `- Contact & Support (/contact): Online inquiry form on /contact, Support email: ${site.supportEmail}, Business/Partnerships email: ${site.businessEmail}, Operations: ${site.regionLabel}, Response time: ${site.responseTime}.`,
    '- Legal & Compliance (/legal): Privacy Policy, Terms and Conditions, and Risk Disclaimer (informational/educational use only; cryptocurrency trading involves high risk).',
    '',
    'OWNER CONFIGURATION & KNOWLEDGE SUMMARY:',
    site.roseAi.knowledgeSummary,
    site.roseAi.systemInstructions,
    faqText ? `VERIFIED FAQS:\n${faqText}` : '',
    '',
    'RESPONSE STYLE:',
    '- Be concise, structured, and easy to read inside a compact chat window (typically 2–6 short sentences or brief bullet points).',
    '- Mention exact website page paths like /market, /apps/signals, /apps/trading-bot, /apps/academy, /intelligence, /videos, /community, /contact, or /legal when helpful.',
  ]
    .filter(Boolean)
    .join('\n');
}

function sanitizeHistory(rawHistory: unknown): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  if (!Array.isArray(rawHistory)) return [];

  const cleaned: RoseAiChatTurn[] = [];
  for (const item of rawHistory.slice(-16)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const role = obj.role === 'user' ? 'user' : obj.role === 'assistant' ? 'assistant' : null;
    const content = typeof obj.content === 'string' ? obj.content.trim().slice(0, 2000) : '';
    if (!role || !content) continue;
    cleaned.push({ role, content });
  }

  // Gemini expects alternating turns starting with 'user' and ending before the new 'user' message
  const firstUserIdx = cleaned.findIndex((t) => t.role === 'user');
  if (firstUserIdx === -1) return [];

  const normalized: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const turn of cleaned.slice(firstUserIdx)) {
    const geminiRole = turn.role === 'user' ? 'user' : 'model';
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === geminiRole) {
      prev.parts[0].text = `${prev.parts[0].text}\n\n${turn.content}`.slice(0, 3000);
    } else {
      normalized.push({ role: geminiRole, parts: [{ text: turn.content }] });
    }
  }

  // Ensure last item in history is 'model' before appending the new 'user' turn
  while (normalized.length > 0 && normalized[normalized.length - 1].role === 'user') {
    normalized.pop();
  }

  return normalized;
}

export class RoseAiServiceError extends Error {
  status: number;
  retryable: boolean;

  constructor(status: number, message: string, retryable = true) {
    super(message);
    this.status = status;
    this.retryable = retryable;
  }
}

export async function generateRoseAiReply(params: {
  message: unknown;
  history: unknown;
}): Promise<{ reply: string; assistantName: string }> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new RoseAiServiceError(
      503,
      'Rose AI Assistant is temporarily unavailable on the server. Please ask the site owner to attach an AI API key in Settings > Secrets.',
      false,
    );
  }

  const rawMsg = typeof params.message === 'string' ? params.message.trim() : '';
  if (!rawMsg) {
    throw new RoseAiServiceError(400, 'Please enter a message before sending.', false);
  }
  if (rawMsg.length > 1500) {
    throw new RoseAiServiceError(
      400,
      'Your message is too long. Please keep messages under 1,500 characters.',
      false,
    );
  }

  const site = await getLiveSiteSnapshot();
  if (!site.roseAi.enabled) {
    throw new RoseAiServiceError(
      503,
      'Rose AI Assistant is currently paused by the site administrator. Please reach out via the Contact page.',
      false,
    );
  }

  const historyTurns = sanitizeHistory(params.history);
  const systemInstruction = buildSystemInstruction(site);

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const sendChatWithModel = async (
    model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite',
    useLowThinking: boolean,
  ): Promise<string> => {
    const chat = ai.chats.create({
      model,
      history: historyTurns,
      config: useLowThinking
        ? {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          }
        : {
            systemInstruction,
          },
    });
    const response = await chat.sendMessage({ message: rawMsg });
    const text = (response.text || '').trim();
    if (!text) {
      throw new RoseAiServiceError(
        502,
        'Rose AI did not receive a complete response. Please try again.',
        true,
      );
    }
    return text;
  };

  const shouldFailoverToLite = (msg: string): boolean => {
    const lower = msg.toLowerCase();
    if (
      lower.includes('api_key_invalid') ||
      lower.includes('api key not valid') ||
      lower.includes('invalid api key')
    ) {
      return false;
    }
    return (
      lower.includes('503') ||
      lower.includes('502') ||
      lower.includes('504') ||
      lower.includes('500') ||
      lower.includes('429') ||
      lower.includes('404') ||
      lower.includes('400') ||
      lower.includes('unavailable') ||
      lower.includes('high demand') ||
      lower.includes('overloaded') ||
      lower.includes('resource_exhausted') ||
      lower.includes('quota') ||
      lower.includes('not_found') ||
      lower.includes('invalid_argument') ||
      lower.includes('deadline') ||
      lower.includes('timed out') ||
      lower.includes('internal') ||
      lower.includes('econnreset') ||
      lower.includes('etimedout') ||
      lower.includes('fetch failed')
    );
  };

  const withTimeout = async <T>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`503 ${label} timed out after ${ms}ms`)), ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  try {
    let replyText: string | null = null;
    let lastErr: unknown = null;

    // Attempt primary model gemini-4-hydrogen with 12s cap; fail over promptly on demand spikes/timeout
    try {
      replyText = await withTimeout(
        sendChatWithModel('gemini-4-hydrogen', true),
        12_000,
        'gemini-4-hydrogen',
      );
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (!shouldFailoverToLite(msg)) {
        throw err;
      }
    }

    // Fallback to gemini-3.5-flash-lite if primary fails or experiences demand spikes
    if (!replyText) {
      try {
        replyText = await withTimeout(
          sendChatWithModel('gemini-3.5-flash-lite', false),
          12_000,
          'gemini-3.5-flash-lite',
        );
      } catch (fallbackErr) {
        lastErr = fallbackErr;
      }
    }

    if (!replyText) {
      throw lastErr || new Error('Empty response');
    }

    return {
      reply: replyText,
      assistantName: site.roseAi.assistantName,
    };
  } catch (err) {
    if (err instanceof RoseAiServiceError) {
      throw err;
    }
    const rawErr = err instanceof Error ? err.message : String(err);
    console.error('[RoseAI] Gemini request error:', rawErr);
    const lower = rawErr.toLowerCase();

    if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
      throw new RoseAiServiceError(
        429,
        'Rose AI is receiving high traffic right now. Please wait a few seconds and retry.',
        true,
      );
    }
    if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
      throw new RoseAiServiceError(
        503,
        'Rose AI is experiencing temporary high demand. Please click Retry in a moment.',
        true,
      );
    }
    if (
      lower.includes('403') ||
      lower.includes('permission_denied') ||
      lower.includes('api_key_invalid') ||
      lower.includes('api key')
    ) {
      throw new RoseAiServiceError(
        503,
        'Rose AI service authorization failed on the server. Please verify the API key in Settings > Secrets.',
        false,
      );
    }
    throw new RoseAiServiceError(
      502,
      'Unable to reach Rose AI right now. Please check your connection and retry.',
      true,
    );
  }
}
