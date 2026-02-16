
import React from 'react';

const Architecture: React.FC = () => {
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="glass p-8 rounded-2xl shadow-2xl">
        <h2 className="text-3xl font-bold mb-6 text-blue-400">System Architecture</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-slate-800/50 rounded-xl border border-blue-500/30">
            <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-sm">1</span>
              Data Acquisition
            </h3>
            <p className="text-slate-400 text-sm">
              Real-time frame capture via OpenCV/MediaPipe. Input frames are preprocessed (normalized, resized) for the neural network.
            </p>
          </div>
          <div className="p-6 bg-slate-800/50 rounded-xl border border-purple-500/30">
            <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center text-sm">2</span>
              Feature Extraction
            </h3>
            <p className="text-slate-400 text-sm">
              MediaPipe Hands extracts 21 key 3D landmarks. This reduces high-dim images to structured geometric data, making the model robust to lighting.
            </p>
          </div>
          <div className="p-6 bg-slate-800/50 rounded-xl border border-emerald-500/30">
            <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-sm">3</span>
              Classification
            </h3>
            <p className="text-slate-400 text-sm">
              A Transformer or CNN-LSTM ensemble classifies sequences of landmarks into alphabets or numbers with high temporal consistency.
            </p>
          </div>
        </div>

        <div className="mt-12">
          <h3 className="text-xl font-semibold mb-4">Deep Learning Pipeline</h3>
          <div className="relative p-6 bg-slate-900 rounded-lg overflow-hidden border border-slate-700">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-center p-3 glass rounded border border-blue-500 w-full md:w-32">
                <div className="text-xs uppercase font-bold text-blue-400">Input</div>
                <div className="text-sm">Video Stream</div>
              </div>
              <div className="hidden md:block text-slate-600">→</div>
              <div className="text-center p-3 glass rounded border border-purple-500 w-full md:w-40">
                <div className="text-xs uppercase font-bold text-purple-400">Preprocessing</div>
                <div className="text-sm">MediaPipe Landmarks</div>
              </div>
              <div className="hidden md:block text-slate-600">→</div>
              <div className="text-center p-3 glass rounded border border-emerald-500 w-full md:w-40">
                <div className="text-xs uppercase font-bold text-emerald-400">Classifier</div>
                <div className="text-sm">Transformer / MLP</div>
              </div>
              <div className="hidden md:block text-slate-600">→</div>
              <div className="text-center p-3 glass rounded border border-pink-500 w-full md:w-32">
                <div className="text-xs uppercase font-bold text-pink-400">Output</div>
                <div className="text-sm">Text-to-Speech</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="glass p-8 rounded-2xl">
        <h3 className="text-2xl font-bold mb-4">Implementation Highlights</h3>
        <div className="space-y-4 text-slate-300">
          <p>
            <strong>Landmark Extraction:</strong> Using MediaPipe's 21-point hand skeleton model. Landmarks are normalized relative to the wrist point to ensure size invariance.
          </p>
          <p>
            <strong>Model Architecture:</strong> For static signs (A-Z, 1-10), a Lightweight MLP or Random Forest often suffices. For dynamic signs, we employ an LSTM or Time-Distributed CNN to capture motion patterns.
          </p>
          <p>
            <strong>Data Augmentation:</strong> Training sets are augmented with random rotations (+/- 15°), scaling (0.8x to 1.2x), and synthetic noise to handle varied real-world usage.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Architecture;
