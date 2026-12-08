import React from 'react';
import { ShieldCheck, Contrast } from 'lucide-react';
import { LANGUAGES } from '../i18n/translations.js';

/**
 * Top institutional header with brand crest, language switcher, and WCAG High Contrast toggle.
 */
export default function Header({
  t,
  language,
  onLanguageChange,
  highContrast,
  onToggleHighContrast,
}) {
  return (
    <header className="hc-header bg-regimental text-alabaster border-b border-brass/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className="w-11 h-11 rounded-lg bg-brass/20 border border-brass/60 flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <ShieldCheck className="w-6 h-6 text-brass" />
          </div>
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl tracking-wide leading-tight text-alabaster">
              {t.brandTitle}
            </h1>
            <p className="text-xs sm:text-sm text-alabaster/80 tracking-wide">
              {t.brandSubtitle}
            </p>
          </div>
        </div>

        <nav
          aria-label="Language and accessibility controls"
          className="flex flex-wrap items-center gap-3"
        >
          <div
            role="group"
            aria-label="Select language"
            className="inline-flex rounded-md border border-alabaster/25 bg-regimental/60 p-0.5"
          >
            {LANGUAGES.map((lang) => {
              const active = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onLanguageChange(lang.code)}
                  aria-pressed={active}
                  aria-label={`Switch language to ${lang.fullName}`}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors ${
                    active
                      ? 'bg-brass text-alabaster'
                      : 'text-alabaster/80 hover:text-alabaster hover:bg-alabaster/10'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleHighContrast}
            aria-pressed={highContrast}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              highContrast
                ? 'bg-alabaster text-regimental border-alabaster'
                : 'border-alabaster/30 text-alabaster hover:bg-alabaster/10'
            }`}
          >
            <Contrast className="w-4 h-4" aria-hidden="true" />
            <span>{t.highContrast}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
