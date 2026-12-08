/**
 * @fileoverview Custom React hooks for fetching schemes, querying the AI assistant,
 * and running deterministic eligibility checks.
 */

import { useState, useEffect, useCallback } from 'react';
import { fetchSchemes, queryAssistant, checkEligibility } from '../services/api.js';

/**
 * Loads and manages the verified welfare schemes directory.
 * @returns {{ schemes: object[], loading: boolean, error: string | null, reload: () => void }}
 */
export function useSchemes() {
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSchemes();
      setSchemes(Array.isArray(data.schemes) ? data.schemes : []);
    } catch (err) {
      setError(err.message || 'Failed to load welfare schemes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { schemes, loading, error, reload: load };
}

/**
 * Manages AI assistant query submission, loading, and response state.
 * @returns {{
 *   response: object | null,
 *   loading: boolean,
 *   error: string | null,
 *   ask: (params: { query: string, userContext: object, language: string }) => Promise<void>,
 *   clear: () => void
 * }}
 */
export function useAssistant() {
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const ask = useCallback(async ({ query, userContext, language }) => {
    setLoading(true);
    setError(null);
    try {
      const result = await queryAssistant({ query, userContext, language });
      setResponse(result);
    } catch (err) {
      setError(err.message || 'Unable to retrieve welfare guidance right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  const clear = useCallback(() => {
    setResponse(null);
    setError(null);
  }, []);

  return { response, loading, error, ask, clear };
}

/**
 * Manages deterministic eligibility checks for a selected scheme.
 * @returns {{
 *   result: object | null,
 *   loading: boolean,
 *   error: string | null,
 *   verify: (params: { schemeId: string, userContext: object }) => Promise<void>,
 *   resetResult: () => void
 * }}
 */
export function useEligibility() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const verify = useCallback(async ({ schemeId, userContext }) => {
    if (!schemeId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await checkEligibility({ schemeId, userContext });
      setResult(data);
    } catch (err) {
      setError(err.message || 'Failed to check eligibility.');
    } finally {
      setLoading(false);
    }
  }, []);

  const resetResult = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return { result, loading, error, verify, resetResult };
}
