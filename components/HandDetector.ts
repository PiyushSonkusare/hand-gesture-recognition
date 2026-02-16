
// Use the global Hands from MediaPipe CDN
declare global {
    interface Window {
        Hands: any;
    }
}

/**
 * Creates and configures a MediaPipe Hands instance using the global constructor.
 */
export const createHandDetector = (onResults: any): any => {
    if (!window.Hands) {
        console.error("MediaPipe Hands not loaded globally!");
        return null;
    }

    const hands = new window.Hands({
        locateFile: (file: string) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
    });

    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7
    });

    hands.onResults(onResults);

    return hands;
};
