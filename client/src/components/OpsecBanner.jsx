import React from 'react';
import { ShieldAlert } from 'lucide-react';

/**
 * Slim operational security awareness banner displayed beneath the main header.
 */
export default function OpsecBanner({ message }) {
  return (
    <div
      role="region"
      aria-label="Operational security notice"
      className="no-print hc-opsec bg-safety text-alabaster border-b border-black/15"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-center">
        <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
    </div>
  );
}
