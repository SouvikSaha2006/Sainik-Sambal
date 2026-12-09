import React, { useState, useMemo } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import SchemeCard from './directory/SchemeCard.jsx';
import SchemeDetailsModal from './directory/SchemeDetailsModal.jsx';

/**
 * Checks if a scheme matches the active user context filters and search query.
 * @param {object} scheme - Welfare scheme object.
 * @param {object} userContext - `{ branch, status, category }`.
 * @param {string} query - Lowercased search query string.
 * @returns {boolean} True if scheme matches all filters.
 */
function matchesSchemeFilters(scheme, userContext, query) {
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

  if (userContext.status !== 'All' && !scheme.eligibleStatuses.includes(userContext.status)) {
    return false;
  }

  if (!query) return true;

  const haystack = `${scheme.title} ${scheme.summary} ${scheme.category}`.toLowerCase();
  return haystack.includes(query);
}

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

  const filteredSchemes = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return schemes.filter((scheme) => matchesSchemeFilters(scheme, userContext, query));
  }, [schemes, userContext, searchTerm]);

  return (
    <section aria-label={t.directoryTitle} className="space-y-5 pt-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border-institutional pb-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl text-regimental">{t.directoryTitle}</h2>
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
          {filteredSchemes.map((scheme) => (
            <SchemeCard
              key={scheme.id}
              t={t}
              scheme={scheme}
              checkedDocs={checkedDocs}
              onSelectScheme={setActiveScheme}
            />
          ))}
        </div>
      )}

      {activeScheme && (
        <SchemeDetailsModal
          t={t}
          scheme={activeScheme}
          onClose={() => setActiveScheme(null)}
        />
      )}
    </section>
  );
}
