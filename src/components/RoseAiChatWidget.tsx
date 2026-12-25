import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, ArrowUpRight, Minus, RotateCcw, Send, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { WalkingTradingBot } from './WalkingTradingBot';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
}

const DEFAULT_WELCOME_MESSAGE =
  "Hello! Welcome to our website. I'm Rose AI, your personal assistant. How can I help you today?";

const QUICK_STARTERS = [
  'What does Trade With Rose offer?',
  'How do Live Market & FVG work?',
  'اردو میں رہنمائی حاصل کریں',
];

const KNOWN_ROUTES = new Set([
  '/apps/signals',
  '/apps/trading-bot',
  '/apps/academy',
  '/apps/rose-ai-studio',
  '/apps/rose-ai-business',
  '/market',
  '/intelligence',
  '/videos',
  '/about',
  '/community',
  '/contact',
  '/legal',
]);

function renderInlineFormatted(
  line: string,
  onNavigateRoute: (path: string) => void,
): ReactNode[] {
  // Safely tokenize **bold** and known internal /routes without raw HTML injection
  const tokenRegex = /(\*\*[^*]+\*\*|\/apps\/(?:signals|trading-bot|academy|rose-ai-studio|rose-ai-business)|\/(?:market|intelligence|videos|about|community|contact|legal))/g;
  const parts: ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(line.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${match.index}-b`} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (KNOWN_ROUTES.has(token)) {
      parts.push(
        <button
          key={`${match.index}-r`}
          type="button"
          onClick={() => onNavigateRoute(token)}
          className="inline-flex items-center gap-0.5 font-mono-tabular text-xs font-semibold text-cyan-300 underline decoration-cyan-400/50 underline-offset-2 hover:text-cyan-200 cursor-pointer"
        >
          <span>{token}</span>
          <ArrowUpRight className="h-3 w-3" />
        </button>,
      );
    } else {
      parts.push(token);
    }
    lastIdx = match.index + token.length;
  }

  if (lastIdx < line.length) {
    parts.push(line.slice(lastIdx));
  }
  return parts;
}

function FormattedMessageBody({
  text,
  onNavigateRoute,
}: {
  text: string;
  onNavigateRoute: (path: string) => void;
}) {
  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-[15px] leading-relaxed break-words">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
              <span className="flex-1">{renderInlineFormatted(bulletMatch[1], onNavigateRoute)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatted(rawLine, onNavigateRoute)}</p>;
      })}
    </div>
  );
}

export function RoseAiChatWidget() {
  const { config, navigate, reducedMotion, isChartFullscreen } = useSite();
  const roseConfig = config.roseAi;
  const isEnabled = roseConfig?.enabled !== false;
  const assistantName = roseConfig?.assistantName?.trim() || 'ROSE AI ASSISTANT';
  const welcomeMessage = roseConfig?.welcomeMessage?.trim() || DEFAULT_WELCOME_MESSAGE;
  const animOn = config.designTheme.animations.enabled && !reducedMotion;

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-0',
      role: 'assistant',
      content: welcomeMessage,
      createdAt: Date.now(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    failedText: string;
    retryable: boolean;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Sync welcome message if CMS updates while conversation hasn't started
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-0' && prev[0].content !== welcomeMessage) {
        return [{ ...prev[0], content: welcomeMessage }];
      }
      return prev;
    });
  }, [welcomeMessage]);

  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [messages, isLoading, errorState, isOpen, reducedMotion]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen]);

  const showStarterSuggestions = useMemo(
    () => messages.length === 1 && messages[0].role === 'assistant' && !isLoading && !errorState,
    [messages, isLoading, errorState],
  );

  if (!isEnabled || isChartFullscreen) {
    return null;
  }

  const sendMessage = async (rawText: string, options?: { isRetry?: boolean }) => {
    const cleanText = rawText.trim();
    if (!cleanText || isLoading) return;

    setErrorState(null);

    let historyForRequest: Array<{ role: 'user' | 'assistant'; content: string }>;

    if (options?.isRetry) {
      // Avoid duplicating the user message on retry; exclude the last user turn if it is already at tail
      const last = messages[messages.length - 1];
      const baseMessages =
        last && last.role === 'user' && last.content === cleanText
          ? messages.slice(0, -1)
          : messages;
      historyForRequest = baseMessages
        .filter((m) => m.id !== 'welcome-0')
        .slice(-16)
        .map((m) => ({ role: m.role, content: m.content }));
    } else {
      historyForRequest = messages
        .filter((m) => m.id !== 'welcome-0')
        .slice(-16)
        .map((m) => ({ role: m.role, content: m.content }));

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'user',
        content: cleanText,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInputValue('');
    }

    setIsLoading(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30_000);
    try {
      const resp = await fetch('/api/rose-ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: cleanText,
          history: historyForRequest,
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
        retryable?: boolean;
      };

      if (!resp.ok || !data.reply) {
        setErrorState({
          message: data.error || 'Unable to get a response from Rose AI. Please retry.',
          failedText: cleanText,
          retryable: data.retryable !== false,
        });
        return;
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'assistant',
        content: data.reply,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const timedOut = err instanceof Error && err.name === 'AbortError';
      setErrorState({
        message: timedOut
          ? 'Rose AI took too long to respond. Please click Retry.'
          : 'Network error reaching Rose AI. Please check your connection and retry.',
        failedText: cleanText,
        retryable: true,
      });
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (inputValue.trim() && !isLoading) {
        void sendMessage(inputValue);
      }
    }
  };

  const handleResetChat = () => {
    if (isLoading) return;
    setErrorState(null);
    setInputValue('');
    setMessages([
      {
        id: 'welcome-0',
        role: 'assistant',
        content: welcomeMessage,
        createdAt: Date.now(),
      },
    ]);
  };

  const handleRouteClick = (path: string) => {
    navigate(path);
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      setIsOpen(false);
    }
  };

  return (
    <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] right-[calc(0.75rem+env(safe-area-inset-right,0px))] sm:bottom-6 sm:right-6 z-[240] pointer-events-none">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label={assistantName}
            initial={animOn ? { opacity: 0, y: 18, scale: 0.96 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={animOn ? { opacity: 0, y: 14, scale: 0.97 } : undefined}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] top-[max(3.75rem,env(safe-area-inset-top,0px))] sm:inset-auto sm:bottom-0 sm:right-0 flex flex-col overflow-hidden rounded-2xl border border-cyan-500/35 bg-[#050C1F]/98 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.95),0_0_32px_-12px_rgba(6,182,212,0.45)] backdrop-blur-xl sm:w-[400px] sm:h-[min(600px,calc(100dvh-6rem))]"
          >
            {/* Top Brand Accent Line */}
            <div
              className="h-[2px] w-full shrink-0"
              style={{
                background:
                  'linear-gradient(90deg, #2563EB 0%, #38BDF8 45%, #06B6D4 75%, #7C3AED 100%)',
              }}
            />

            {/* Header */}
            <header className="flex items-center justify-between gap-3 border-b border-slate-800/90 bg-[#07112B]/95 px-4 py-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0 rounded-xl border border-cyan-400/35 bg-gradient-to-b from-[#07193B] to-[#030816] p-1">
                  <motion.img
                    src="/assets/rose-bot-mascot.png"
                    alt="Rose AI Bot"
                    referrerPolicy="no-referrer"
                    animate={animOn ? { y: [0, -2, 0] } : undefined}
                    transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-9 w-9 object-contain drop-shadow-[0_0_8px_rgba(34,211,238,0.55)]"
                  />
                  <span
                    className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#07112B] bg-emerald-400"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold tracking-wider text-white truncate">
                    {assistantName}
                  </h2>
                  <div className="flex items-center gap-1.5 text-xs text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span>Online · English & اردو</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleResetChat}
                  disabled={isLoading}
                  title="New Conversation"
                  aria-label="Reset conversation"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-slate-400 hover:border-slate-700 hover:bg-slate-800/70 hover:text-white disabled:opacity-40 cursor-pointer transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Minimize chat"
                  aria-label="Minimize chat window"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-slate-400 hover:border-slate-700 hover:bg-slate-800/70 hover:text-white cursor-pointer transition-colors"
                >
                  <Minus className="h-4 w-4 sm:hidden" />
                  <X className="hidden sm:block h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Conversation History */}
            <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5 scroll-smooth">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="shrink-0 mb-0.5 rounded-lg border border-cyan-500/30 bg-[#040919] p-1">
                        <img
                          src="/assets/rose-bot-mascot.png"
                          alt="Rose AI"
                          referrerPolicy="no-referrer"
                          className="h-6 w-6 object-contain"
                        />
                      </div>
                    )}
                    <div
                      dir="auto"
                      className={`max-w-[84%] px-3.5 py-2.5 shadow-sm ${
                        isUser
                          ? 'rounded-2xl rounded-br-sm border border-cyan-400/35 bg-gradient-to-br from-[#2563EB] to-[#0891B2] text-white'
                          : 'rounded-2xl rounded-bl-sm border border-slate-800 bg-[#0A142D] text-slate-100'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap text-[14px] leading-relaxed break-words">
                          {msg.content}
                        </p>
                      ) : (
                        <FormattedMessageBody
                          text={msg.content}
                          onNavigateRoute={handleRouteClick}
                        />
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Starter Suggestions on Fresh Conversation */}
              {showStarterSuggestions && (
                <div className="pl-8 flex flex-wrap gap-1.5 pt-1">
                  {QUICK_STARTERS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      dir="auto"
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-lg border border-cyan-500/25 bg-[#08132E] px-2.5 py-1.5 text-xs font-medium text-cyan-200 hover:border-cyan-400/60 hover:bg-[#0D1C42] hover:text-white transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {/* Loading Indicator */}
              {isLoading && (
                <div className="flex items-end gap-2 justify-start" aria-live="polite">
                  <div className="shrink-0 mb-0.5 rounded-lg border border-cyan-500/30 bg-[#040919] p-1">
                    <motion.img
                      src="/assets/rose-bot-mascot.png"
                      alt="Rose AI"
                      referrerPolicy="no-referrer"
                      animate={animOn ? { y: [0, -2.5, 0] } : undefined}
                      transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="h-6 w-6 object-contain"
                    />
                  </div>
                  <div className="rounded-2xl rounded-bl-sm border border-slate-800 bg-[#0A142D] px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:-0.3s]" />
                      <span className="h-2 w-2 rounded-full bg-sky-400 animate-bounce [animation-delay:-0.15s]" />
                      <span className="h-2 w-2 rounded-full bg-blue-400 animate-bounce" />
                      <span className="sr-only">Rose AI is typing</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Error & Retry State */}
              {errorState && (
                <div
                  role="alert"
                  className="ml-8 rounded-xl border border-rose-500/35 bg-rose-950/35 p-3 text-xs text-rose-200 space-y-2.5"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{errorState.message}</span>
                  </div>
                  {errorState.retryable && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(errorState.failedText, { isRetry: true })}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500/30 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (inputValue.trim() && !isLoading) {
                  void sendMessage(inputValue);
                }
              }}
              className="border-t border-slate-800/90 bg-[#040919] p-3 shrink-0 space-y-1.5"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  rows={1}
                  dir="auto"
                  maxLength={1500}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask Rose AI (English / اردو)..."
                  aria-label="Message Rose AI Assistant"
                  className="min-h-[44px] max-h-28 flex-1 resize-none rounded-xl border border-slate-700/80 bg-[#0A1328] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isLoading || !inputValue.trim()}
                  aria-label="Send message"
                  className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white shadow-md shadow-blue-950/60 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center justify-between px-1 text-xs text-slate-400">
                <span>Verified platform guide · Not financial advice</span>
                <span>Enter to send</span>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Animated Walking Trading Chatbot Launcher */}
      {!isOpen && (
        <WalkingTradingBot
          assistantName={assistantName}
          animOn={animOn}
          onOpen={() => setIsOpen(true)}
        />
      )}
    </div>
  );
}
