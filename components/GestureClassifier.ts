/**
 * Maps MediaPipe hand landmarks to ASL characters.
 * landmarks: Array of 21 objects with {x, y, z} coordinates.
 */
export type DetectionMode = 'alphabet' | 'number' | 'combined' | 'words';

export function classifyGesture(landmarks: any[], mode: DetectionMode = 'combined'): string {
    if (!landmarks || landmarks.length < 21) return "";


    // Helper: Distance between two landmarks
    const dist = (i1: number, i2: number) => {
        return Math.hypot(landmarks[i1].x - landmarks[i2].x, landmarks[i1].y - landmarks[i2].y);
    };

    // Helper: Check if finger is extended (Tip further from Wrist (0) than PIP)
    // This is rotation-invariant for "openness" relative to hand center
    const isFingerOpen = (tipIdx: number, pipIdx: number) => {
        return dist(tipIdx, 0) > dist(pipIdx, 0);
    };

    // Improved Thumb heuristic: Compare distance between Thumb Tip (4) and Pinky MCP (17) 
    // vs Thumb MCP (2) and Pinky MCP (17). If tip is further, it's likely extended/abducted.
    const thumbOpen = dist(4, 17) > dist(2, 17) * 1.2;

    // Landmarks map
    // Index: 8, Middle: 12, Ring: 16, Pinky: 20
    const isOpen = [
        thumbOpen,
        isFingerOpen(8, 6),  // Index
        isFingerOpen(12, 10),// Middle
        isFingerOpen(16, 14),// Ring
        isFingerOpen(20, 18) // Pinky
    ];

    const [_, indexOpen, middleOpen, ringOpen, pinkyOpen] = isOpen;

    // Geometric primitives
    const thumbIndexTouching = dist(4, 8) < 0.05;
    const thumbMiddleTouching = dist(4, 12) < 0.05;
    const thumbRingTouching = dist(4, 16) < 0.05;
    const thumbPinkyTouching = dist(4, 20) < 0.05;
    const indexMiddleTouching = dist(8, 12) < 0.04;

    // --- NUMBERS (0-9) ---
    if (mode === 'number' || mode === 'combined') {
        // 0: O shape
        // Relaxed: Thumb tip close to index tip, and others are curled.
        if (dist(4, 8) < 0.1 && !middleOpen && !ringOpen && !pinkyOpen) return "0";

        // 3: Thumb, Index, Middle up
        if (thumbOpen && indexOpen && middleOpen && !ringOpen && !pinkyOpen) return "3";

        // 2: Index, Middle up (V)
        if (!thumbOpen && indexOpen && middleOpen && !ringOpen && !pinkyOpen) {
            if (mode === 'number') return "2";
            return "2";
        }

        // 1: Index up
        if (!thumbOpen && indexOpen && !middleOpen && !ringOpen && !pinkyOpen) {
            if (thumbMiddleTouching || dist(4, 12) < 0.08) return "1";
            return "1";
        }

        // 4: 4 fingers up
        if (indexOpen && middleOpen && ringOpen && pinkyOpen && !thumbOpen) return "4";

        // 5: All 5 up
        if (thumbOpen && indexOpen && middleOpen && ringOpen && pinkyOpen) {
            // In number mode, force 5.
            if (mode === 'number') return "5";
            if (dist(8, 20) < 0.15) return "B"; // Combined: B check
            return "5";
        }

        // 6: Pinky touching Thumb
        if (thumbPinkyTouching && indexOpen && middleOpen && ringOpen) return "6";

        // 7: Ring touching Thumb
        if (thumbRingTouching && indexOpen && middleOpen && pinkyOpen) return "7";

        // 8: Middle touching Thumb
        if (thumbMiddleTouching && indexOpen && ringOpen && pinkyOpen) return "8";

        // 9: Index touching Thumb (F)
        if (thumbIndexTouching && middleOpen && ringOpen && pinkyOpen) {
            if (mode === 'number') return "9";
            // Fallthrough to F logic for combined
            return "9";
        }
    }

    // --- ALPHABET A-Z ---
    if (mode === 'alphabet' || mode === 'combined') {
        // A: Fist, thumb extended against side/up
        if (!indexOpen && !middleOpen && !ringOpen && !pinkyOpen && thumbOpen) {
            // Check if thumb is upright (A) vs tucked or sideways
            if (landmarks[4].y < landmarks[2].y) return "A";
        }

        // B: Flat hand, thumb tucked
        if (indexOpen && middleOpen && ringOpen && pinkyOpen) {
            if (!thumbOpen || dist(4, 13) < 0.08) return "B";
        }

        // C: Curved shape (all fingers partially bent)
        const isCurved = (tip: number, base: number) => {
            const d = dist(tip, 0);
            const b = dist(base, 0);
            return d > b * 0.8 && d < b * 1.5; // Somewhere in between
        };
        if (isCurved(8, 6) && isCurved(12, 10) && isCurved(16, 14) && isCurved(20, 18) && thumbOpen) {
            if (dist(4, 8) > 0.1 && dist(4, 20) > 0.1) return "C";
        }

        // D: Index up, others form O
        if (indexOpen && !middleOpen && !ringOpen && !pinkyOpen) {
            if (thumbMiddleTouching || dist(4, 12) < 0.08) return "D";
        }

        // E: All fingers curled, thumb tucked across
        if (!indexOpen && !middleOpen && !ringOpen && !pinkyOpen) {
            // Check if all tips are above PIPs (curled inward)
            const allCurledIn = [8, 12, 16, 20].every(idx => landmarks[idx].y < landmarks[idx - 2].y + 0.02);
            if (allCurledIn && !thumbOpen) return "E";
        }

        // F: Index touching Thumb, others up
        if (thumbIndexTouching && middleOpen && ringOpen && pinkyOpen) return "F";

        // G: Index and thumb pointing horizontally
        const isIndexHorizontal = Math.abs(landmarks[8].x - landmarks[6].x) > Math.abs(landmarks[8].y - landmarks[6].y) * 1.5;
        if (isIndexHorizontal && indexOpen && !middleOpen && !ringOpen && !pinkyOpen) return "G";

        // H: Index and Middle pointing horizontally
        const isMiddleHorizontal = Math.abs(landmarks[12].x - landmarks[10].x) > Math.abs(landmarks[12].y - landmarks[10].y) * 1.5;
        if (isIndexHorizontal && isMiddleHorizontal && indexOpen && middleOpen && !ringOpen && !pinkyOpen) return "H";

        // I: Pinky up
        if (!indexOpen && !middleOpen && !ringOpen && pinkyOpen && !thumbOpen) return "I";

        // J: Pinky up (handle as I for now, or detect motion)

        // K: Index, Middle up (V), Thumb at Middle knuckle
        if (indexOpen && middleOpen && !ringOpen && !pinkyOpen && dist(4, 10) < 0.06) return "K";

        // L: Index + Thumb up
        if (indexOpen && thumbOpen && !middleOpen && !ringOpen && !pinkyOpen) return "L";

        // M: Fist, thumb under three fingers
        if (!indexOpen && !middleOpen && !ringOpen && !pinkyOpen) {
            if (landmarks[4].x < landmarks[14].x && landmarks[4].y < landmarks[10].y) return "M";
        }

        // N: Fist, thumb under two fingers
        if (!indexOpen && !middleOpen && !ringOpen && !pinkyOpen) {
            if (landmarks[4].x < landmarks[10].x && landmarks[4].y < landmarks[6].y) return "N";
        }

        // O: All fingers touching thumb
        if (thumbIndexTouching && thumbMiddleTouching && !ringOpen && !pinkyOpen) {
            // Check for circular shape
            return "O";
        }

        // P: K pointing down
        const isPointingDown = landmarks[8].y > landmarks[6].y;
        if (indexOpen && middleOpen && !ringOpen && !pinkyOpen && isPointingDown) return "P";

        // Q: G pointing down
        if (indexOpen && !middleOpen && !ringOpen && !pinkyOpen && isPointingDown && thumbOpen) return "Q";

        // R: Index & Middle crossed
        if (indexOpen && middleOpen && !ringOpen && !pinkyOpen && Math.abs(landmarks[8].x - landmarks[12].x) < 0.02) {
            if (landmarks[8].x > landmarks[12].x) return "R"; // Orientation dependent
        }

        // S: Tight fist, thumb OVER fingers
        if (!indexOpen && !middleOpen && !ringOpen && !pinkyOpen && !thumbOpen) {
            if (dist(4, 10) < 0.08) return "S";
        }

        // T: Fist, thumb under index
        if (!indexOpen && !middleOpen && !ringOpen && !pinkyOpen) {
            if (landmarks[4].x < landmarks[6].x && landmarks[4].y < landmarks[6].y) return "T";
        }

        // U: Index & Middle together
        if (indexOpen && middleOpen && !ringOpen && !pinkyOpen && indexMiddleTouching) return "U";

        // V: Index & Middle apart
        if (indexOpen && middleOpen && !ringOpen && !pinkyOpen && !indexMiddleTouching) return "V";

        // W: Index, Middle, Ring up
        if (indexOpen && middleOpen && ringOpen && !pinkyOpen) return "W";

        // X: Index hooked
        if (!indexOpen && !middleOpen && !ringOpen && !pinkyOpen) {
            // Index Tip (8) close to Index PIP (6) but not fully curled
            if (dist(8, 5) > dist(7, 5) && !indexOpen) return "X";
        }

        // Y: Thumb + Pinky
        if (thumbOpen && pinkyOpen && !indexOpen && !middleOpen && !ringOpen) return "Y";

        // Space: Flat palm, all fingers spread
        if (thumbOpen && indexOpen && middleOpen && ringOpen && pinkyOpen) {
            // Check for spread fingers (dist between index and pinky)
            if (dist(8, 20) > 0.2) return " ";
        }

        // Z: Index (detecting Z motion is hard statically, handle as 1/D fallback or ignore)
    }

    // --- WORDS (Specific List) ---
    if (mode === 'words') {
        // 1. Love (ILY Sign)
        if (thumbOpen && indexOpen && pinkyOpen && !middleOpen && !ringOpen) return "Love";

        // 2. Family (F shape)
        if (thumbIndexTouching && middleOpen && ringOpen && pinkyOpen) return "Family";

        // 3. Water (W shape)
        if (indexOpen && middleOpen && ringOpen && !pinkyOpen) return "Water";

        // 4. Help (Thumbs up / A shape)
        if (!indexOpen && !middleOpen && !ringOpen && !pinkyOpen && thumbOpen) return "Help";

        // 5. Yes (S Fist) - Static Proxy
        if (!indexOpen && !middleOpen && !ringOpen && !pinkyOpen && !thumbOpen) return "Yes";

        // 6. No (Pinched fingers)
        if (thumbIndexTouching && thumbMiddleTouching && !ringOpen && !pinkyOpen) return "No";

        // 7. You (Pointing index at camera)
        // Similar to 1/D but in words mode. 
        if (indexOpen && !middleOpen && !ringOpen && !pinkyOpen && !thumbOpen) return "You";

        return "";
    }

    return "";
}
