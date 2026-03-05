'use client';

import React from 'react';
import { SCORING_METHODS } from '@/types/scoring';
import { ScoringMethod } from '@/types/session';

interface StoryPointGuideProps {
  isOpen: boolean;
  onClose: () => void;
  scoringMethod: ScoringMethod;
}

export default function StoryPointGuide({ isOpen, onClose, scoringMethod }: StoryPointGuideProps) {
  if (!isOpen) return null;

  const scoringConfig = SCORING_METHODS[scoringMethod];

  if (!scoringConfig) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Story Point Guide</h2>
            <p className="text-sm text-gray-600 mt-1">{scoringConfig.name} - {scoringConfig.description}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close guide"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="space-y-4">
            {scoringConfig.values.map((value) => (
              <div key={value.value} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start gap-4">
                  {/* Story Point Value */}
                  <div className="flex-shrink-0">
                    <div className="w-12 h-16 rounded-lg border-2 border-blue-500 bg-blue-50 flex items-center justify-center font-bold text-lg text-blue-700">
                      {value.displayValue}
                    </div>
                  </div>

                  {/* Description and Examples */}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-3">
                      {value.description || `Story Point ${value.displayValue}`}
                    </h3>

                    {value.examples && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Object.entries(value.examples).map(([discipline, examples]) => {
                          if (!examples || examples.length === 0) return null;

                          const disciplineLabels: Record<string, string> = {
                            frontend: '🎨 Frontend',
                            backend: '⚙️ Backend',
                            dataEngineering: '📊 Data Engineering',
                            devOps: '🚀 DevOps',
                            qa: '🧪 QA/Testing',
                            general: '📝 General'
                          };

                          return (
                            <div key={discipline} className="bg-gray-50 rounded-lg p-3">
                              <h4 className="font-medium text-gray-800 text-sm mb-2">
                                {disciplineLabels[discipline] || discipline}
                              </h4>
                              <ul className="space-y-1">
                                {examples.map((example, index) => (
                                  <li key={index} className="text-xs text-gray-600 leading-relaxed">
                                    • {example}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Footer tips */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-medium text-blue-900 mb-2">💡 Tips for Story Point Estimation</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Story points represent relative effort, not time</li>
              <li>• Compare tasks to previously estimated stories</li>
              <li>• Consider complexity, risk, and unknowns</li>
              <li>• Use &quot;?&quot; when you need more information</li>
              <li>• Large stories (13+) should often be broken down</li>
            </ul>
          </div>
        </div>

        {/* Close Button */}
        <div className="p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            Got it!
          </button>
        </div>
      </div>
    </div>
  );
}