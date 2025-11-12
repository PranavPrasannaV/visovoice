
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { AnalysisResult } from './types';
import { ImageUploader } from './components/ImageUploader';
import { AudioNavigator } from './components/AudioNavigator';
import { analyzeImage, generateAudio } from './services/geminiService';
import { decode, decodeAudioData } from './utils/audioUtils';

type AppState = 'idle' | 'loading' | 'analyzed' | 'error';

// Singleton AudioContext for performance
const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
const audioContext = new AudioContext({ sampleRate: 24000 });

export default function App() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [error, setError] = useState<string | null>(null);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [audioClips, setAudioClips] = useState<AudioBuffer[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const stopCurrentAudio = useCallback(() => {
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current.disconnect();
      audioSourceRef.current = null;
    }
    setIsPlaying(false);
  }, []);
  
  const playCurrentAudio = useCallback(() => {
    if (audioClips[currentStep]) {
      stopCurrentAudio();
      
      const source = audioContext.createBufferSource();
      source.buffer = audioClips[currentStep];
      source.connect(audioContext.destination);
      source.onended = () => {
        setIsPlaying(false);
        audioSourceRef.current = null;
      };
      source.start(0);
      audioSourceRef.current = source;
      setIsPlaying(true);
    }
  }, [audioClips, currentStep, stopCurrentAudio]);

  const handleImageUpload = useCallback(async (file: File) => {
    stopCurrentAudio();
    setAppState('loading');
    setImageFile(file);
    setImageUrl(URL.createObjectURL(file));
    setAnalysisResult(null);
    setAudioClips([]);
    setCurrentStep(0);
    setError(null);

    try {
      const result = await analyzeImage(file);
      setAnalysisResult(result);

      // Generate all audio clips in parallel for speed
      const audioPromises = result.narrationSteps.map(step => generateAudio(step));
      const base64AudioClips = await Promise.all(audioPromises);
      
      const decodedClips = await Promise.all(
        base64AudioClips.map(clip => decodeAudioData(decode(clip), audioContext, 24000, 1))
      );

      setAudioClips(decodedClips);
      setAppState('analyzed');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      setAppState('error');
    }
  }, [stopCurrentAudio]);

  const resetState = useCallback(() => {
    stopCurrentAudio();
    setAppState('idle');
    setError(null);
    setImageFile(null);
    setImageUrl(null);
    setAnalysisResult(null);
    setAudioClips([]);
    setCurrentStep(0);
  }, [stopCurrentAudio]);

  const handleNext = () => {
    if (analysisResult && currentStep < analysisResult.narrationSteps.length - 1) {
      stopCurrentAudio();
      setCurrentStep(prev => prev + 1);
    }
  };
  
  const handleBack = () => {
    if (currentStep > 0) {
      stopCurrentAudio();
      setCurrentStep(prev => prev - 1);
    }
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      stopCurrentAudio();
    } else {
      playCurrentAudio();
    }
  };

  // Autoplay when step changes
  useEffect(() => {
      if(appState === 'analyzed' && audioClips.length > 0) {
          playCurrentAudio();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, appState, audioClips]);


  const renderContent = () => {
    switch (appState) {
      case 'analyzed':
        return analysisResult && imageUrl && (
          <AudioNavigator
            analysisResult={analysisResult}
            imageUrl={imageUrl}
            currentStep={currentStep}
            isPlaying={isPlaying}
            onNext={handleNext}
            onBack={handleBack}
            onPlayPause={handlePlayPause}
            onReset={resetState}
          />
        );
      case 'loading':
        return (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-indigo-400"></div>
            <p className="mt-4 text-xl text-gray-300">Analyzing your visual...</p>
            <p className="text-gray-500">This may take a moment.</p>
          </div>
        );
      case 'error':
        return (
          <div className="flex flex-col items-center justify-center h-full text-center p-4">
              <h2 className="text-2xl font-bold text-red-400">Analysis Failed</h2>
              <p className="mt-2 text-gray-300 max-w-md">{error}</p>
              <button onClick={resetState} className="mt-6 px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-500 transition-colors">
                  Try Again
              </button>
          </div>
        );
      case 'idle':
      default:
        return <ImageUploader onImageUpload={handleImageUpload} isLoading={appState === 'loading'} />;
    }
  };

  return (
    <main className="h-screen w-screen bg-gray-900 text-white flex flex-col">
      <header className="flex-shrink-0 bg-gray-900/80 backdrop-blur-sm border-b border-gray-700/50 shadow-lg">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Viso<span className="text-indigo-400">Voice</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">AI-powered visual-to-audio translator</p>
        </div>
      </header>
      <div className="flex-grow min-h-0">
          {renderContent()}
      </div>
    </main>
  );
}
