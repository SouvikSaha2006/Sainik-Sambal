import React from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';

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
 * Collapsible Decision Traceability Drawer showing OPSEC/PII status,
 * applied family context, grounded official sources, and AI response mode.
 */
export default function DecisionTraceDrawer({
  traceOpen,
  onToggle,
  response,
  userContext,
  hasRedactedPii,
}) {
  const groundedSourcesText =
    response.citedSchemes?.length > 0
      ? response.citedSchemes
          .map((s) => `${s.title} (${extractDomain(s.officialSourceUrl)})`)
          .join('; ')
      : 'General Zila Sainik Board guidance';

  return (
    <div className="pt-2 border-t border-border-institutional print:hidden">
      <button
        type="button"
        aria-expanded={traceOpen}
        aria-controls="decision-trace-panel"
        onClick={onToggle}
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
              Branch: {userContext.branch || 'All'} | Status: {userContext.status || 'All'} |{' '}
              Category: {userContext.category || 'All'}
            </span>
          </div>
          <div>
            <span className="font-semibold text-regimental">Grounded Official Sources: </span>
            <span>{groundedSourcesText}</span>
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
  );
}
