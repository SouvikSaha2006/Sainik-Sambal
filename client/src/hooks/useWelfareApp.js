/**
 * @fileoverview Custom React hooks for fetching schemes, querying the AI assistant,
 * running deterministic eligibility checks, and persisting local document readiness.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  fetchSchemes,
  queryAssistant,
  checkEligibility,
  fetchPlaybooks,
} from '../services/api.js';
import { STORAGE_KEYS } from '../utils/constants.js';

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

/**
 * Loads curated Life-Event Action Playbooks.
 * @returns {{ playbooks: object[], loading: boolean, error: string | null }}
 */
export function usePlaybooks() {
  const [playbooks, setPlaybooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchPlaybooks();
        if (active) {
          setPlaybooks(Array.isArray(data.playbooks) ? data.playbooks : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load life-event playbooks.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return { playbooks, loading, error };
}

/**
 * Persists checked core document readiness flags in localStorage without backend transmission.
 * @returns {{
 *   checkedDocs: Record<string, boolean>,
 *   toggleDoc: (docName: string) => void,
 *   resetDocs: () => void
 * }}
 */
export function usePersistedCheckedDocs() {
  const [checkedDocs, setCheckedDocs] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.DOC_READINESS);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.DOC_READINESS, JSON.stringify(checkedDocs));
    } catch {
      // Ignore storage quota errors in private browsing modes
    }
  }, [checkedDocs]);

  const toggleDoc = useCallback((docName) => {
    setCheckedDocs((prev) => ({ ...prev, [docName]: !prev[docName] }));
  }, []);

  const resetDocs = useCallback(() => {
    setCheckedDocs({});
  }, []);

  return { checkedDocs, toggleDoc, resetDocs };
}
