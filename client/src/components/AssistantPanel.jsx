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
  ChevronDown,
  ChevronUp,
  Printer,
  FileDown,
  Loader2,
  Info,
} from 'lucide-react';
import { downloadWelfareBriefPdf } from '../services/api.js';

const MAX_QUERY_LENGTH = 1000;

const QUICK_PROMPTS = [
  'PMSS Scholarship eligibility?',
  'ECHS Dependent Card process',
  'Veer Nari pension & rehabilitation',
  'SPARSH Digital Life Certificate',
];

/**
 * Extracts hostname safely from an official URL for Decision Trace display.
 * @param {string} url - Official portal URL.
 * @returns {string} Hostname or original URL.
 */
function extractDomain(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/**
 * Main AI Welfare Guidance Assistant panel with quick prompt chips,
 * OPSEC/PII safety notices, Decision Trace drawer, and 1-click printable brief.
 */
export default function AssistantPanel({
  t,
  assistantState,
  userContext = { branch: 'All', status: 'All', category: 'All' },
  language = 'en',
  onAsk,
}) {
  const [query, setQuery] = useState('');
  const [traceOpen, setTraceOpen] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState(null);
  const { response, loading, error } = assistantState;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;
    setTraceOpen(false);
    setPdfError(null);
    onAsk(query.trim());
  };

  const handleQuickPrompt = (promptText) => {
    setQuery(promptText);
    setTraceOpen(false);
    setPdfError(null);
    onAsk(promptText);
  };

  const handlePrint = () => {
    window.print();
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

  const isOpsecBlocked = response?.blockedReason === 'OPSEC_RESTRICTION';
  const hasRedactedPii = response?.safety?.redactedFields?.length > 0;

  return (
    <section
      aria-label={t.assistantTitle}
      className="bg-white border border-border-institutional rounded-xl p-5 sm:p-6 space-y-5 shadow-sm print:border-0 print:shadow-none print:p-0"
    >
      <div className="border-b border-border-institutional pb-4 print:hidden">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-brass" aria-hidden="true" />
          <h2 className="font-serif text-2xl sm:text-3xl text-regimental">
            {t.assistantTitle}
          </h2>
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
          <article className="printable-brief rounded-xl border border-border-institutional bg-alabaster p-5 space-y-4 print:bg-white print:border-black print:p-6">
            {/* Print-Only Official Brief Header */}
            <div className="hidden print:block border-b-2 border-black pb-3 mb-4">
              <h1 className="font-serif text-2xl font-bold text-black">
                SAINIK SAMBAL — Civilian Family Welfare Action Brief
              </h1>
              <p className="text-xs text-black mt-1">
                Context: Branch ({userContext.branch || 'All'}) • Status ({userContext.status || 'All'}) • Category ({userContext.category || 'All'})
              </p>
            </div>

            {/* Action & Badges Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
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

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pdfLoading}
                  onClick={handleDownloadPdf}
                  className="hc-primary-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brass hover:bg-brass-hover disabled:opacity-60 text-alabaster transition-colors"
                >
                  {pdfLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {pdfLoading ? 'Generating PDF...' : 'Download Stamped PDF Brief'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  title="Print brief"
                  aria-label="Print brief"
                  className="inline-flex items-center justify-center p-1.5 rounded-lg bg-white hover:bg-linen text-regimental border border-border-institutional hover:border-brass transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
                </button>
              </div>
            </div>

            {pdfError && (
              <p role="alert" className="text-xs text-safety font-medium print:hidden">
                {pdfError}
              </p>
            )}

            {/* Plain-language Answer */}
            <p className="text-sm sm:text-base text-regimental leading-relaxed print:text-black">
              {response.answer}
            </p>

            {/* Numbered Next Steps */}
            {response.nextSteps?.length > 0 && (
              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-military print:text-black">
                  <ListChecks className="w-4 h-4 text-brass print:hidden" aria-hidden="true" />
                  <span>{t.nextStepsTitle}</span>
                </h3>
                <ol className="list-decimal pl-5 space-y-1.5 text-sm text-regimental print:text-black">
                  {response.nextSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {/* Required Documents Pill Tags (Checklist in Print) */}
            {response.documentsNeeded?.length > 0 && (
              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-military print:text-black">
                  <FileText className="w-4 h-4 text-brass print:hidden" aria-hidden="true" />
                  <span>{t.documentsNeededTitle}</span>
                </h3>
                <div className="flex flex-wrap gap-2 print:block print:space-y-1">
                  {response.documentsNeeded.map((doc, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-md text-xs bg-linen text-regimental border border-border-institutional print:block print:border-0 print:bg-transparent print:p-0 print:text-sm print:text-black"
                    >
                      <span className="hidden print:inline mr-2">☐</span>
                      {doc}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Official Source Links */}
            {response.citedSchemes?.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-border-institutional print:border-black">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-military print:text-black">
                  {t.officialSourcesTitle}
                </h3>
                <div className="flex flex-wrap gap-2.5 print:block print:space-y-1">
                  {response.citedSchemes.map((scheme, idx) => (
                    <a
                      key={scheme.id || idx}
                      href={scheme.officialSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-border-institutional hover:border-brass text-regimental transition-colors print:block print:border-0 print:p-0 print:text-black"
                    >
                      <span>{scheme.title}</span>
                      <span className="hidden print:inline font-mono text-xs">
                        {' '}— {scheme.officialSourceUrl}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-brass print:hidden" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Decision Traceability Drawer */}
            <div className="pt-2 border-t border-border-institutional print:hidden">
              <button
                type="button"
                aria-expanded={traceOpen}
                aria-controls="decision-trace-panel"
                onClick={() => setTraceOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-military hover:text-regimental transition-colors"
              >
                <Info className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
                <span>Why This Was Recommended (Decision Trace)</span>
                {traceOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>

              {traceOpen && (
                <div
                  id="decision-trace-panel"
                  className="mt-3 rounded-lg border border-border-institutional bg-white p-4 space-y-2 text-xs text-slate-military"
                >
                  <div>
                    <span className="font-semibold text-regimental">OPSEC &amp; PII Guardrail: </span>
                    <span>
                      Passed
                      {hasRedactedPii
                        ? ` (Redacted: ${response.safety.redactedFields.join(', ')})`
                        : ' (No sensitive PII detected)'}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-regimental">Applied Family Context: </span>
                    <span>
                      Branch: {userContext.branch || 'All'} | Status: {userContext.status || 'All'} | Category: {userContext.category || 'All'}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-regimental">Grounded Official Sources: </span>
                    <span>
                      {response.citedSchemes?.length > 0
                        ? response.citedSchemes
                            .map((s) => `${s.title} (${extractDomain(s.officialSourceUrl)})`)
                            .join('; ')
                        : 'General Zila Sainik Board guidance'}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-regimental">Response Mode: </span>
                    <span>
                      {response.source === 'gemini'
                        ? 'Live Gemini AI (gemini-2.5-flash)'
                        : 'Deterministic Offline Fallback'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Mandatory Disclaimer */}
            <p className="text-[11px] text-slate-military/85 pt-2 border-t border-border-institutional italic print:text-black print:border-black">
              {response.disclaimer || t.footerDisclaimer}
            </p>
          </article>
        )}
      </div>
    </section>
  );
}
