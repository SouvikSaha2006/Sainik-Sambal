import React from 'react';
import { Shield } from 'lucide-react';

/**
 * Institutional footer reiterating civilian scope and official disclaimer.
 */
export default function Footer({ t }) {
  return (
    <footer className="bg-regimental text-alabaster/90 border-t border-brass/30 mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-2 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="inline-flex items-center justify-center sm:justify-start gap-2 font-medium text-sm text-alabaster">
            <Shield className="w-4 h-4 text-brass" aria-hidden="true" />
            <span>{t.footerScope}</span>
          </div>
          <span className="text-xs text-alabaster/70">
            PromptWars HackAegis • Civilian Welfare Guidance
          </span>
        </div>
        <p className="text-xs text-alabaster/75 leading-relaxed">{t.footerDisclaimer}</p>
      </div>
    </footer>
  );
}
