/**
 * Food search hook. Calls nutrition repository; no API details in UI.
 */

import { useState, useCallback } from 'react';
import { nutritionRepository } from '../services/repositories/nutritionRepository';
import type { SearchFoodResult } from '../types';

export function useFoodSearch(): {
  results: SearchFoodResult[];
  isLoading: boolean;
  error: string | null;
  search: (query: string) => Promise<void>;
  retry: () => void;
  clearResults: () => void;
  isConfigured: boolean;
} {
  const [results, setResults] = useState<SearchFoodResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState('');

  const runSearch = useCallback(async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) {
      setError('Enter a food name to search.');
      setResults([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    setLastQuery(trimmed);
    const res = await nutritionRepository.search(trimmed);
    setIsLoading(false);
    if (res.success) {
      setResults(res.data);
      if (res.data.length === 0) setError(null);
    } else {
      setError(res.error);
      setResults([]);
    }
  }, []);

  const retry = useCallback(() => {
    if (lastQuery) runSearch(lastQuery);
  }, [lastQuery, runSearch]);

  const clearResults = useCallback(() => {
    setResults([]);
    setError(null);
  }, []);

  return {
    results,
    isLoading,
    error,
    search: runSearch,
    retry,
    clearResults,
    isConfigured: nutritionRepository.isConfigured(),
  };
}
