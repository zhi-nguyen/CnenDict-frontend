'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

let isInitializedGlobal = false;
let initPromise: Promise<boolean> | null = null;

// Hàm tải động hanzilookup-js và khởi tạo dữ liệu
const ensureHanziLookupInitialized = async (): Promise<boolean> => {
  if (isInitializedGlobal) return true;
  if (initPromise) return initPromise;

  initPromise = new Promise(async (resolve) => {
    try {
      const { init } = await import('hanzilookup-js');
      init('mmah', '/data/mmah.json', (success) => {
        if (success) {
          isInitializedGlobal = true;
          resolve(true);
        } else {
          console.error('Failed to load mmah.json data file');
          initPromise = null; // Cho phép thử lại
          resolve(false);
        }
      });
    } catch (error) {
      console.error('Error during hanzilookup initialization:', error);
      initPromise = null;
      resolve(false);
    }
  });

  return initPromise;
};

export interface MatchCandidate {
  character: string;
  score: number;
}

const MIN_STROKE_POINTS = 2;
const MAX_CANDIDATES = 12;
// Removes 1px integer-rounding staircase jitter from canvas pointer samples
// so hanzilookup-js does not split a smooth stroke into dozens of micro-substrokes.
const STROKE_SIMPLIFY_EPSILON = 5;
const MATCHER_LOOSENESS = 0.25;

// Ramer-Douglas-Peucker simplification preserving corners and hooks while dropping jitter.
const simplifyStroke = (points: number[][], epsilon: number = STROKE_SIMPLIFY_EPSILON): number[][] => {
  if (points.length <= MIN_STROKE_POINTS) return points;

  const first = points[0];
  const last = points[points.length - 1];
  const segLen = Math.hypot(last[0] - first[0], last[1] - first[1]);

  let maxDist = 0;
  let splitIndex = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const pt = points[i];
    const dist =
      segLen === 0
        ? Math.hypot(pt[0] - first[0], pt[1] - first[1])
        : Math.abs((last[1] - first[1]) * pt[0] - (last[0] - first[0]) * pt[1] + last[0] * first[1] - last[1] * first[0]) /
          segLen;
    if (dist > maxDist) {
      maxDist = dist;
      splitIndex = i;
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyStroke(points.slice(0, splitIndex + 1), epsilon);
    const right = simplifyStroke(points.slice(splitIndex), epsilon);
    return left.slice(0, -1).concat(right);
  }

  return [first, last];
};

const hasNonZeroSpan = (points: number[][]): boolean => {
  if (points.length < MIN_STROKE_POINTS) return false;
  if (points.length > MIN_STROKE_POINTS) return true;
  return points[0][0] !== points[1][0] || points[0][1] !== points[1][1];
};

export function useHandwritingRecognition() {
  const [isInitialized, setIsInitialized] = useState(isInitializedGlobal);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [candidates, setCandidates] = useState<string[]>([]);
  const [strokes, setStrokes] = useState<number[][][]>([]);
  const strokesRef = useRef<number[][][]>([]);
  const recognizeSeqRef = useRef(0);

  // Đảm bảo thư viện được khởi tạo lúc render
  useEffect(() => {
    let active = true;
    if (!isInitializedGlobal) {
      ensureHanziLookupInitialized().then((success) => {
        if (active && success) {
          setIsInitialized(true);
        }
      });
    }
    return () => {
      active = false;
    };
  }, []);

  // Hàm chạy thuật toán nhận diện dựa trên nét vẽ
  const recognize = useCallback(async (currentStrokes: number[][][]) => {
    const seq = ++recognizeSeqRef.current;
    // hanzilookup-js crashes on 1-point strokes and explodes on 1px staircase jitter,
    // so simplify each stroke before analysis while keeping raw strokes for canvas rendering.
    const validStrokes = currentStrokes
      .map((stroke) => simplifyStroke(stroke))
      .filter(hasNonZeroSpan);

    if (validStrokes.length === 0) {
      setCandidates([]);
      setIsRecognizing(false);
      return;
    }

    const ready = await ensureHanziLookupInitialized();
    if (!ready || seq !== recognizeSeqRef.current) return;

    setIsRecognizing(true);
    try {
      const { Matcher, AnalyzedCharacter } = await import('hanzilookup-js');
      if (seq !== recognizeSeqRef.current) return;

      const char = new AnalyzedCharacter(validStrokes);
      const matcher = new Matcher('mmah', MATCHER_LOOSENESS);

      matcher.match(char, MAX_CANDIDATES, (matches: MatchCandidate[]) => {
        if (seq !== recognizeSeqRef.current) return;
        if (matches && matches.length > 0) {
          setCandidates(matches.map((m) => m.character));
        } else {
          setCandidates([]);
        }
        setIsRecognizing(false);
      });
    } catch (e) {
      console.error('Error matching handwriting:', e);
      if (seq === recognizeSeqRef.current) {
        setIsRecognizing(false);
      }
    }
  }, []);

  // Thêm một nét vẽ mới (dùng strokesRef để tránh stale closure khi vẽ nhanh)
  const addStroke = useCallback((newStroke: number[][]) => {
    if (newStroke.length < 2) return;
    const updatedStrokes = [...strokesRef.current, newStroke];
    strokesRef.current = updatedStrokes;
    setStrokes(updatedStrokes);
    recognize(updatedStrokes);
  }, [recognize]);

  // Hoàn tác nét cuối cùng
  const undoLastStroke = useCallback(() => {
    if (strokesRef.current.length === 0) return;
    const updatedStrokes = strokesRef.current.slice(0, -1);
    strokesRef.current = updatedStrokes;
    setStrokes(updatedStrokes);
    recognize(updatedStrokes);
  }, [recognize]);

  // Xóa toàn bộ canvas và nét
  const clearStrokes = useCallback(() => {
    recognizeSeqRef.current += 1;
    strokesRef.current = [];
    setStrokes([]);
    setCandidates([]);
    setIsRecognizing(false);
  }, []);

  return {
    isInitialized,
    isRecognizing,
    candidates,
    strokes,
    addStroke,
    undoLastStroke,
    clearStrokes,
  };
}
