import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, FileCheck2, SlidersHorizontal } from 'lucide-react';

const BRANCHES = ['All', 'Army', 'Navy', 'Air Force'];
const STATUSES = ['All', 'Serving', 'Veteran', 'Veer Nari', 'Dependent'];
const CATEGORIES = [
  { value: 'All', label: 'All' },
  { value: 'education', label: 'Education' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'welfare', label: 'Welfare' },
];

/**
 * Left sidebar with family context selectors and quick deterministic eligibility checker.
 */
export default function ContextSidebar({
  t,
  userContext,
  onContextChange,
  schemes,
  eligibilityState,
  onCheckEligibility,
}) {
  const [selectedSchemeId, setSelectedSchemeId] = useState('');

  useEffect(() => {
    if (!selectedSchemeId && schemes.length > 0) {
      setSelectedSchemeId(schemes[0].id);
    }
  }, [schemes, selectedSchemeId]);

  const { result, loading, error } = eligibilityState;

  return (
    <aside
      aria-label={t.sidebarTitle}
      className="bg-linen border border-border-institutional rounded-xl p-5 space-y-6 h-fit"
    >
      <div className="flex items-center gap-2 border-b border-border-institutional pb-3">
        <SlidersHorizontal className="w-4 h-4 text-brass" aria-hidden="true" />
        <h2 className="font-serif text-2xl text-regimental">{t.sidebarTitle}</h2>
      </div>

      {/* Service Branch */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-military">
          {t.branchLabel}
        </legend>
        <div className="flex flex-wrap gap-2">
          {BRANCHES.map((branch) => {
            const active = userContext.branch === branch;
            return (
              <button
                key={branch}
                type="button"
                aria-pressed={active}
                onClick={() => onContextChange({ branch })}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-regimental text-alabaster border-regimental'
                    : 'bg-alabaster text-regimental border-border-institutional hover:border-brass'
                }`}
              >
                {branch}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Family Status */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-military">
          {t.statusLabel}
        </legend>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((status) => {
            const active = userContext.status === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => onContextChange({ status })}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-regimental text-alabaster border-regimental'
                    : 'bg-alabaster text-regimental border-border-institutional hover:border-brass'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Need Category */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-military">
          {t.categoryLabel}
        </legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t.categoryLabel}>
          {CATEGORIES.map((cat) => {
            const active = userContext.category === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                role="radio"
                aria-checked={active}
                aria-pressed={active}
                onClick={() => onContextChange({ category: cat.value })}
                className={`px-3 py-2 rounded-lg text-xs font-medium border text-left transition-colors ${
                  active
                    ? 'bg-brass text-alabaster border-brass'
                    : 'bg-alabaster text-regimental border-border-institutional hover:border-brass'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Quick Eligibility Checker */}
      <div className="border-t border-border-institutional pt-5 space-y-3">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-brass" aria-hidden="true" />
          <h3 className="font-serif text-xl text-regimental">{t.eligibilityTitle}</h3>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="eligibility-scheme-select"
            className="block text-xs font-medium text-slate-military"
          >
            {t.selectSchemeLabel}
          </label>
          <select
            id="eligibility-scheme-select"
            value={selectedSchemeId}
            onChange={(e) => setSelectedSchemeId(e.target.value)}
            className="w-full rounded-lg border border-border-institutional bg-alabaster px-3 py-2 text-xs text-regimental"
          >
            {schemes.map((scheme) => (
              <option key={scheme.id} value={scheme.id}>
                {scheme.title}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={loading || !selectedSchemeId}
          onClick={() => onCheckEligibility(selectedSchemeId)}
          className="hc-primary-btn w-full rounded-lg bg-brass hover:bg-brass-hover disabled:opacity-50 text-alabaster text-xs font-semibold py-2.5 px-4 transition-colors"
        >
          {loading ? t.checkingBtn : t.checkEligibilityBtn}
        </button>

        {error && (
          <p role="alert" className="text-xs text-safety font-medium">
            {error}
          </p>
        )}

        {result && (
          <div
            aria-live="polite"
            className="rounded-lg border border-border-institutional bg-alabaster p-3.5 space-y-2.5 text-xs"
          >
            <div className="flex items-center gap-2 font-semibold">
              {result.eligible ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span className="text-emerald-800">{t.eligiblePass}</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-safety shrink-0" aria-hidden="true" />
                  <span className="text-safety">{t.eligibleReview}</span>
                </>
              )}
            </div>

            {result.matchedCriteria?.length > 0 && (
              <div>
                <p className="font-semibold text-regimental mb-1">{t.matchedCriteria}:</p>
                <ul className="list-disc pl-4 space-y-0.5 text-slate-military">
                  {result.matchedCriteria.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.missingOrVerify?.length > 0 && (
              <div>
                <p className="font-semibold text-regimental mb-1">{t.verifyRequirements}:</p>
                <ul className="list-disc pl-4 space-y-0.5 text-slate-military">
                  {result.missingOrVerify.slice(0, 3).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.requiredDocuments?.length > 0 && (
              <div>
                <p className="font-semibold text-regimental mb-1">{t.requiredDocuments}:</p>
                <ul className="list-disc pl-4 space-y-0.5 text-slate-military">
                  {result.requiredDocuments.slice(0, 4).map((doc, idx) => (
                    <li key={idx}>{doc}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
