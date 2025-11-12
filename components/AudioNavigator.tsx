
import React, { useEffect } from 'react';
import { AnalysisResult } from '../types';
import { BackIcon } from './icons/BackIcon';
import { NextIcon } from './icons/NextIcon';
import { PlayIcon } from './icons/PlayIcon';
import { PauseIcon } from './icons/PauseIcon';

interface AudioNavigatorProps {
  analysisResult: AnalysisResult;
  imageUrl: string;
  currentStep: number;
  isPlaying: boolean;
  onNext: () => void;
  onBack: () => void;
  onPlayPause: () => void;
  onReset: () => void;
}

export const AudioNavigator: React.FC<AudioNavigatorProps> = ({
  analysisResult,
  imageUrl,
  currentStep,
  isPlaying,
  onNext,
  onBack,
  onPlayPause,
  onReset,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        onNext();
      } else if (e.key === 'ArrowLeft') {
        onBack();
      } else if (e.key === ' ') {
        e.preventDefault();
        onPlayPause();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onNext, onBack, onPlayPause]);

  const { summary, narrationSteps } = analysisResult;
  const totalSteps = narrationSteps.length;

  return (
    <div className="flex flex-col lg:flex-row h-full w-full bg-gray-900 overflow-hidden">
      <div className="w-full lg:w-1/2 p-4 sm:p-6 md:p-8 flex items-center justify-center bg-black/20">
        <img
          src={imageUrl}
          alt="Uploaded visual for analysis"
          className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
        />
      </div>
      <div className="w-full lg:w-1/2 p-4 sm:p-6 md:p-8 flex flex-col justify-between">
        <div className="flex-grow overflow-y-auto">
          <h2 className="text-xl sm:text-2xl font-bold text-indigo-400 mb-2">Summary</h2>
          <p className="text-gray-300 mb-6 text-base sm:text-lg">{summary}</p>
          
          <div className="bg-gray-800/50 p-4 sm:p-6 rounded-lg shadow-inner">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg sm:text-xl font-bold text-gray-100">Walkthrough</h3>
              <span className="text-sm font-medium text-gray-400" aria-live="polite">
                Step {currentStep + 1} of {totalSteps}
              </span>
            </div>
            <div className="min-h-[120px] sm:min-h-[160px] text-gray-200 text-lg sm:text-xl leading-relaxed" aria-live="polite">
              {narrationSteps[currentStep]}
            </div>
          </div>
        </div>
        
        <div className="mt-6 flex-shrink-0">
          <div className="flex items-center justify-center space-x-4">
            <button
              onClick={onBack}
              disabled={currentStep === 0}
              aria-label="Previous Step"
              className="p-3 bg-gray-700 rounded-full text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:ring-indigo-500 transition-all"
            >
              <BackIcon className="w-7 h-7" />
            </button>
            <button
              onClick={onPlayPause}
              aria-label={isPlaying ? 'Pause Narration' : 'Play Narration'}
              className="p-4 bg-indigo-600 rounded-full text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:ring-indigo-500 transition-all transform hover:scale-105"
            >
              {isPlaying ? <PauseIcon className="w-9 h-9" /> : <PlayIcon className="w-9 h-9" />}
            </button>
            <button
              onClick={onNext}
              disabled={currentStep === totalSteps - 1}
              aria-label="Next Step"
              className="p-3 bg-gray-700 rounded-full text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:ring-indigo-500 transition-all"
            >
              <NextIcon className="w-7 h-7" />
            </button>
          </div>
          <button
              onClick={onReset}
              className="w-full mt-6 text-center text-gray-400 hover:text-indigo-400 transition-colors text-sm"
          >
            Analyze another image
          </button>
        </div>
      </div>
    </div>
  );
};
