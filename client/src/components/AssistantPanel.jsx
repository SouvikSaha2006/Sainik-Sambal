import React, { useState } from 'react';
import { Send, ShieldAlert, Sparkles } from 'lucide-react';
import { downloadWelfareBriefPdf } from '../services/api.js';
import {
  DEFAULT_LANGUAGE,
  INITIAL_CONTEXT,
  MAX_QUERY_LENGTH,
  OPSEC_BLOCKED_REASON,
  QUICK_PROMPTS,
} from '../utils/constants.js';
import AssistantResponseCard from './assistant/AssistantResponseCard.jsx';

/**
 * Main AI Welfare Guidance Assistant panel with quick prompt chips,
 * OPSEC/PII safety notices, Decision Trace drawer, and 1-click printable brief.
 */
export default function AssistantPanel({
  t,
  assistantState,
  userContext = INITIAL_CONTEXT,
  language = DEFAULT_LANGUAGE,
  onAsk,
}) {
  const [query, setQuery] = useState('');
  const [traceOpen, setTraceOpen] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState(null);
  const { response, loading, error } = assistantState;

  const submitQuery = (text) => {
    setTraceOpen(false);
    setPdfError(null);
    onAsk(text);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;
    submitQuery(query.trim());
  };

  const handleQuickPrompt = (promptText) => {
    setQuery(promptText);
    submitQuery(promptText);
  };

  const handleDownloadPdf = async () => {
    if (!response || pdfLoading) return;
    setPdfLoading(true);
    setPdfError(null);
    try {
      await downloadWelfareBriefPdf({
        answer: response.answer,
        nextSteps: response.nextSteps || [],
        documentsNeeded: response.documentsNeeded || [],
        citedSchemes: response.citedSchemes || [],
        userContext,
        language,
      });
    } catch (err) {
      setPdfError(err.message || 'Could not download PDF brief.');
    } finally {
      setPdfLoading(false);
    }
  };

  const isOpsecBlocked = response?.blockedReason === OPSEC_BLOCKED_REASON;
  const hasRedactedPii = response?.safety?.redactedFields?.length > 0;

  return (
    <section
      aria-label={t.assistantTitle}
      className="bg-white border border-border-institutional rounded-xl p-5 sm:p-6 space-y-5 shadow-sm print:border-0 print:shadow-none print:p-0"
    >
      <div className="border-b border-border-institutional pb-4 print:hidden">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-brass" aria-hidden="true" />
          <h2 className="font-serif text-2xl sm:text-3xl text-regimental">{t.assistantTitle}</h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-military mt-1">{t.assistantSubtitle}</p>
      </div>

      {/* Quick Prompt Chips */}
      <div className="space-y-2 print:hidden">
        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-military">
          {t.quickPromptsLabel}
        </span>
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => handleQuickPrompt(prompt)}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-linen hover:bg-brass/15 text-regimental border border-border-institutional hover:border-brass transition-colors disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Accessible Query Input Form */}
      <form onSubmit={handleSubmit} className="space-y-2 print:hidden">
        <label htmlFor="assistant-query-input" className="sr-only">
          {t.inputPlaceholder}
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <textarea
            id="assistant-query-input"
            rows={2}
            maxLength={MAX_QUERY_LENGTH}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.inputPlaceholder}
            className="flex-1 rounded-lg border border-border-institutional bg-alabaster px-3.5 py-2.5 text-sm text-regimental placeholder:text-slate-military/60 resize-none"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="hc-primary-btn inline-flex items-center justify-center gap-2 rounded-lg bg-regimental hover:bg-slate-military disabled:opacity-50 text-alabaster text-sm font-semibold px-5 py-2.5 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{t.submitBtn}</span>
          </button>
        </div>
        <div className="flex justify-end">
          <span className="text-[11px] text-slate-military/75" aria-live="off">
            {query.length} / {MAX_QUERY_LENGTH}
          </span>
        </div>
      </form>

      {/* Live Region for AI / Safety Responses */}
      <div aria-live="polite" aria-busy={loading} className="space-y-4">
        {loading && (
          <div className="rounded-xl border border-border-institutional bg-alabaster p-5 space-y-3 animate-pulse print:hidden">
            <p className="text-xs font-medium text-slate-military">{t.loadingText}</p>
            <div className="h-4 bg-border-institutional/60 rounded w-3/4" />
            <div className="h-4 bg-border-institutional/60 rounded w-full" />
            <div className="h-4 bg-border-institutional/60 rounded w-5/6" />
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="rounded-xl border border-safety/40 bg-safety/5 p-4 text-sm text-safety font-medium print:hidden"
          >
            {error}
          </div>
        )}

        {!loading && isOpsecBlocked && (
          <article
            role="alert"
            className="rounded-xl border-2 border-safety bg-safety/5 p-5 space-y-2 print:hidden"
          >
            <div className="flex items-center gap-2 text-safety font-semibold text-sm">
              <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h3>{t.opsecBlockedTitle}</h3>
            </div>
            <p className="text-sm text-regimental leading-relaxed">{response.safetyNotice}</p>
          </article>
        )}

        {!loading && response && !isOpsecBlocked && (
          <AssistantResponseCard
            t={t}
            response={response}
            userContext={userContext}
            hasRedactedPii={hasRedactedPii}
            traceOpen={traceOpen}
            onToggleTrace={() => setTraceOpen((prev) => !prev)}
            pdfLoading={pdfLoading}
            pdfError={pdfError}
            onDownloadPdf={handleDownloadPdf}
            onPrint={() => window.print()}
          />
        )}
      </div>
    </section>
  );
}
