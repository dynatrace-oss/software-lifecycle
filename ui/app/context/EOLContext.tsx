/**
 * EOLContext & EOLProvider
 * ------------------------------------------------------------
 * This context is responsible for:
 *
 * 1. Checking whether the End-of-Life (EOL) lookup table exists
 *    and whether the data is still fresh.
 *
 * 2. Automatically refreshing the lookup table when:
 *    - it does not exist
 *    - it is too old
 *    - the modified timestamp is missing
 *
 * 3. Handling manual refresh triggered by the user, which:
 *    - creates the lookup table
 *    - creates BizEvents
 *
 * 4. Exposing a simple API to consumers:
 *    - isLoading
 *    - isError
 *    - generateEOLRecords()
 *
 * This keeps all EOL-related logic centralized and handles backend edge cases or retry rules.
 */
import { useAppFunction } from '@dynatrace-sdk/react-hooks';
import { createContext, useContext, useMemo, useState, useEffect, useCallback, type ReactNode } from 'react';
import React from 'react';
import { showErrorToast, showSuccessToast } from '../components/toasts/CustomToasts';
import useCustomDqlQuery from '../hooks/useCustomDqlQuery';
import { GET_LOOKUP_TABLE_DATA } from '../queries/queries';

type DerivedStatus = 'loading' | 'ready' | 'not-exist' | 'too-old' | 'missing-date' | 'forbidden' | 'error';

// Time Constants
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const THREE_DAYS_MS = 3 * ONE_DAY_MS;
const REFRESH_INTERVAL_MS = 60 * 1000;


interface EntityStatsCategory {
  total: number;
  matched: number;
  unmatched: number;
  type: 'OS' | 'TECHNOLOGY';
}

interface EntityStats {
  total: number;
  matched: number;
  unmatched: number;
  byCategory: Record<string, EntityStatsCategory>;
}

interface LookupTableResponse {
  status: number;
  message: string;
  stats: EntityStats;
}

interface EOLContextValue {
  isLoading: boolean;
  functionLoading: boolean;
  isError: boolean;
  generateEOLRecords: () => Promise<void>;
}

// ---- CONTEXT CREATION ---- //
const EOLContext = createContext<EOLContextValue | undefined>(undefined);
// PROVIDER
export const EOLProvider = ({ children }: { children: ReactNode }) => {
  /** Tracks the current time to determine staleness of the lookup table */
  const [now, setNow] = useState(() => Date.now()); // Lazy-initialization, runs only once on mount (no purity warning)
  /** Manual refresh state */
  const [loading, setLoading] = useState(false);
  const [manualError, setManualError] = useState<Error | null>(null);
  const [hasAutoRefreshed, setHasAutoRefreshed] = useState(false);

  // ---- DQL FETCH ---- //
  const {
    data,
    isLoading: isDqlLoading,
    isError: isDqlError,
    error: dqlError,
  } = useCustomDqlQuery({
    body: { query: GET_LOOKUP_TABLE_DATA },
    queryKeyValue: 'lookup-table-check',
  });
  // ---- APP FUNCTIONS ---- //
  const createLookupFunc = useAppFunction<LookupTableResponse>(
    { name: 'create-lookup-table', responseType: 'json' },
    { autoFetch: false, autoFetchOnUpdate: false },
  );
  const createBizEventsFunc = useAppFunction(
    { name: 'create-bizevents', responseType: 'json' },
    { autoFetch: false, autoFetchOnUpdate: false },
  );

  // ---- TIME REFRESHER ---- //
  /**
   * Updates "now" every minute to check staleness so that it can be recalculated
   * without requiring user interaction or manual refresh.
   * Update the time to re-check staleness.
   * why this ? -> https://react.dev/reference/rules/components-and-hooks-must-be-pure#components-and-hooks-must-be-idempotent
   */
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);
  // ---- STATUS CALCULATION ---- //
  /**
   * Computes a stable, frontend-friendly status that drives:
   * - auto refresh
   * - UI state
   * - error handling
   */
  const status = useMemo<DerivedStatus>(() => {
    if (isDqlError) return 'error';
    if (isDqlLoading) return 'loading';
    if (!data?.records?.length) return 'not-exist';
    const rawModified = data.records[0]?.['modified.timestamp'];
    if (typeof rawModified !== 'string') return 'missing-date';
    const modifiedTime = new Date(rawModified).getTime();
    const age = now - modifiedTime;

    return age > THREE_DAYS_MS ? 'too-old' : 'ready';
  }, [data, isDqlError, isDqlLoading, now]);

  // ---- REFRESH FUNCTION ---- //
  /**
   * Creates the Lookup Table -> waits(for possible ingestion-to be safe) -> creates BizEvents
   */
  const generateEOLRecords = useCallback(async () => {
    setLoading(true);
    setManualError(null);
    try {
      const lookupResponse = await createLookupFunc.refetch();

      if (createLookupFunc.isError) throw createLookupFunc.error ?? new Error('Lookup creation failed');

      // Robustly extract stats (handle both direct response and { data: ... } wrapper)
      let _stats: EntityStats | undefined;

      const rawResponse = lookupResponse as unknown;

      if (
        rawResponse &&
        typeof rawResponse === 'object' &&
        'data' in rawResponse &&
        (rawResponse as { data: { stats?: EntityStats } }).data.stats
      ) {
        _stats = (rawResponse as { data: { stats?: EntityStats } }).data.stats;
      } else if (
        rawResponse &&
        typeof rawResponse === 'object' &&
        'stats' in rawResponse &&
        (rawResponse as { stats?: EntityStats }).stats
      ) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        _stats = (rawResponse as { stats?: EntityStats }).stats;
      }

      await createBizEventsFunc.refetch();
      if (createBizEventsFunc.isError) throw createBizEventsFunc.error ?? new Error('BizEvents creation failed');

      showSuccessToast({
        title: 'Data Refreshed Successfully',
        message: 'End-of-life data has been refreshed.',
      });
    } catch (err) {
      const errorObj = err as Error;
      setManualError(errorObj);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- AUTO REFRESH ---- //
  /**
   * Automatically runs the refresh logic if the lookup table:
   * - does not exist
   * - is too old
   * - is missing modified timestamp
   */
  useEffect(() => {
    if (isDqlLoading || loading) return;

    const shouldAutoRefresh = ['too-old', 'not-exist', 'missing-date'].includes(status);
    if (!hasAutoRefreshed && shouldAutoRefresh) {
      setHasAutoRefreshed(true);
      void generateEOLRecords();
    }
  }, [status, generateEOLRecords, isDqlLoading, loading, hasAutoRefreshed]);

  // ---- ERROR TOAST ---- //
  const combinedError = manualError || dqlError;
  const isError = Boolean(combinedError);
  useEffect(() => {
    if (isError && combinedError) {
      showErrorToast({
        title: 'Error Fetching End-of-life Data',
        message: combinedError.message,
      });
    }
  }, [isError, combinedError]);

  // ---- PROVIDER VALUE ---- //
  const value: EOLContextValue = {
    isLoading: isDqlLoading || loading,
    functionLoading: loading,
    isError,
    generateEOLRecords,
  };
  return <EOLContext.Provider value={value}>{children}</EOLContext.Provider>;
};

// ------------------------- CONSUMER HOOK -------------------------
export const useEOL = () => {
  const ctx = useContext(EOLContext);
  if (!ctx) {
    throw new Error('useEOL must be used inside an <EOLProvider>');
  }
  return ctx;
};
