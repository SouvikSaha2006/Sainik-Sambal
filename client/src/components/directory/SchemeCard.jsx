import React from 'react';
import { ExternalLink, BookOpen, CheckCircle2, AlertTriangle } from 'lucide-react';
import { evaluateSchemeReadiness } from '../../utils/readinessUtils.js';

/**
 * Single welfare scheme card displaying category, branch, summary,
 * local document readiness badge, and action links.
 */
export default function SchemeCard({ t, scheme, checkedDocs, onSelectScheme }) {
  const readiness = evaluateSchemeReadiness(scheme.requiredDocuments, checkedDocs);
  const branchLabel = scheme.eligibleBranches.includes('All')
    ? 'All Forces'
    : scheme.eligibleBranches.join(' / ');

  return (
    <article className="bg-white border border-border-institutional rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-brass transition-colors">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-linen text-brass-hover border border-border-institutional">
            {scheme.category}
          </span>
          <span className="text-[11px] text-slate-military">{branchLabel}</span>
        </div>

        <h3 className="font-serif text-xl text-regimental leading-snug">{scheme.title}</h3>

        <p className="text-xs sm:text-sm text-slate-military leading-relaxed line-clamp-3">
          {scheme.summary}
        </p>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {readiness.isReady ? (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
              title="All matched core documents are ready"
            >
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              Ready to Apply
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-brass/15 text-brass-hover border border-brass/35"
              title={`Missing: ${readiness.missingDocs.join(', ')}`}
              aria-label={`${readiness.missingDocs.length} Core Docs Missing: ${readiness.missingDocs.join(', ')}`}
            >
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              {readiness.missingDocs.length} Core Docs Missing
            </span>
          )}

          {scheme.eligibleStatuses.map((status) => (
            <span
              key={status}
              className="px-2 py-0.5 rounded text-[11px] bg-alabaster text-slate-military border border-border-institutional"
            >
              {status}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-border-institutional">
        <button
          type="button"
          onClick={() => onSelectScheme(scheme)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-regimental hover:text-brass transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
          <span>{t.viewDetailsBtn}</span>
        </button>

        <a
          href={scheme.officialSourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-brass-hover hover:underline"
        >
          <span>{t.officialPortalLink}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
