import { useRef, useState } from "react";
import { Eraser, Pencil, RotateCcw } from "lucide-react";
import { ResetButton } from "./ToolControls";

export function PenEraserTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"pen" | "eraser">("pen");
  const [color, setColor] = useState("#2f9e8f");
  const [size, setSize] = useState(6);
  const drawing = useRef(false);
  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const box = canvas.getBoundingClientRect();
    return { x: (event.clientX - box.left) * (canvas.width / box.width), y: (event.clientY - box.top) * (canvas.height / box.height) };
  };
  const start = (event: React.PointerEvent<HTMLCanvasElement>) => { drawing.current = true; canvasRef.current?.setPointerCapture(event.pointerId); const ctx = canvasRef.current?.getContext("2d"); if (ctx) { const p = point(event); ctx.beginPath(); ctx.moveTo(p.x, p.y); } };
  const draw = (event: React.PointerEvent<HTMLCanvasElement>) => { if (!drawing.current) return; const ctx = canvasRef.current?.getContext("2d"); if (!ctx) return; const p = point(event); ctx.globalCompositeOperation = mode === "eraser" ? "destination-out" : "source-over"; ctx.lineTo(p.x, p.y); ctx.strokeStyle = color; ctx.lineWidth = mode === "eraser" ? size * 3 : size; ctx.lineCap = "round"; ctx.stroke(); };
  const end = () => { drawing.current = false; };
  const reset = () => { const canvas = canvasRef.current; const ctx = canvas?.getContext("2d"); if (canvas && ctx) { ctx.clearRect(0, 0, canvas.width, canvas.height); } };
  return <div className="tool-workbench shared-board-workbench"><div className="tool-toolbar"><div className="tool-toolbar__group"><button className={`tool-choice ${mode === "pen" ? "is-active" : ""}`} type="button" onClick={() => setMode("pen")}><Pencil size={16} />قلم</button><button className={`tool-choice ${mode === "eraser" ? "is-active" : ""}`} type="button" onClick={() => setMode("eraser")}><Eraser size={16} />پاک‌کن</button><label className="color-choice">رنگ <input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label><label className="mini-range">اندازه <input type="range" min="2" max="18" value={size} onChange={(event) => setSize(Number(event.target.value))} /></label></div><ResetButton onClick={reset} /></div><canvas ref={canvasRef} className="drawing-board" width="900" height="360" onPointerDown={start} onPointerMove={draw} onPointerUp={end} onPointerLeave={end} aria-label="بوم رسم تعاملی" /><p className="tool-hint"><RotateCcw size={15} /> برای شروع، انگشت یا نشانگر را روی تخته بکش.</p></div>;
}
