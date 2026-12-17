import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { BoardInstrumentState } from '../components/BoardInstrument';
import type { BoardImageState } from '../components/BoardImage';
import { readBoard, writeBoard } from '../lib/boardStorage';
import { isBoardScene, type BoardScene } from '../lib/boardScene';
export type { BoardScene } from '../lib/boardScene';

export function useBoardHistory(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  images: BoardImageState[], instruments: BoardInstrumentState[],
  setImages: (images: BoardImageState[]) => void,
  setInstruments: (instruments: BoardInstrumentState[]) => void,
) {
  const latest = useRef({ images, instruments });
  latest.current = { images, instruments };
  const timeline = useRef<{ scenes: BoardScene[]; index: number }>({ scenes: [], index: -1 });
  const restoring = useRef(false);
  const init = useRef(false);
  const mounted = useRef(true);
  const generation = useRef(0);
  const scheduled = useRef<ReturnType<typeof setTimeout> | null>(null);
  const writes = useRef<Promise<void>>(Promise.resolve());
  const [ready, setReady] = useState(false);
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });
  const [saveState, setSaveState] = useState('در حال بازیابی تخته…');

  const capture = useCallback((): BoardScene | undefined => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return { version: 1, drawing: canvas.toDataURL('image/png'), images: latest.current.images, instruments: latest.current.instruments };
  }, [canvasRef]);
  const updateFlags = useCallback(() => {
    const { scenes, index } = timeline.current;
    setHistoryState({ canUndo: index > 0, canRedo: index < scenes.length - 1 });
  }, []);
  const persist = useCallback((scene: BoardScene) => {
    setSaveState('در حال ذخیره در این مرورگر…');
    writes.current = writes.current.catch(() => undefined).then(() => writeBoard(scene))
      .then(() => { if (mounted.current) setSaveState('ذخیره‌شده در همین مرورگر'); })
      .catch(() => { if (mounted.current) setSaveState('ذخیرهٔ محلی ممکن نشد؛ فایل پشتیبان بگیرید'); });
  }, []);
  const commit = useCallback(() => {
    if (!init.current || restoring.current) return;
    if (scheduled.current) { clearTimeout(scheduled.current); scheduled.current = null; }
    const scene = capture();
    if (!scene) return;
    const current = timeline.current.scenes[timeline.current.index];
    if (current && current.drawing === scene.drawing && JSON.stringify(current.images) === JSON.stringify(scene.images) && JSON.stringify(current.instruments) === JSON.stringify(scene.instruments)) return;
    const scenes = timeline.current.scenes.slice(0, timeline.current.index + 1);
    scenes.push(scene);
    if (scenes.length > 24) scenes.shift();
    timeline.current = { scenes, index: scenes.length - 1 };
    updateFlags();
    persist(scene);
  }, [capture, persist, updateFlags]);
  const apply = useCallback(async (scene: BoardScene) => {
    const token = ++generation.current;
    restoring.current = true;
    if (scheduled.current) { clearTimeout(scheduled.current); scheduled.current = null; }
    latest.current = { images: scene.images, instruments: scene.instruments };
    setImages(scene.images);
    setInstruments(scene.instruments);
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (canvas && context) {
      await new Promise<void>((resolve) => {
        const image = new Image();
        image.onload = () => {
          if (token === generation.current) {
            context.globalCompositeOperation = 'source-over';
            context.clearRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
          }
          resolve();
        };
        image.onerror = () => resolve();
        image.src = scene.drawing;
      });
    }
    if (token === generation.current) restoring.current = false;
  }, [canvasRef, setImages, setInstruments]);

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    const blank = capture();
    if (!blank) return;
    void (async () => {
      let initial = blank;
      try {
        const saved = await readBoard<BoardScene>();
        if (saved && isBoardScene(saved)) initial = saved;
      } catch {
        // A blocked/unavailable local database leaves a usable blank board.
      }
      if (cancelled) return;
      timeline.current = { scenes: [initial], index: 0 };
      if (initial !== blank) await apply(initial);
      if (cancelled) return;
      init.current = true;
      setReady(true);
      setSaveState(initial !== blank ? 'تختهٔ ذخیره‌شده بازیابی شد' : 'تختهٔ جدید آماده است');
      updateFlags();
    })();
    return () => { cancelled = true; mounted.current = false; if (scheduled.current) clearTimeout(scheduled.current); };
  }, [apply, capture, updateFlags]);

  useEffect(() => {
    if (!ready || restoring.current) return;
    if (scheduled.current) clearTimeout(scheduled.current);
    scheduled.current = setTimeout(commit, 350);
    return () => { if (scheduled.current) clearTimeout(scheduled.current); };
  }, [images, instruments, ready, commit]);
  useEffect(() => {
    const flush = () => commit();
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    return () => { document.removeEventListener('visibilitychange', flush); window.removeEventListener('pagehide', flush); };
  }, [commit]);

  const undo = useCallback(async () => {
    if (!init.current || restoring.current) return;
    commit();
    if (timeline.current.index <= 0) return;
    const scene = timeline.current.scenes[--timeline.current.index];
    await apply(scene); updateFlags(); persist(scene);
  }, [apply, commit, persist, updateFlags]);
  const redo = useCallback(async () => {
    if (!init.current || restoring.current || timeline.current.index >= timeline.current.scenes.length - 1) return;
    const scene = timeline.current.scenes[++timeline.current.index];
    await apply(scene); updateFlags(); persist(scene);
  }, [apply, persist, updateFlags]);
  const restoreScene = useCallback(async (scene: BoardScene) => {
    if (!init.current || restoring.current || !isBoardScene(scene)) throw new Error('Invalid board backup');
    commit();
    await apply(scene);
    commit();
  }, [apply, commit]);
  return { ready, saveState, ...historyState, commit, undo, redo, capture, restoreScene };
}
