
import React, { useRef, useEffect, useState } from "react";
import { createHandDetector } from "./HandDetector";

// Typing for global MediaPipe objects
declare global {
  interface Window {
    Camera: any;
    drawConnectors: any;
    drawLandmarks: any;
    HAND_CONNECTIONS: any;
  }
}


interface CameraFeedProps {
  onGestureDetected: (landmarks: any) => void;
  isCapturing: boolean;
}

export default function CameraFeed({ onGestureDetected, isCapturing }: CameraFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);

  const isCapturingRef = useRef(isCapturing);
  const onGestureDetectedRef = useRef(onGestureDetected);
  const handsRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);

  useEffect(() => {
    isCapturingRef.current = isCapturing;
    onGestureDetectedRef.current = onGestureDetected;
  }, [isCapturing, onGestureDetected]);

  useEffect(() => {
    if (videoRef.current && canvasRef.current) {
      const videoElement = videoRef.current;
      const canvasElement = canvasRef.current;
      const canvasCtx = canvasElement.getContext('2d');

      const hands = createHandDetector((results: any) => {
        if (!canvasCtx) return;

        canvasCtx.save();
        canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
        canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
          for (const landmarks of results.multiHandLandmarks) {
            if (window.drawConnectors && window.HAND_CONNECTIONS) {
              window.drawConnectors(canvasCtx, landmarks, window.HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 5 });
            }
            if (window.drawLandmarks) {
              window.drawLandmarks(canvasCtx, landmarks, { color: '#FF0000', lineWidth: 2 });
            }

            if (isCapturingRef.current) {
              onGestureDetectedRef.current(landmarks);
            }
          }
        }
        canvasCtx.restore();
      });

      handsRef.current = hands;

      try {
        if (!window.Camera) {
          setError("MediaPipe Camera not loaded.");
          return;
        }

        const camera = new window.Camera(videoElement, {
          onFrame: async () => {
            if (handsRef.current) {
              await handsRef.current.send({ image: videoElement });
            }
          },
          width: 640,
          height: 480
        });
        cameraRef.current = camera;
        camera.start();
      } catch (err) {
        console.error("Camera initialization failed:", err);
        setError("Failed to access camera. Please allow permissions.");
      }
    }

    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
      if (handsRef.current) {
        handsRef.current.close();
      }
    };
  }, []); // Run only once on mount

  return (
    <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border-2 border-slate-700">
      {error ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-red-400 p-8 text-center bg-slate-900">
          <p>{error}</p>
        </div>
      ) : (
        <>
          {/* Video element is hidden, we draw on canvas */}
          <video
            ref={videoRef}
            className="hidden"
            width="640px"
            height="480px"
            playsInline
            muted // Important for autoplay
          />
          <canvas
            ref={canvasRef}
            className="w-full h-full object-cover scale-x-[-1]" // Mirror effect
            width="640"
            height="480"
          />

          {/* Status Indicator */}
          <div className="absolute bottom-4 left-4 flex items-center gap-3 bg-slate-900/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-700/50">
            <div className={`w-2.5 h-2.5 rounded-full ${isCapturing ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'} `} />
            <span className="text-[10px] font-black uppercase tracking-[0.15em] text-white">
              {isCapturing ? 'MediaPipe Active' : 'Sensors Standby'}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
