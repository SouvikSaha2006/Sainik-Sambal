import React, { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';

/**
 * Accessible modal displaying full eligibility criteria, required documents,
 * application steps, and official portal link for a selected welfare scheme.
 */
export default function SchemeDetailsModal({ t, scheme, onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-scheme-title"
      className="fixed inset-0 z-50 bg-regimental/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-alabaster border border-border-institutional rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border-institutional pb-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-brass-hover">
              {scheme.category} • Verified {scheme.lastVerified}
            </span>
            <h3 id="modal-scheme-title" className="font-serif text-2xl text-regimental mt-0.5">
              {scheme.title}
            </h3>
          </div>
          <button
            type="button"
            aria-label={t.closeModal}
            onClick={onClose}
            className="p-1.5 rounded-lg border border-border-institutional hover:bg-linen text-regimental"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm text-regimental leading-relaxed">{scheme.summary}</p>

        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-military">
            Eligibility Criteria
          </h4>
          <ul className="list-disc pl-5 space-y-1 text-sm text-regimental">
            {scheme.eligibilityCriteria.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-military">
            {t.requiredDocuments}
          </h4>
          <ul className="list-disc pl-5 space-y-1 text-sm text-regimental">
            {scheme.requiredDocuments.map((doc, idx) => (
              <li key={idx}>{doc}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-military">
            Application Steps
          </h4>
          <ol className="list-decimal pl-5 space-y-1 text-sm text-regimental">
            {scheme.applicationSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border-institutional">
          <span className="text-xs text-slate-military">{scheme.officialSourceName}</span>
          <a
            href={scheme.officialSourceUrl}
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
  );
}
