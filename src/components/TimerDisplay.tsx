'use client';

import React from 'react';

interface TimerDisplayProps {
  remainingTime: number;
  totalTime: number;
  isRunning: boolean;
}

export default function TimerDisplay({
  remainingTime,
  totalTime,
  isRunning
}: TimerDisplayProps) {
  const percentage = totalTime > 0 ? ((totalTime - remainingTime) / totalTime) * 100 : 0;

  if (!isRunning && remainingTime === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 text-center">
      <div className="mb-4">
        <div className="text-3xl font-bold text-gray-900 mb-2">
          {remainingTime}s
        </div>
        <div className="text-sm text-gray-600">
          {isRunning ? 'Time remaining' : 'Voting time'}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
        <div
          className={`h-3 rounded-full transition-all duration-1000 ease-linear ${
            remainingTime <= 3
              ? 'bg-red-500'
              : remainingTime <= 10
              ? 'bg-yellow-500'
              : 'bg-blue-500'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Status */}
      <div className={`text-sm font-medium ${
        remainingTime <= 3
          ? 'text-red-600'
          : remainingTime <= 10
          ? 'text-yellow-600'
          : 'text-blue-600'
      }`}>
        {isRunning ? (
          remainingTime <= 3 ? 'Time\'s almost up!' : 'Voting in progress...'
        ) : (
          'Waiting to start'
        )}
      </div>
    </div>
  );
}