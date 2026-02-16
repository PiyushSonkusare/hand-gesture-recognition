
import React, { useState, useCallback, useEffect } from 'react';
import { HistoryItem, ViewMode } from './types';
import CameraFeed from './components/CameraFeed';
import { classifyGesture, DetectionMode } from './components/GestureClassifier';
import { groqService } from './services/groqService'; // High-speed AI service
import Architecture from './components/Architecture';
import Chatbot from './components/Chatbot';
import {
  Camera,
  BookOpen,
  Cpu,
  Trash2,
  Volume2,
  History as HistoryIcon,
  Hand,
  Settings,
  Info,
  X,
  Zap,
  AlertCircle
} from 'lucide-react';

// Basic sign instructions are now sourced from data/aslInstructions.json via groqService
const ALPHABET = [... "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), "Space"];
const NUMBERS = "0123456789".split("");

const COMMON_WORDS = [
  { word: "Family", description: "Both hands make 'F' • Move in circle outward" },
  { word: "No", description: "Index and middle tap thumb" },
  { word: "Yes", description: "Make fist • Move up and down" },
  { word: "Water", description: "Make 'W' handshape • Tap chin twice" },
  { word: "Help", description: "Left palm up • Right thumbs-up on left • Move both upward" },
  { word: "Love", description: "Cross arms on chest" },
  { word: "You", description: "Point index finger forward" },
];

const SYLLABUS_ITEMS = [...ALPHABET, ...NUMBERS];


const App: React.FC = () => {
  const [view, setView] = useState<ViewMode>('demo');
  const [detectionMode, setDetectionMode] = useState<DetectionMode>('combined');
  const [isCapturing, setIsCapturing] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // New State for local detection
  const [currentGesture, setCurrentGesture] = useState<string>("");
  const [lastConfidentGesture, setLastConfidentGesture] = useState<string>("");
  const [gestureConfidenceCount, setGestureConfidenceCount] = useState(0);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [generatedSentence, setGeneratedSentence] = useState<string>("");
  const [isGeneratingSentence, setIsGeneratingSentence] = useState(false);

  const [selectedSign, setSelectedSign] = useState<string | null>(null);
  const [signInstruction, setSignInstruction] = useState<string>("");
  const [isLoadingInstruction, setIsLoadingInstruction] = useState(false);

  // --- Handlers ---

  const handleGestureDetected = useCallback((landmarks: any) => {
    if (!isCapturing) return;

    const gesture = classifyGesture(landmarks, detectionMode);
    setCurrentGesture(gesture);

    // Debounce / Confidence logic
    if (gesture && gesture !== "" && gesture === lastConfidentGesture) {
      setGestureConfidenceCount(prev => prev + 1);
    } else {
      setLastConfidentGesture(gesture);
      setGestureConfidenceCount(0);
    }

    // If gesture is held for ~10 frames (approx 0.3s at 30fps)
    // Add to history
    if (gestureConfidenceCount > 10 && gesture !== "") {
      setHistory(prev => {
        const lastEntry = prev[0];
        // Don't repeat identical consecutive characters too fast
        if (!lastEntry || lastEntry.text !== gesture || (Date.now() - lastEntry.timestamp > 2000)) {
          return [{
            id: Math.random().toString(36).substr(2, 9),
            text: gesture,
            timestamp: Date.now()
          }, ...prev].slice(0, 50);
        }
        return prev;
      });
      setGestureConfidenceCount(0); // Reset after adding
    }
  }, [isCapturing, lastConfidentGesture, gestureConfidenceCount]);

  const speakText = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const generateSentence = async () => {
    if (history.length === 0) return;

    // Construct sequence from history (reverse logical order -> chronological)
    const sequence = history.map(h => h.text).reverse().join(""); // e.g., "HELLO"

    setIsGeneratingSentence(true);
    const sentence = await groqService.generateSentence(sequence);
    setGeneratedSentence(sentence);
    setIsGeneratingSentence(false);

    if (sentence) speakText(sentence);
  };

  const fetchSignDetail = async (char: string) => {
    if (char) {
      setSelectedSign(char);
      setIsLoadingInstruction(true);
      setSignInstruction("Loading instruction...");

      const desc = await groqService.generateSignInstructions(char);
      setSignInstruction(desc);
      setIsLoadingInstruction(false);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    setGeneratedSentence("");
  };

  const toggleCapture = () => setIsCapturing(prev => !prev);
  const formedWord = history.map(h => h.text).reverse().join('');

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#020617] text-slate-200">
      {/* Sidebar */}
      <nav className="w-full md:w-24 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 flex flex-row md:flex-col items-center py-4 md:py-10 sticky top-0 z-50">
        <div className="flex items-center justify-center w-12 h-12 bg-blue-600 rounded-2xl mb-12 shadow-2xl shadow-blue-500/20">
          <Hand className="text-white w-7 h-7" />
        </div>

        <div className="flex flex-row md:flex-col gap-8 flex-1 items-center justify-center">
          <button
            onClick={() => setView('demo')}
            className={`p-3.5 rounded-2xl transition-all duration-300 ${view === 'demo' ? 'bg-blue-600/20 text-blue-400 ring-1 ring-blue-500/50' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'}`}
          >
            <Camera size={26} />
          </button>

          <button
            onClick={() => setView('architecture')}
            className={`p-3.5 rounded-2xl transition-all duration-300 ${view === 'architecture' ? 'bg-purple-600/20 text-purple-400 ring-1 ring-purple-500/50' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'}`}
          >
            <Cpu size={26} />
          </button>

          <button
            onClick={() => setView('learning')}
            className={`p-3.5 rounded-2xl transition-all duration-300 ${view === 'learning' ? 'bg-emerald-600/20 text-emerald-400 ring-1 ring-emerald-500/50' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'}`}
          >
            <BookOpen size={26} />
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-5 md:p-10 lg:p-14 overflow-y-auto">
        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-1">
              <div className="px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded text-[10px] font-black uppercase tracking-widest border border-blue-500/20">Static JSON + Groq 3.1</div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Hybrid Architecture</div>
            </div>
            <h1 className="text-5xl md:text-6xl font-black tracking-tight text-white">
              SignSense<span className="text-blue-500 underline decoration-blue-500/30 underline-offset-8">AI</span>
            </h1>
          </div>
          {view === 'demo' && (
            <button
              onClick={toggleCapture}
              className={`px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all flex items-center gap-3 shadow-2xl ${isCapturing ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'} text-white`}
            >
              {isCapturing ? <X size={18} /> : <Zap size={18} />}
              {isCapturing ? 'Stop Sensors' : 'Start Sensors'}
            </button>
          )}
        </header>

        {view === 'demo' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
            <div className="xl:col-span-8 space-y-8">
              {/* Camera Area */}
              <CameraFeed onGestureDetected={handleGestureDetected} isCapturing={isCapturing} />

              <div className="flex justify-center -mt-6 relative z-10">
                <div className="bg-slate-900/80 backdrop-blur rounded-xl p-1 shadow-xl border border-slate-700/50 flex gap-1">
                  {(['combined', 'alphabet', 'number', 'words'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setDetectionMode(mode)}
                      className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${detectionMode === mode
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                        }`}
                    >
                      {mode === 'combined' ? 'All' : mode === 'alphabet' ? 'A-Z' : mode === 'number' ? '0-9' : 'Words'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Result Display */}
                <div className="glass p-6 rounded-3xl flex flex-col items-center justify-center text-center space-y-3 min-h-[180px] border-slate-700/50 shadow-xl">
                  <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Real-time Detection</div>
                  <div className="text-8xl font-black text-white bg-clip-text text-transparent bg-gradient-to-b from-white to-blue-500">
                    {currentGesture || <span className="text-slate-800 text-6xl">-</span>}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    <Zap size={10} className="text-yellow-400" />
                    <span>{isCapturing ? 'Monitoring (30 FPS)' : 'Paused'}</span>
                  </div>
                </div>

                {/* Gemini Sentence Generator */}
                <div className="md:col-span-2 glass p-8 rounded-3xl flex flex-col justify-center space-y-4 relative overflow-hidden text-left border-slate-700/50">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                      <Cpu size={24} />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-white">AI Interpreted Sentence</h3>
                      <p className="text-[11px] font-bold text-slate-500 uppercase">Powered by Groq Llama 3.1</p>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-700/50 min-h-[80px] flex items-center">
                    {isGeneratingSentence ? (
                      <div className="flex items-center gap-3 text-slate-400 text-sm animate-pulse">
                        <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" />
                        Generating natural language translation...
                      </div>
                    ) : (
                      <p className="text-lg text-slate-200 font-medium">
                        {generatedSentence || <span className="text-slate-600 italic">Complete a word/sentence to generate...</span>}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={generateSentence}
                      disabled={history.length === 0 || isGeneratingSentence}
                      className="px-6 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all shadow-lg shadow-purple-900/20"
                    >
                      <Zap size={14} /> Generate Sentence
                    </button>
                  </div>
                </div>
              </div>

              {/* Word Buffer */}
              <div className="glass p-8 rounded-[2.5rem] border-slate-700/50 shadow-2xl relative">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                      <HistoryIcon size={20} />
                    </div>
                    <h4 className="font-black uppercase tracking-widest text-xs text-slate-400">Detected Token Stream</h4>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => speakText(formedWord)}
                      disabled={!formedWord || isSpeaking}
                      className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-500 disabled:opacity-30 transition-all flex items-center gap-2 font-black text-[10px] uppercase tracking-widest shadow-lg"
                    >
                      <Volume2 size={16} /> Synthesize
                    </button>
                    <button onClick={clearHistory} className="p-2.5 bg-slate-800 rounded-xl hover:bg-slate-700 text-slate-500 transition-colors">
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
                <div className="min-h-[120px] p-8 bg-slate-950/50 rounded-3xl border border-slate-800/50 text-5xl font-black tracking-[0.2em] text-white shadow-inner flex flex-wrap gap-4 items-center justify-center break-all">
                  {formedWord || <span className="text-slate-800 italic text-xl font-normal tracking-normal">Waiting for input...</span>}
                </div>
              </div>
            </div>

            {/* Sidebar Feed */}
            <div className="xl:col-span-4 space-y-6">
              <div className="glass p-8 rounded-[2.5rem] h-[780px] flex flex-col border-slate-700/50">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                    <Zap size={20} />
                  </div>
                  <h4 className="font-black uppercase tracking-widest text-xs text-slate-400">Live Token Feed</h4>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                  {history.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-10 space-y-4 opacity-30">
                      <Hand size={48} />
                      <p className="text-xs font-bold uppercase tracking-widest">No gestures recorded</p>
                    </div>
                  ) : (
                    history.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-4 bg-slate-800/20 rounded-2xl border border-slate-800/30 animate-in slide-in-from-right-4 duration-300">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 flex items-center justify-center bg-slate-900 text-white rounded-2xl text-3xl font-black border border-slate-700/50 shadow-lg">
                            {item.text === " " ? "␣" : item.text}
                          </div>
                          <div>
                            <div className="text-xs font-black text-white uppercase tracking-wider mb-0.5">Confident Match</div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {new Date(item.timestamp).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'architecture' && <Architecture />}

        {view === 'learning' && (
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
            {/* Learning UI remains mostly same, just uses new fetchSignDetail logic */}
            <div className="glass p-12 rounded-[3rem] border-slate-700/50">
              <div className="flex flex-col md:flex-row md:items-center gap-6 mb-12">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-3xl flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                  <BookOpen size={36} />
                </div>
                <div>
                  <h2 className="text-4xl font-black text-white tracking-tighter">Syllabus Master</h2>
                  <p className="text-slate-500 text-sm font-medium">Explore the 26 foundational signs of the ASL Alphabet.</p>
                </div>
              </div>

              <div className="space-y-12">
                {/* Alphabets Section */}
                <div className="space-y-6">
                  <h3 className="text-2xl font-bold text-slate-400 uppercase tracking-widest pl-2 border-l-4 border-emerald-500/50">Alphabets (A-Z)</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-9 gap-5">
                    {ALPHABET.map((char) => (
                      <button
                        key={char}
                        onClick={() => fetchSignDetail(char)}
                        className="aspect-square bg-slate-900/40 rounded-3xl border border-slate-800/50 hover:border-emerald-500/50 hover:bg-slate-800 transition-all group relative flex flex-col items-center justify-center space-y-1 shadow-lg"
                      >
                        <div className="text-4xl font-black text-slate-600 group-hover:text-emerald-400 group-hover:scale-110 transition-all duration-300">{char}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Numbers Section */}
                <div className="space-y-6">
                  <h3 className="text-2xl font-bold text-slate-400 uppercase tracking-widest pl-2 border-l-4 border-blue-500/50">Numbers (0-9)</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-9 gap-5">
                    {NUMBERS.map((char) => (
                      <button
                        key={char}
                        onClick={() => fetchSignDetail(char)}
                        className="aspect-square bg-slate-900/40 rounded-3xl border border-slate-800/50 hover:border-blue-500/50 hover:bg-slate-800 transition-all group relative flex flex-col items-center justify-center space-y-1 shadow-lg"
                      >
                        <div className="text-4xl font-black text-slate-600 group-hover:text-blue-400 group-hover:scale-110 transition-all duration-300">{char}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Common Words Section */}
                <div className="space-y-6">
                  <h3 className="text-2xl font-bold text-slate-400 uppercase tracking-widest pl-2 border-l-4 border-purple-500/50">Common Words (6)</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
                    {COMMON_WORDS.map((item) => (
                      <button
                        key={item.word}
                        onClick={() => fetchSignDetail(item.word)}
                        className="aspect-[4/3] bg-slate-900/40 rounded-3xl border border-slate-800/50 hover:border-purple-500/50 hover:bg-slate-800 transition-all group relative flex flex-col items-center justify-center space-y-1 shadow-lg p-4"
                      >
                        <div className="text-lg font-black text-slate-400 group-hover:text-purple-400 group-hover:scale-105 transition-all duration-300 text-center">{item.word}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal for Sign Detail */}
        {selectedSign && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-xl animate-in fade-in duration-300">
            <div className="glass w-full max-w-2xl rounded-[3rem] overflow-hidden relative border-slate-700/50 p-10">
              <button
                onClick={() => setSelectedSign(null)}
                className="absolute top-8 right-8 p-3 bg-slate-800 hover:bg-slate-700 rounded-2xl text-slate-400 hover:text-white transition-all z-10"
              >
                <X size={26} />
              </button>

              <div className="space-y-6">
                <div className="flex items-end gap-4">
                  <h2 className="text-8xl font-black text-emerald-500">{selectedSign}</h2>
                  <span className="text-slate-500 font-bold uppercase tracking-widest text-sm mb-2">Instructional Guide</span>
                </div>

                <div className="flex flex-col md:flex-row gap-8">
                  <div className="flex-1 space-y-4">
                    <div className="aspect-square bg-white rounded-3xl overflow-hidden border border-slate-700/50 shadow-2xl flex items-center justify-center p-6 relative group">
                      <img
                        src={selectedSign === '0'
                          ? "https://upload.wikimedia.org/wikipedia/commons/e/e0/Hand_0.svg"
                          : `https://commons.wikimedia.org/wiki/Special:FilePath/Sign_language_${selectedSign}.svg`}
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          // Second try: common alternative naming
                          if (!target.src.includes('check=true')) {
                            if (selectedSign === '0') target.src = "https://commons.wikimedia.org/wiki/Special:FilePath/Sign_language_0.svg";
                            else target.src = `https://commons.wikimedia.org/wiki/Special:FilePath/Sign_language_${selectedSign}.jpg`;
                            target.src += "?check=true"; // Prevent infinite loop
                          } else {
                            target.style.display = 'none';
                            target.parentElement!.innerHTML = '<span class="text-slate-400 text-xs text-center">Image not available</span>';
                          }
                        }}
                        alt={`ASL Sign for ${selectedSign}`}
                        className="w-full h-full object-contain filter drop-shadow-lg"
                      />
                      <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/50 rounded-lg text-[10px] text-white/70">
                        Source: Wikimedia
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 p-8 bg-slate-900/50 rounded-3xl border border-slate-700/50 min-h-[200px] flex flex-col">
                    <h3 className="text-slate-400 font-bold uppercase tracking-widest text-xs mb-4">AI Instructions</h3>
                    {isLoadingInstruction ? (
                      <div className="flex items-center gap-3 text-slate-400 animate-pulse">
                        <div className="w-3 h-3 bg-emerald-500 rounded-full animate-bounce" />
                        Loadng Gemini instructions...
                      </div>
                    ) : (
                      <p className="text-slate-300 leading-relaxed text-lg">{signInstruction}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Chatbot
        currentFormedWord={formedWord}
        gestureHistory={history}
      />
    </div>
  );
};

export default App;
