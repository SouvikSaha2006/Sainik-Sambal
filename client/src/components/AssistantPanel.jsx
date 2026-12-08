import React, { useState } from 'react';
import {
  Send,
  BadgeCheck,
  ShieldAlert,
  Lock,
  ExternalLink,
  FileText,
  ListChecks,
  Sparkles,
} from 'lucide-react';

const MAX_QUERY_LENGTH = 1000;

const QUICK_PROMPTS = [
  'PMSS Scholarship eligibility?',
  'ECHS Dependent Card process',
  'Veer Nari pension & rehabilitation',
  'SPARSH Digital Life Certificate',
];

/**
 * Main AI Welfare Guidance Assistant panel with quick prompt chips,
 * OPSEC/PII safety notices, and structured grounded response cards.
 */
export default function AssistantPanel({ t, assistantState, onAsk }) {
  const [query, setQuery] = useState('');
  const { response, loading, error } = assistantState;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;
    onAsk(query.trim());
  };

  const handleQuickPrompt = (promptText) => {
    setQuery(promptText);
    onAsk(promptText);
  };

  const isOpsecBlocked = response?.blockedReason === 'OPSEC_RESTRICTION';
  const hasRedactedPii = response?.safety?.redactedFields?.length > 0;

  return (
    <section
      aria-label={t.assistantTitle}
      className="bg-white border border-border-institutional rounded-xl p-5 sm:p-6 space-y-5 shadow-sm"
    >
      <div className="border-b border-border-institutional pb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-brass" aria-hidden="true" />
          <h2 className="font-serif text-2xl sm:text-3xl text-regimental">
            {t.assistantTitle}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-military mt-1">{t.assistantSubtitle}</p>
      </div>

      {/* Quick Prompt Chips */}
      <div className="space-y-2">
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
      <form onSubmit={handleSubmit} className="space-y-2">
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
          <div className="rounded-xl border border-border-institutional bg-alabaster p-5 space-y-3 animate-pulse">
            <p className="text-xs font-medium text-slate-military">{t.loadingText}</p>
            <div className="h-4 bg-border-institutional/60 rounded w-3/4" />
            <div className="h-4 bg-border-institutional/60 rounded w-full" />
            <div className="h-4 bg-border-institutional/60 rounded w-5/6" />
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="rounded-xl border border-safety/40 bg-safety/5 p-4 text-sm text-safety font-medium"
          >
            {error}
          </div>
        )}

        {!loading && isOpsecBlocked && (
          <article
            role="alert"
            className="rounded-xl border-2 border-safety bg-safety/5 p-5 space-y-2"
          >
            <div className="flex items-center gap-2 text-safety font-semibold text-sm">
              <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h3>{t.opsecBlockedTitle}</h3>
            </div>
            <p className="text-sm text-regimental leading-relaxed">{response.safetyNotice}</p>
          </article>
        )}

        {!loading && response && !isOpsecBlocked && (
          <article className="rounded-xl border border-border-institutional bg-alabaster p-5 space-y-4">
            {/* Badges Row */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-brass/15 text-brass-hover border border-brass/30">
                <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {t.verifiedSourceBadge}
              </span>

              {hasRedactedPii && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-linen text-regimental border border-brass/40">
                  <Lock className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
                  {t.piiRedactedNotice} ({response.safety.redactedFields.join(', ')})
                </span>
              )}
            </div>

            {/* Plain-language Answer */}
            <p className="text-sm sm:text-base text-regimental leading-relaxed">
              {response.answer}
            </p>

            {/* Numbered Next Steps */}
            {response.nextSteps?.length > 0 && (
              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-military">
                  <ListChecks className="w-4 h-4 text-brass" aria-hidden="true" />
                  <span>{t.nextStepsTitle}</span>
                </h3>
                <ol className="list-decimal pl-5 space-y-1.5 text-sm text-regimental">
                  {response.nextSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {/* Required Documents Pill Tags */}
            {response.documentsNeeded?.length > 0 && (
              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-military">
                  <FileText className="w-4 h-4 text-brass" aria-hidden="true" />
                  <span>{t.documentsNeededTitle}</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {response.documentsNeeded.map((doc, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-md text-xs bg-linen text-regimental border border-border-institutional"
                    >
                      {doc}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Official Source Links */}
            {response.citedSchemes?.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-border-institutional">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-military">
                  {t.officialSourcesTitle}
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {response.citedSchemes.map((scheme, idx) => (
                    <a
                      key={scheme.id || idx}
                      href={scheme.officialSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-border-institutional hover:border-brass text-regimental transition-colors"
                    >
                      <span>{scheme.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Mandatory Disclaimer */}
            <p className="text-[11px] text-slate-military/85 pt-2 border-t border-border-institutional italic">
              {response.disclaimer || t.footerDisclaimer}
            </p>
          </article>
        )}
      </div>
    </section>
  );
}
