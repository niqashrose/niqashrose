import { useEffect, useState, useCallback } from 'react';

export interface LiveMarketCoin {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  volume24h: number;
  marketCap: number | null;
  high24h: number | null;
  low24h: number | null;
  sparkline: number[];
  tradingViewSymbol: string;
}

export interface LiveMarketState {
  status: 'loading' | 'live' | 'cached' | 'unavailable';
  source: string;
  updatedAt: string | null;
  error: string | null;
  coins: LiveMarketCoin[];
  refresh: () => void;
}

export function useLiveMarket(autoRefreshMs = 30000): LiveMarketState {
  const [status, setStatus] = useState<'loading' | 'live' | 'cached' | 'unavailable'>('loading');
  const [source, setSource] = useState<string>('Connecting to exchange feed');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [coins, setCoins] = useState<LiveMarketCoin[]>([]);

  const fetchMarket = useCallback(async () => {
    try {
      const resp = await fetch('/api/market/live');
      const data = (await resp.json()) as {
        status?: 'live' | 'cached' | 'unavailable';
        source?: string;
        updatedAt?: string;
        error?: string;
        coins?: LiveMarketCoin[];
      };
      if (!resp.ok || data.status === 'unavailable') {
        setStatus('unavailable');
        setSource(data.source || 'Unavailable');
        setError(data.error || 'Live market data temporarily unavailable.');
        setCoins([]);
        return;
      }
      setStatus(data.status || 'live');
      setSource(data.source || 'Live Feed');
      setUpdatedAt(data.updatedAt || new Date().toISOString());
      setError(null);
      setCoins(Array.isArray(data.coins) ? data.coins : []);
    } catch (err) {
      setStatus('unavailable');
      setError(err instanceof Error ? err.message : 'Network error reaching live market endpoint.');
    }
  }, []);

  useEffect(() => {
    fetchMarket();
    const timer = window.setInterval(fetchMarket, autoRefreshMs);
    return () => window.clearInterval(timer);
  }, [fetchMarket, autoRefreshMs]);

  return { status, source, updatedAt, error, coins, refresh: fetchMarket };
}
