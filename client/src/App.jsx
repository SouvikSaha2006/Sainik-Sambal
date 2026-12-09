import React, { useState, useCallback } from 'react';
import Header from './components/Header.jsx';
import OpsecBanner from './components/OpsecBanner.jsx';
import ContextSidebar from './components/ContextSidebar.jsx';
import AssistantPanel from './components/AssistantPanel.jsx';
import LifeEventPlaybooks from './components/LifeEventPlaybooks.jsx';
import DocumentReadiness from './components/DocumentReadiness.jsx';
import SchemeDirectory from './components/SchemeDirectory.jsx';
import Footer from './components/Footer.jsx';
import { getTranslations } from './i18n/translations.js';
import { DEFAULT_LANGUAGE, INITIAL_CONTEXT } from './utils/constants.js';
import {
  useSchemes,
  useAssistant,
  useEligibility,
  usePlaybooks,
  usePersistedCheckedDocs,
} from './hooks/useWelfareApp.js';

/**
 * Root application component for SAINIK SAMBAL.
 */
export default function App() {
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
  const [highContrast, setHighContrast] = useState(false);
  const [userContext, setUserContext] = useState(INITIAL_CONTEXT);
  const { checkedDocs, toggleDoc, resetDocs } = usePersistedCheckedDocs();

  const t = getTranslations(language);
  const { schemes, loading: schemesLoading } = useSchemes();
  const { playbooks, loading: playbooksLoading, error: playbooksError } = usePlaybooks();
  const assistantState = useAssistant();
  const eligibilityState = useEligibility();

  const handleContextChange = useCallback((patch) => {
    setUserContext((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setUserContext(INITIAL_CONTEXT);
  }, []);

  const handleAsk = useCallback(
    (query) => assistantState.ask({ query, userContext, language }),
    [assistantState, userContext, language],
  );

  const handleCheckEligibility = useCallback(
    (schemeId) => eligibilityState.verify({ schemeId, userContext }),
    [eligibilityState, userContext],
  );

  return (
    <div
      className={`min-h-screen flex flex-col bg-alabaster text-regimental ${highContrast ? 'high-contrast' : ''}`}
    >
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      <Header
        t={t}
        language={language}
        onLanguageChange={setLanguage}
        highContrast={highContrast}
        onToggleHighContrast={() => setHighContrast((prev) => !prev)}
      />

      <OpsecBanner message={t.opsecBanner} />

      <main
        id="main-content"
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 print:hidden">
            <ContextSidebar
              t={t}
              userContext={userContext}
              onContextChange={handleContextChange}
              schemes={schemes}
              eligibilityState={eligibilityState}
              onCheckEligibility={handleCheckEligibility}
            />
          </div>

          <div className="lg:col-span-8 print:col-span-12">
            <AssistantPanel
              t={t}
              assistantState={assistantState}
              userContext={userContext}
              language={language}
              onAsk={handleAsk}
            />
          </div>
        </div>

        <div className="print:hidden space-y-10">
          <LifeEventPlaybooks
            playbooks={playbooks}
            loading={playbooksLoading}
            error={playbooksError}
          />

          <DocumentReadiness
            checkedDocs={checkedDocs}
            onToggleDoc={toggleDoc}
            onResetDocs={resetDocs}
          />

          <SchemeDirectory
            t={t}
            schemes={schemes}
            loading={schemesLoading}
            userContext={userContext}
            checkedDocs={checkedDocs}
            onResetFilters={handleResetFilters}
          />
        </div>
      </main>

      <Footer t={t} />
    </div>
  );
}
