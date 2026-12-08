import React, { useState, useMemo, useEffect } from 'react';
import { Search, ExternalLink, BookOpen, X, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { evaluateSchemeReadiness } from '../utils/readinessUtils.js';

/**
 * Filterable 3-column directory of verified Armed Forces family welfare schemes
 * with an accessible modal for application steps and required documents.
 */
export default function SchemeDirectory({
  t,
  schemes,
  loading,
  userContext,
  checkedDocs = {},
  onResetFilters,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeScheme, setActiveScheme] = useState(null);

  useEffect(() => {
    if (!activeScheme) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveScheme(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeScheme]);

  const filteredSchemes = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return schemes.filter((scheme) => {
      if (userContext.category !== 'All' && scheme.category !== userContext.category) {
        return false;
      }

      if (
        userContext.branch !== 'All' &&
        !scheme.eligibleBranches.includes('All') &&
        !scheme.eligibleBranches.includes(userContext.branch)
      ) {
        return false;
      }

      if (
        userContext.status !== 'All' &&
        !scheme.eligibleStatuses.includes(userContext.status)
      ) {
        return false;
      }

      if (!query) return true;

      const haystack = `${scheme.title} ${scheme.summary} ${scheme.category}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [schemes, userContext, searchTerm]);

  return (
    <section aria-label={t.directoryTitle} className="space-y-5 pt-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border-institutional pb-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-regimental">
            {t.directoryTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-military mt-1">{t.directorySubtitle}</p>
        </div>

        <div className="relative w-full md:w-80">
          <label htmlFor="scheme-search-input" className="sr-only">
            {t.searchPlaceholder}
          </label>
          <Search
            className="w-4 h-4 text-slate-military/70 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="scheme-search-input"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-lg border border-border-institutional bg-white pl-9 pr-3 py-2 text-xs sm:text-sm text-regimental"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-56 rounded-xl border border-border-institutional bg-linen/60 animate-pulse"
            />
          ))}
        </div>
      ) : filteredSchemes.length === 0 ? (
        <div className="rounded-xl border border-border-institutional bg-linen p-8 text-center space-y-3">
          <p className="text-sm text-regimental">{t.noSchemesFound}</p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              onResetFilters();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-regimental text-alabaster text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.resetFilters}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSchemes.map((scheme) => {
            const readiness = evaluateSchemeReadiness(scheme.requiredDocuments, checkedDocs);

            return (
              <article
                key={scheme.id}
                className="bg-white border border-border-institutional rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-brass transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-linen text-brass-hover border border-border-institutional">
                      {scheme.category}
                    </span>
                    <span className="text-[11px] text-slate-military">
                      {scheme.eligibleBranches.includes('All')
                        ? 'All Forces'
                        : scheme.eligibleBranches.join(' / ')}
                    </span>
                  </div>

                  <h3 className="font-serif text-xl text-regimental leading-snug">
                    {scheme.title}
                  </h3>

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
                    onClick={() => setActiveScheme(scheme)}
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
          })}
        </div>
      )}

      {/* Scheme Details Modal */}
      {activeScheme && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-scheme-title"
          className="fixed inset-0 z-50 bg-regimental/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveScheme(null)}
        >
          <div
            className="bg-alabaster border border-border-institutional rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-border-institutional pb-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-brass-hover">
                  {activeScheme.category} • Verified {activeScheme.lastVerified}
                </span>
                <h3 id="modal-scheme-title" className="font-serif text-2xl text-regimental mt-0.5">
                  {activeScheme.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label={t.closeModal}
                onClick={() => setActiveScheme(null)}
                className="p-1.5 rounded-lg border border-border-institutional hover:bg-linen text-regimental"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm text-regimental leading-relaxed">{activeScheme.summary}</p>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-military">
                Eligibility Criteria
              </h4>
              <ul className="list-disc pl-5 space-y-1 text-sm text-regimental">
                {activeScheme.eligibilityCriteria.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-military">
                {t.requiredDocuments}
              </h4>
              <ul className="list-disc pl-5 space-y-1 text-sm text-regimental">
                {activeScheme.requiredDocuments.map((doc, idx) => (
                  <li key={idx}>{doc}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-military">
                Application Steps
              </h4>
              <ol className="list-decimal pl-5 space-y-1 text-sm text-regimental">
                {activeScheme.applicationSteps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border-institutional">
              <span className="text-xs text-slate-military">{activeScheme.officialSourceName}</span>
              <a
                href={activeScheme.officialSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hc-primary-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brass hover:bg-brass-hover text-alabaster text-xs font-semibold"
              >
                <span>{t.officialPortalLink}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
