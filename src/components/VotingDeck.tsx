'use client';

import React, { useState } from 'react';
import VotingCard from './VotingCard';
import StoryPointGuide from './StoryPointGuide';
import { SCORING_METHODS } from '@/types/scoring';
import { ScoringMethod } from '@/types/session';

interface VotingDeckProps {
  scoringMethod: ScoringMethod;
  selectedValue: string | number | null;
  onSelectValue: (value: string | number) => void;
  isDisabled: boolean;
}

export default function VotingDeck({
  scoringMethod,
  selectedValue,
  onSelectValue,
  isDisabled
}: VotingDeckProps) {
  const [showGuide, setShowGuide] = useState(false);
  const scoringConfig = SCORING_METHODS[scoringMethod];

  if (!scoringConfig) {
    return (
      <div className="text-center text-red-600">
        Unknown scoring method: {scoringMethod}
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-xl shadow-lg p-6 relative">
        <div className="flex items-center justify-center gap-2 mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Select your estimate
          </h3>
          <button
            onClick={() => setShowGuide(true)}
            className="text-gray-400 hover:text-blue-500 transition-colors"
            title="Story point guide"
            aria-label="Show story point guide"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

      <div className="flex flex-wrap gap-4 justify-center">
        {scoringConfig.values.map((scoringValue) => (
          <VotingCard
            key={scoringValue.value}
            value={scoringValue.value}
            displayValue={scoringValue.displayValue}
            isSelected={selectedValue === scoringValue.value}
            isDisabled={isDisabled}
            onClick={() => onSelectValue(scoringValue.value)}
          />
        ))}
      </div>

      {selectedValue !== null && !isDisabled && (
        <div className="mt-6 text-center">
          <div className="inline-flex items-center px-4 py-2 rounded-full text-base font-semibold bg-gradient-to-r from-blue-100 to-blue-200 text-blue-800 shadow-md">
            Selected: <strong className="ml-2 text-lg">{
              scoringConfig.values.find(v => v.value === selectedValue)?.displayValue
            }</strong>
          </div>
        </div>
      )}

      {/* Semi-transparent overlay when voting is disabled */}
      {isDisabled && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm rounded-xl flex items-center justify-center z-10">
          <div className="bg-yellow-50 border-2 border-yellow-400 rounded-xl shadow-xl p-6 max-w-md mx-4">
            <div className="flex items-center gap-3 mb-2">
              <svg className="w-8 h-8 text-yellow-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              </svg>
              <h4 className="text-lg font-bold text-yellow-900">Waiting to Start</h4>
            </div>
            <p className="text-yellow-800 text-center">
              The moderator will start the voting round shortly. Get ready to select your estimate!
            </p>
          </div>
        </div>
      )}
      </div>

      <StoryPointGuide
        isOpen={showGuide}
        onClose={() => setShowGuide(false)}
        scoringMethod={scoringMethod}
      />
    </>
  );
}