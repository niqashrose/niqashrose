import { useEffect, useId, useRef, type CSSProperties } from 'react';
import type { KlineInterval } from '../types/market';

interface TradingViewWidgetProps {
  symbol: string;
  interval?: KlineInterval;
  showIndicators?: boolean;
  heightClass?: string;
  heightStyle?: CSSProperties;
}

const TV_INTERVAL_MAP: Record<KlineInterval, string> = {
  '1m': '1',
  '3m': '3',
  '5m': '5',
  '15m': '15',
  '30m': '30',
  '1h': '60',
  '4h': '240',
  '12h': '720',
  '1d': 'D',
  '1w': 'W',
  '1M': 'M',
  '1Y': '12M',
};

export function TradingViewWidget({
  symbol,
  interval = '1h',
  showIndicators = true,
  heightClass = 'h-[440px] sm:h-[540px]',
  heightStyle,
}: TradingViewWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rawId = useId();
  const containerId = `tv-chart-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = '';

    const widgetContainer = document.createElement('div');
    widgetContainer.id = containerId;
    widgetContainer.style.height = '100%';
    widgetContainer.style.width = '100%';
    el.appendChild(widgetContainer);

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol,
      interval: TV_INTERVAL_MAP[interval] || '60',
      timezone: 'Etc/UTC',
      theme: 'dark',
      style: '1',
      locale: 'en',
      backgroundColor: 'rgba(5, 11, 24, 1)',
      gridColor: 'rgba(148, 163, 184, 0.08)',
      hide_top_toolbar: false,
      hide_legend: false,
      allow_symbol_change: true,
      save_image: false,
      calendar: false,
      studies: showIndicators
        ? ['MASimple@tv-basicstudies', 'RSI@tv-basicstudies']
        : [],
      support_host: 'https://www.tradingview.com',
    });

    el.appendChild(script);

    return () => {
      el.innerHTML = '';
    };
  }, [symbol, interval, showIndicators, containerId]);

  return (
    <div
      className={`${heightClass} w-full overflow-hidden rounded-xl border border-slate-800 bg-[#050B18]`}
      style={heightStyle}
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
