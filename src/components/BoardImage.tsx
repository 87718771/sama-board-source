import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, SyntheticEvent } from "react";
import "../styles/board-image.css";

export type BoardImageState = {
  id: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  aspectRatio?: number;
};

export type BoardImageProps = {
  image: BoardImageState;
  onChange: (id: string, patch: Partial<BoardImageState>) => void;
  onRemove: (id: string) => void;
  interactive: boolean;
};

type BoardSize = { width: number; height: number };
type Geometry = Pick<BoardImageState, "x" | "y" | "width" | "height">;
type Gesture = {
  kind: "move" | "resize";
  pointerId: number;
  target: HTMLElement;
  startX: number;
  startY: number;
  geometry: Geometry;
  ratio: number;
};

// Keep these in sync with the toolbar and handle in board-image.css.
// Reserve the same space in drawing mode so switching tools does not move images.
const MARGINS = { left: 4, top: 46, right: 16, bottom: 16 };
const CONTROLS_WIDTH = 110;
const MIN_WIDTH = 80;
const MIN_HEIGHT = 48;

const positive = (value: number | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;
const finite = (value: number, fallback = 0) => Number.isFinite(value) ? value : fallback;
const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(Math.max(value, minimum), Math.max(minimum, maximum));

function boardSpace(board: BoardSize) {
  // Compact boards still get usable bounds rather than negative dimensions.
  const left = Math.min(MARGINS.left, board.width / 4);
  const right = Math.min(MARGINS.right, board.width / 4);
  const top = Math.min(MARGINS.top, board.height / 3);
  const bottom = Math.min(MARGINS.bottom, board.height / 4);
  return {
    left,
    right,
    top,
    bottom,
    controlsWidth: Math.min(CONTROLS_WIDTH, board.width - left - right),
  };
}

function fitGeometry(image: Pick<BoardImageState, "x" | "y" | "width">, board: BoardSize, ratio: number): Geometry {
  const space = boardSpace(board);
  const maximum = Math.min(
    board.width - space.left - space.right,
    (board.height - space.top - space.bottom) * ratio,
  );
  const minimum = Math.min(maximum, Math.max(MIN_WIDTH, MIN_HEIGHT * ratio));
  const width = clamp(finite(image.width, 30) / 100 * board.width, minimum, maximum);
  const height = width / ratio;
  const x = clamp(finite(image.x) / 100 * board.width, space.left,
    board.width - space.right - Math.max(width, space.controlsWidth));
  const y = clamp(finite(image.y) / 100 * board.height, space.top,
    board.height - space.bottom - height);
  return {
    x: x / board.width * 100,
    y: y / board.height * 100,
    width: width / board.width * 100,
    // Legacy persistence/export field only; CSS never uses percentage height.
    height: height / board.height * 100,
  };
}

function resizeGeometry(geometry: Geometry, widthPercent: number, board: BoardSize, ratio: number): Geometry {
  const current = fitGeometry(geometry, board, ratio);
  const space = boardSpace(board);
  const x = current.x / 100 * board.width;
  const y = current.y / 100 * board.height;
  // Anchor the top-left corner while resizing, including near the board edges.
  const maximum = Math.min(
    board.width - space.right - x,
    (board.height - space.bottom - y) * ratio,
  );
  const minimum = Math.min(maximum, Math.max(MIN_WIDTH, MIN_HEIGHT * ratio));
  const width = clamp(widthPercent / 100 * board.width, minimum, maximum);
  return { ...current, width: width / board.width * 100, height: width / ratio / board.height * 100 };
}

function releaseGesture(ref: { current: Gesture | null }) {
  const gesture = ref.current;
  ref.current = null;
  if (gesture?.target.hasPointerCapture(gesture.pointerId)) {
    gesture.target.releasePointerCapture(gesture.pointerId);
  }
}

export function BoardImage({ image, onChange, onRemove, interactive }: BoardImageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const [board, setBoard] = useState<BoardSize | null>(null);
  const [natural, setNatural] = useState<{ src: string; ratio: number } | null>(null);

  useLayoutEffect(() => {
    const host = rootRef.current?.parentElement;
    if (!host) return;
    const measure = () => {
      const rect = host.getBoundingClientRect();
      const width = host.clientWidth || rect.width;
      const height = host.clientHeight || rect.height;
      if (!positive(width) || !positive(height)) return;
      setBoard((previous) => previous?.width === width && previous.height === height
        ? previous : { width, height });
    };
    measure();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(measure);
      observer.observe(host);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (!interactive) releaseGesture(gestureRef);
  }, [interactive]);

  useEffect(() => {
    releaseGesture(gestureRef);
    return () => releaseGesture(gestureRef);
  }, [image.id, image.src]);

  const knownRatio = positive(image.aspectRatio) ? image.aspectRatio
    : natural?.src === image.src ? natural.ratio : undefined;
  // A legacy placeholder is physical (pixels/pixels), not width% / height%.
  // It is replaced by the image's natural ratio as soon as onLoad fires.
  const legacyRatio = board && positive(image.width) && positive(image.height)
    ? image.width * board.width / (image.height * board.height) : undefined;
  const ratio = knownRatio ?? (positive(legacyRatio) ? legacyRatio : 1);
  const geometry = board ? fitGeometry(image, board, ratio) : {
    x: finite(image.x), y: finite(image.y), width: finite(image.width, 30), height: finite(image.height),
  };

  // Re-fit on intrinsic load and board/fullscreen changes. Keeping legacy height
  // updated makes callers that persist or export that field remain compatible.
  useEffect(() => {
    if (!board || !knownRatio) return;
    const fitted = fitGeometry(image, board, knownRatio);
    const changed = (Object.keys(fitted) as Array<keyof Geometry>)
      .some((key) => !Number.isFinite(image[key]) || Math.abs(fitted[key] - image[key]) > 0.001);
    if (changed || !positive(image.aspectRatio)) {
      onChange(image.id, { ...fitted, aspectRatio: knownRatio });
    }
  }, [board, knownRatio, image.id, image.x, image.y, image.width, image.height, image.aspectRatio, onChange]);

  const onLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const loaded = event.currentTarget;
    if (!positive(loaded.naturalWidth) || !positive(loaded.naturalHeight)) return;
    const nextRatio = loaded.naturalWidth / loaded.naturalHeight;
    setNatural({ src: image.src, ratio: nextRatio });
    if (!positive(image.aspectRatio)) {
      onChange(image.id, {
        ...(board ? fitGeometry(image, board, nextRatio) : {}),
        aspectRatio: nextRatio,
      });
    }
  };

  const startGesture = (event: PointerEvent<HTMLElement>, kind: Gesture["kind"]) => {
    if (!interactive || !board || !event.isPrimary || event.button !== 0 || gestureRef.current) return;
    if (kind === "move" && event.target instanceof Element && event.target.closest("button")) return;
    event.preventDefault();
    event.stopPropagation();
    rootRef.current?.focus({ preventScroll: true });
    const target = event.currentTarget;
    gestureRef.current = {
      kind, pointerId: event.pointerId, target,
      startX: event.clientX, startY: event.clientY, geometry, ratio,
    };
    target.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!interactive || !gesture || event.pointerId !== gesture.pointerId || !board) return;
    const rect = rootRef.current?.parentElement?.getBoundingClientRect();
    if (!rect || !positive(rect.width) || !positive(rect.height)) return;
    event.preventDefault();
    event.stopPropagation();
    const dx = (event.clientX - gesture.startX) / rect.width * board.width;
    const dy = (event.clientY - gesture.startY) / rect.height * board.height;
    if (gesture.kind === "move") {
      onChange(image.id, fitGeometry({
        ...gesture.geometry,
        x: gesture.geometry.x + dx / board.width * 100,
        y: gesture.geometry.y + dy / board.height * 100,
      }, board, gesture.ratio));
    } else {
      // Project onto the aspect-ratio diagonal. Either axis can shrink the
      // image, even when the other axis is stationary (unlike Math.max(dx,dy)).
      const inverseRatio = 1 / gesture.ratio;
      const deltaWidth = (dx + dy * inverseRatio) / (1 + inverseRatio * inverseRatio);
      onChange(image.id, resizeGeometry(gesture.geometry,
        gesture.geometry.width + deltaWidth / board.width * 100, board, gesture.ratio));
    }
  };

  const stopGesture = (event: PointerEvent<HTMLElement>) => {
    if (gestureRef.current?.pointerId !== event.pointerId) return;
    event.stopPropagation();
    releaseGesture(gestureRef);
  };

  const onLostPointerCapture = (event: PointerEvent<HTMLElement>) => {
    if (gestureRef.current?.pointerId === event.pointerId) gestureRef.current = null;
  };

  const resize = (factor: number) => {
    if (!interactive || !board) return;
    onChange(image.id, resizeGeometry(geometry, geometry.width * factor, board, ratio));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof Element && event.target.closest("button, input, textarea, select, [contenteditable='true']")) return;
    const step = event.shiftKey ? 5 : 1;
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
    };
    const direction = directions[event.key];
    if (direction && board) {
      event.preventDefault();
      event.stopPropagation();
      onChange(image.id, fitGeometry({ ...geometry, x: geometry.x + direction[0], y: geometry.y + direction[1] }, board, ratio));
    } else if (["+", "=", "-", "_", "Delete", "Backspace"].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Delete" || event.key === "Backspace") onRemove(image.id);
      else resize(event.key === "+" || event.key === "=" ? 1.1 : 1 / 1.1);
    }
  };

  const space = board ? boardSpace(board) : null;

  return (
    <div
      ref={rootRef}
      className={`whiteboard-image-item${interactive ? " is-interactive" : ""}`}
      data-image-id={image.id}
      style={{
        left: `${geometry.x}%`, top: `${geometry.y}%`, width: `${geometry.width}%`,
        height: "auto", aspectRatio: knownRatio ?? legacyRatio,
        pointerEvents: interactive ? "auto" : "none",
      }}
      role="group"
      aria-label="تصویر واردشده روی تخته"
      aria-keyshortcuts={interactive ? "ArrowUp ArrowDown ArrowLeft ArrowRight + - Delete" : undefined}
      tabIndex={interactive ? 0 : -1}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => startGesture(event, "move")}
      onPointerMove={onPointerMove}
      onPointerUp={stopGesture}
      onPointerCancel={stopGesture}
      onLostPointerCapture={onLostPointerCapture}
    >
      <img key={image.src} src={image.src} alt="تصویر واردشده روی تخته" draggable={false} onLoad={onLoad} />
      {interactive && <>
        <div
          className="whiteboard-image-controls"
          data-export-ignore="true"
          style={{ width: space?.controlsWidth, top: space ? -(space.top - 4) : undefined }}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          <button type="button" className="whiteboard-image-increase" aria-label="بزرگ‌تر کردن تصویر" title="بزرگ‌تر (+)" data-export-ignore="true" onClick={() => resize(1.1)}>+</button>
          <button type="button" className="whiteboard-image-decrease" aria-label="کوچک‌تر کردن تصویر" title="کوچک‌تر (−)" data-export-ignore="true" onClick={() => resize(1 / 1.1)}>−</button>
          <button type="button" className="whiteboard-image-remove" aria-label="حذف تصویر" title="حذف تصویر" data-export-ignore="true" onClick={() => onRemove(image.id)}>×</button>
        </div>
        <button
          type="button"
          className="whiteboard-image-resize"
          aria-label="تغییر اندازه تصویر"
          title="برای تغییر اندازه بکشید"
          data-export-ignore="true"
          onPointerDown={(event) => startGesture(event, "resize")}
          onLostPointerCapture={onLostPointerCapture}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            if (["ArrowRight", "ArrowDown", "+", "=", "ArrowLeft", "ArrowUp", "-", "_"].includes(event.key)) {
              event.preventDefault();
              event.stopPropagation();
              resize(["ArrowRight", "ArrowDown", "+", "="].includes(event.key) ? 1.1 : 1 / 1.1);
            }
          }}
        />
      </>}
    </div>
  );
}
