import React, { useState } from 'react';
import { Compass, Clock, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';

/**
 * Horizontal selector of curated Life-Event Action Playbooks that expands
 * into a sequenced, numbered roadmap with verified official portal links.
 */
export default function LifeEventPlaybooks({ playbooks, loading, error }) {
  const [selectedId, setSelectedId] = useState(null);

  const selectedPlaybook = playbooks.find((p) => p.id === selectedId) || null;

  const handleToggle = (id) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };

  return (
    <section aria-label="Life-Event Action Playbooks" className="space-y-5 pt-2">
      <div className="border-b border-border-institutional pb-4">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-brass" aria-hidden="true" />
          <h2 className="font-serif text-2xl sm:text-3xl text-regimental">
            Life-Event Action Playbooks
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-military mt-1">
          Select a family milestone to view a sequenced, verified step-by-step action roadmap.
        </p>
      </div>

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-28 rounded-xl border border-border-institutional bg-linen/70 animate-pulse"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <p role="alert" className="text-sm text-safety font-medium">
          {error}
        </p>
      )}

      {!loading && !error && playbooks.length > 0 && (
        <>
          <div
            role="group"
            aria-label="Choose a life-event playbook"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {playbooks.map((playbook) => {
              const isSelected = selectedId === playbook.id;
              return (
                <button
                  key={playbook.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleToggle(playbook.id)}
                  className={`text-left rounded-xl p-4 bg-linen transition-all flex flex-col justify-between gap-3 border-2 ${
                    isSelected
                      ? 'border-brass shadow-sm'
                      : 'border-border-institutional hover:border-brass/60'
                  }`}
                >
                  <div className="space-y-1.5">
                    <h3 className="font-serif text-xl text-regimental leading-snug">
                      {playbook.title}
                    </h3>
                    <p className="text-xs text-slate-military line-clamp-2">
                      {playbook.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs font-semibold text-brass-hover pt-1">
                    <span>{playbook.steps.length} Sequenced Steps</span>
                    {isSelected ? (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div aria-live="polite">
            {selectedPlaybook && (
              <article className="bg-white border-2 border-brass rounded-xl p-5 sm:p-6 space-y-5 shadow-sm">
                <div className="border-b border-border-institutional pb-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brass-hover">
                    Situation-to-Action Roadmap
                  </span>
                  <h3 className="font-serif text-2xl text-regimental mt-0.5">
                    {selectedPlaybook.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-military mt-1">
                    {selectedPlaybook.description}
                  </p>
                </div>

                <ol className="space-y-4">
                  {selectedPlaybook.steps.map((step) => (
                    <li
                      key={step.stepOrder}
                      className="rounded-lg border border-border-institutional bg-alabaster p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          aria-hidden="true"
                          className="w-7 h-7 rounded-full bg-regimental text-alabaster text-xs font-bold flex items-center justify-center shrink-0 mt-0.5"
                        >
                          {step.stepOrder}
                        </span>
                        <div className="space-y-1.5">
                          <h4 className="text-sm sm:text-base font-semibold text-regimental">
                            {step.title}
                          </h4>
                          <p className="text-xs sm:text-sm text-slate-military leading-relaxed">
                            {step.actionSummary}
                          </p>
                          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brass-hover">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{step.estimatedTimeline}</span>
                          </div>
                        </div>
                      </div>

                      <a
                        href={step.officialSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-border-institutional hover:border-brass text-regimental shrink-0 self-start"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="w-3.5 h-3.5 text-brass" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ol>
              </article>
            )}
          </div>
        </>
      )}
    </section>
  );
}
