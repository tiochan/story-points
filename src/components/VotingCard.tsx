'use client';

import React from 'react';

interface VotingCardProps {
  value: string | number;
  displayValue: string;
  isSelected: boolean;
  isDisabled: boolean;
  onClick: () => void;
}

export default function VotingCard({
  value,
  displayValue,
  isSelected,
  isDisabled,
  onClick
}: VotingCardProps) {
  return (
    <button
      onClick={onClick}
      disabled={isDisabled}
      className={`
        relative w-24 h-32 rounded-xl border-[3px] transition-all duration-200
        flex items-center justify-center font-bold text-2xl
        hover:scale-110 focus:outline-none focus:ring-4 focus:ring-blue-500 focus:ring-offset-2
        ${
          isSelected
            ? 'border-blue-600 bg-gradient-to-br from-blue-50 to-blue-100 text-blue-700 shadow-2xl scale-110 ring-4 ring-blue-300 ring-opacity-50'
            : 'border-gray-300 bg-white text-gray-800 hover:border-blue-400 hover:shadow-xl hover:bg-gray-50'
        }
        ${
          isDisabled
            ? 'opacity-50 cursor-not-allowed hover:scale-100 hover:shadow-none'
            : 'cursor-pointer active:scale-95'
        }
      `}
    >
      <span className={`${displayValue === '?' ? 'text-4xl' : ''}`}>
        {displayValue}
      </span>

      {/* Selection indicator */}
      {isSelected && (
        <div className="absolute -top-3 -right-3 w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </div>
      )}
    </button>
  );
}