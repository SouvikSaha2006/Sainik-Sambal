import React from 'react';
import {
  BadgeCheck,
  Lock,
  ExternalLink,
  FileText,
  ListChecks,
  Printer,
  FileDown,
  Loader2,
} from 'lucide-react';
import DecisionTraceDrawer from './DecisionTraceDrawer.jsx';

/**
 * Renders the top action bar with verification badges, PII notice, and PDF/Print buttons.
 */
function BriefActionHeader({
  t,
  response,
  hasRedactedPii,
  pdfLoading,
  onDownloadPdf,
  onPrint,
}) {
  return (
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
          onClick={onDownloadPdf}
          className="hc-primary-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brass hover:bg-brass-hover disabled:opacity-60 text-alabaster transition-colors"
        >
          {pdfLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{pdfLoading ? 'Generating PDF...' : 'Download Stamped PDF Brief'}</span>
        </button>

        <button
          type="button"
          onClick={onPrint}
          title="Print brief"
          aria-label="Print brief"
          className="inline-flex items-center justify-center p-1.5 rounded-lg bg-white hover:bg-linen text-regimental border border-border-institutional hover:border-brass transition-colors"
        >
          <Printer className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/**
 * Renders the printable AI guidance brief card including next steps,
 * document tags, official links, decision trace, and mandatory disclaimer.
 */
export default function AssistantResponseCard({
  t,
  response,
  userContext,
  hasRedactedPii,
  traceOpen,
  onToggleTrace,
  pdfLoading,
  pdfError,
  onDownloadPdf,
  onPrint,
}) {
  return (
    <article className="printable-brief rounded-xl border border-border-institutional bg-alabaster p-5 space-y-4 print:bg-white print:border-black print:p-6">
      {/* Print-Only Official Brief Header */}
      <div className="hidden print:block border-b-2 border-black pb-3 mb-4">
        <h1 className="font-serif text-2xl font-bold text-black">
          SAINIK SAMBAL — Civilian Family Welfare Action Brief
        </h1>
        <p className="text-xs text-black mt-1">
          Context: Branch ({userContext.branch || 'All'}) • Status ({userContext.status || 'All'}) •
          Category ({userContext.category || 'All'})
        </p>
      </div>

      <BriefActionHeader
        t={t}
        response={response}
        hasRedactedPii={hasRedactedPii}
        pdfLoading={pdfLoading}
        onDownloadPdf={onDownloadPdf}
        onPrint={onPrint}
      />

      {pdfError && (
        <p role="alert" className="text-xs text-safety font-medium print:hidden">
          {pdfError}
        </p>
      )}

      <p className="text-sm sm:text-base text-regimental leading-relaxed print:text-black">
        {response.answer}
      </p>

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
                  {' '}
                  — {scheme.officialSourceUrl}
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-brass print:hidden" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      )}

      <DecisionTraceDrawer
        traceOpen={traceOpen}
        onToggle={onToggleTrace}
        response={response}
        userContext={userContext}
        hasRedactedPii={hasRedactedPii}
      />

      <p className="text-[11px] text-slate-military/85 pt-2 border-t border-border-institutional italic print:text-black print:border-black">
        {response.disclaimer || t.footerDisclaimer}
      </p>
    </article>
  );
}
