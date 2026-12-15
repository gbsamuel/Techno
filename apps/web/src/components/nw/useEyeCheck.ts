'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Cek Mata (dokumen 7.1): kamera depan selama Tes Reaksi, MediaPipe Face Landmarker
 * menghitung PERCLOS = persentase waktu mata tertutup > 80% (glosarium dokumen).
 * Semua diproses di perangkat; tidak ada gambar yang disimpan atau dikirim.
 *
 * Catatan untuk tim (anggota A):
 * - Dokumen meminta Face Landmarker jalan di web worker. Versi ini masih di thread utama.
 * - "Tertutup > 80%" didekati dengan skor blendshape eyeBlink >= 0,8. Perlu dikalibrasi.
 * - File wasm dan model diambil dari CDN resmi MediaPipe; bisa dipindah ke /public.
 */
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const CLOSED_THRESHOLD = 0.8;
const FRAME_INTERVAL_MS = 66; // sekitar 15 gambar per detik

export type EyeStatus = 'off' | 'loading' | 'running' | 'no-face' | 'denied' | 'error';

interface Landmarker {
  detectForVideo(video: HTMLVideoElement, ts: number): { faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[] };
  close(): void;
}

export function useEyeCheck() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lmRef = useRef<Landmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef(0);
  const counts = useRef({ face: 0, closed: 0 });
  const [status, setStatus] = useState<EyeStatus>('off');
  const [openness, setOpenness] = useState(1);
  const [perclos, setPerclos] = useState<number | null>(null);

  const stop = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    lmRef.current?.close();
    lmRef.current = null;
  }, []);

  const loop = useCallback(() => {
    const v = videoRef.current;
    const lm = lmRef.current;
    if (!v || !lm) return;
    const now = performance.now();
    if (now - lastRef.current >= FRAME_INTERVAL_MS && v.readyState >= 2) {
      lastRef.current = now;
      const res = lm.detectForVideo(v, now);
      const cats = res.faceBlendshapes?.[0]?.categories;
      if (cats) {
        const l = cats.find((c) => c.categoryName === 'eyeBlinkLeft')?.score ?? 0;
        const r = cats.find((c) => c.categoryName === 'eyeBlinkRight')?.score ?? 0;
        const blink = (l + r) / 2;
        counts.current.face += 1;
        if (blink >= CLOSED_THRESHOLD) counts.current.closed += 1;
        setOpenness(1 - blink);
        setPerclos(Math.round((counts.current.closed / counts.current.face) * 1000) / 10);
        setStatus('running');
      } else {
        setStatus('no-face');
      }
    }
    rafRef.current = requestAnimationFrame(loop);
  }, []);

  const start = useCallback(async () => {
    counts.current = { face: 0, closed: 0 };
    setPerclos(null);
    setStatus('loading');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 320, height: 240 }, audio: false });
      streamRef.current = stream;
      const v = videoRef.current;
      if (!v) throw new Error('video belum siap');
      v.srcObject = stream;
      await v.play();
      const { FilesetResolver, FaceLandmarker } = await import('@mediapipe/tasks-vision');
      const files = await FilesetResolver.forVisionTasks(WASM_URL);
      lmRef.current = (await FaceLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
      })) as unknown as Landmarker;
      setStatus('running');
      rafRef.current = requestAnimationFrame(loop);
    } catch (e) {
      stop();
      const name = (e as { name?: string })?.name;
      setStatus(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'error');
    }
  }, [loop, stop]);

  useEffect(() => stop, [stop]);

  return { videoRef, status, openness, perclos, start, stop, simulated: false as boolean };
}
