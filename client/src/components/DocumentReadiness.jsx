import React from 'react';
import { ShieldCheck, RotateCcw, FileCheck } from 'lucide-react';
import {
  CORE_DOCUMENTS,
  calculateReadinessScore,
} from '../utils/readinessUtils.js';

/**
 * Zero-Upload Document Readiness Tracker stored strictly in localStorage.
 * Displays an accessible readiness progress bar and interactive core checklist.
 */
export default function DocumentReadiness({
  checkedDocs,
  onToggleDoc,
  onResetDocs,
}) {
  const { percentage, completedCount, totalCount } = calculateReadinessScore(checkedDocs);

  return (
    <section
      aria-label="Zero-Upload Document Readiness Tracker"
      className="bg-linen border border-border-institutional rounded-xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-institutional pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-brass" aria-hidden="true" />
            <h2 className="font-serif text-2xl sm:text-3xl text-regimental">
              Document Readiness Tracker
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-alabaster text-regimental border border-brass/40">
            <ShieldCheck className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
            Stored locally on your device — never uploaded.
          </span>
        </div>

        <button
          type="button"
          onClick={onResetDocs}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-alabaster hover:bg-white text-regimental border border-border-institutional hover:border-brass transition-colors self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
          <span>Reset Checklist</span>
        </button>
      </div>

      {/* Accessible Readiness Score Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-regimental">
          <span>
            Readiness Score: <span className="text-brass-hover">{percentage}%</span>
          </span>
          <span className="text-slate-military">
            {completedCount} of {totalCount} Core Documents Ready
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Document readiness percentage"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          className="w-full h-3 rounded-full bg-alabaster border border-border-institutional overflow-hidden"
        >
          <div
            className="h-full bg-brass transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Core Military-Family Document Checklist */}
      <fieldset className="space-y-2">
        <legend className="sr-only">Core military family documents checklist</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CORE_DOCUMENTS.map((docName) => {
            const checked = Boolean(checkedDocs[docName]);
            const inputId = `doc-check-${docName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

            return (
              <label
                key={docName}
                htmlFor={inputId}
                className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                  checked
                    ? 'bg-white border-brass text-regimental font-medium'
                    : 'bg-alabaster border-border-institutional text-regimental hover:border-brass/60'
                }`}
              >
                <input
                  id={inputId}
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleDoc(docName)}
                  className="w-4 h-4 accent-[#9A7B3E] rounded cursor-pointer shrink-0"
                />
                <span className="text-xs sm:text-sm select-none">{docName}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}
