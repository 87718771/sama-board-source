import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import {
  ArrowLeftRight,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Copy,
  Compass,
  Clock3,
  Download,
  Eraser,
  Expand,
  Grid3X3,
  Save,
  Image as ImageIcon,
  LockKeyhole,
  MousePointer2,
  Palette,
  Pencil,
  Ruler,
  Redo2,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
  Share2,
  Shapes,
  Target,
  Triangle,
  Type,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";
import { publicAssetUrl } from "../lib/publicAssetUrl";
import { BoardInstrument, type BoardInstrumentState, type InstrumentKind, type PlaceValueModel } from "../components/BoardInstrument";
import { BoardImage, type BoardImageState } from "../components/BoardImage";
import { useBoardHistory } from "../hooks/useBoardHistory";
import { isBoardScene } from "../lib/boardScene";
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const boardPrompts = ["انتخاب وسیله: جابه‌جایی", "دستگیره‌های خود وسیله: اندازه، چرخش و حذف", "نوار بالا: تکثیر وسیله انتخاب‌شده"];

export function WhiteboardPage() {
  const boardHostRef = useRef<HTMLElement>(null);
  const boardSurfaceRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const drawing = useRef(false);
  const activePointer = useRef<number | null>(null);
  const [mode, setMode] = useState<"pen" | "eraser" | "pointer">("pen");
  const [color, setColor] = useState("#28354b");
  const [size, setSize] = useState(5);
  const [instrumentsOpen, setInstrumentsOpen] = useState(false);
  const [instruments, setInstruments] = useState<BoardInstrumentState[]>([]);
  const [selectedInstrumentId, setSelectedInstrumentId] = useState<string | null>(null);
  const [boardImages, setBoardImages] = useState<BoardImageState[]>([]);
  const [status, setStatus] = useState("آماده نوشتن روی تخته");
  const [exporting, setExporting] = useState(false);
  const [cropImage, setCropImage] = useState<{ src: string; type: string; width: number; height: number } | null>(null);
  const [crop, setCrop] = useState({ left: 0, top: 0, right: 100, bottom: 100 });
  const [pdfViewer, setPdfViewer] = useState<{ pdf: PDFDocumentProxy; name: string; page: number; url: string } | null>(null);
  const [pdfRendering, setPdfRendering] = useState(false);
  const [pdfZoom, setPdfZoom] = useState(1);
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const history = useBoardHistory(canvasRef, boardImages, instruments, setBoardImages, setInstruments);

  const getPoint = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const box = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) * (canvas.width / box.width),
      y: (event.clientY - box.top) * (canvas.height / box.height),
    };
  };

  const saveSnapshot = history.commit;
  const undo = async () => { await history.undo(); setStatus("آخرین تغییر برگردانده شد"); };
  const redo = async () => { await history.redo(); setStatus("تغییر دوباره اعمال شد"); };

  const start = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!history.ready || mode === "pointer" || drawing.current || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    saveSnapshot();
    drawing.current = true;
    activePointer.current = event.pointerId;
    canvasRef.current?.setPointerCapture(event.pointerId);
    const context = canvasRef.current?.getContext("2d");
    if (context) {
      const point = getPoint(event);
      context.globalCompositeOperation = mode === "eraser" ? "destination-out" : "source-over";
      context.strokeStyle = color;
      context.fillStyle = color;
      context.lineWidth = mode === "eraser" ? size * 4 : size;
      context.lineCap = "round";
      context.lineJoin = "round";
      // A tap should leave a visible dot (or erase a dot), not require movement.
      context.beginPath();
      context.arc(point.x, point.y, context.lineWidth / 2, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(point.x, point.y);
    }
  };

  const draw = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || activePointer.current !== event.pointerId) return;
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const point = getPoint(event);
    context.lineTo(point.x, point.y);
    context.globalCompositeOperation = mode === "eraser" ? "destination-out" : "source-over";
    context.strokeStyle = color;
    context.lineWidth = mode === "eraser" ? size * 4 : size;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();
  };

  const finish = () => {
    if (!drawing.current) return;
    drawing.current = false;
    activePointer.current = null;
    saveSnapshot();
  };

  const reset = () => {
    if (!window.confirm("نوشته‌های تخته پاک شوند؟ تصاویر و وسایل باقی می‌مانند و می‌توانید با «برگشت» نوشته‌ها را بازیابی کنید.")) return;
    saveSnapshot();
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) {
      context.globalCompositeOperation = "source-over";
      context.clearRect(0, 0, canvas.width, canvas.height);
      saveSnapshot();
      setStatus("تخته پاک شد؛ نشان سما سروستان حفظ شده است");
    }
  };

  const addImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) { setStatus("تصویر معتبر با حجم حداکثر ۱۰ مگابایت انتخاب کنید"); return; }
    const reader = new FileReader();
    reader.onerror = () => setStatus("خواندن تصویر ممکن نشد");
    reader.onload = () => {
      const image = new window.Image();
      image.onerror = () => setStatus("این تصویر قابل نمایش نیست؛ PNG یا JPG امتحان کنید");
      image.onload = () => {
        setCropImage({ src: String(reader.result), type: file.type, width: image.width, height: image.height });
        setCrop({ left: 0, top: 0, right: 100, bottom: 100 });
        setStatus("ناحیهٔ دلخواه تصویر را مشخص کنید و سپس «برش و افزودن» را بزنید");
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const updateBoardImage = (id: string, patch: Partial<BoardImageState>) => {
    setBoardImages((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  };

  const removeBoardImage = (id: string) => {
    setBoardImages((items) => items.filter((item) => item.id !== id));
    setStatus("تصویر از تخته حذف شد");
  };

  const addCroppedImage = () => {
    if (!cropImage) return;
    const source = new window.Image();
    source.onload = () => {
      const sx = Math.round(source.naturalWidth * crop.left / 100);
      const sy = Math.round(source.naturalHeight * crop.top / 100);
      const sw = Math.max(1, Math.round(source.naturalWidth * (crop.right - crop.left) / 100));
      const sh = Math.max(1, Math.round(source.naturalHeight * (crop.bottom - crop.top) / 100));
      const scale = Math.min(1, 2048 / sw, 2048 / sh);
      const prepared = document.createElement("canvas");
      prepared.width = Math.max(1, Math.round(sw * scale));
      prepared.height = Math.max(1, Math.round(sh * scale));
      prepared.getContext("2d")?.drawImage(source, sx, sy, sw, sh, 0, 0, prepared.width, prepared.height);
      const src = prepared.toDataURL(cropImage.type === "image/jpeg" ? "image/jpeg" : "image/png", .92);
      const box = canvasRef.current?.getBoundingClientRect();
      const aspectRatio = sw / sh;
      let width = 42;
      let height = box ? width / aspectRatio * box.width / box.height : 42 / aspectRatio;
      if (height > 68) { width *= 68 / height; height = 68; }
      setBoardImages((items) => [...items, { id: crypto.randomUUID(), src, aspectRatio, x: (100 - width) / 2, y: (100 - height) / 2, width, height }]);
      setCropImage(null);
      setMode("pointer");
      setStatus("تصویر برش‌خورده اضافه شد؛ با دستگیرهٔ گوشه اندازه را تغییر دهید");
    };
    source.src = cropImage.src;
  };

  const openPdf = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) { setStatus("فقط فایل PDF انتخاب کنید"); return; }
    if (file.size > 30 * 1024 * 1024) { setStatus("PDF باید کمتر از ۳۰ مگابایت باشد"); return; }
    try {
      const url = URL.createObjectURL(file);
      const pdf = await getDocument({ url }).promise;
      setPdfZoom(1);
      setPdfViewer({ pdf, name: file.name, page: 1, url });
      setStatus(`کتاب «${file.name}» آمادهٔ ورق‌زدن است`);
    } catch { setStatus("خواندن PDF ممکن نشد؛ فایل سالم و بدون رمز انتخاب کنید"); }
  };

  useEffect(() => {
    let cancelled = false;
    const renderPdfPage = async () => {
      if (!pdfViewer || !pdfCanvasRef.current) return;
      setPdfRendering(true);
      try {
      const page = await pdfViewer.pdf.getPage(pdfViewer.page);
      const base = page.getViewport({ scale: 1 });
        const scale = Math.min(2.4, (920 / base.width) * pdfZoom);
        const viewport = page.getViewport({ scale });
        const canvas = pdfCanvasRef.current;
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
      } catch { if (!cancelled) setStatus("نمایش این صفحهٔ PDF ممکن نشد"); }
      if (!cancelled) setPdfRendering(false);
    };
    void renderPdfPage();
    return () => { cancelled = true; };
  }, [pdfViewer, pdfZoom]);

  useEffect(() => () => { if (pdfViewer?.url) URL.revokeObjectURL(pdfViewer.url); }, [pdfViewer?.url]);

  const addPdfPageToBoard = () => {
    const canvas = pdfCanvasRef.current;
    if (!canvas || !pdfViewer) return;
    const src = canvas.toDataURL("image/png");
    const aspectRatio = canvas.width / canvas.height;
    const box = canvasRef.current?.getBoundingClientRect();
    let width = 58;
    let height = box ? width / aspectRatio * box.width / box.height : 58 / aspectRatio;
    if (height > 72) { width *= 72 / height; height = 72; }
    setBoardImages((items) => [...items, { id: crypto.randomUUID(), src, aspectRatio, x: (100 - width) / 2, y: (100 - height) / 2, width, height }]);
    setMode("pointer");
    setPdfViewer(null);
    setStatus(`صفحهٔ ${pdfViewer.page} انتخاب شد؛ اکنون با حالت انتخاب آن را جابه‌جا یا اندازه‌گذاری کنید`);
  };

  const shareBoard = async () => {
    const shareData = { title: "تخته هوشمند ریاضی سما سروستان", text: "تخته آزاد ریاضی", url: window.location.href };
    try {
      if (navigator.share) { await navigator.share(shareData); setStatus("لینک برنامه اشتراک‌گذاری شد؛ نوشته‌ها و تصاویر شما همراه لینک فرستاده نمی‌شوند"); }
      else {
        await navigator.clipboard.writeText(window.location.href);
        setStatus("لینک برنامه کپی شد؛ برای فرستادن نوشته‌ها خروجی تصویر یا فایل پشتیبان بگیرید");
      }
    } catch {
      setStatus("اشتراک‌گذاری لغو شد");
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await boardHostRef.current?.closest(".whiteboard-page")?.requestFullscreen();
    } catch {
      setStatus("تمام‌صفحه در این مرورگر در دسترس نیست");
    }
  };

  const download = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = name; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const saveBackup = () => {
    history.commit();
    const scene = history.capture();
    if (!scene) return;
    download(new Blob([JSON.stringify(scene)], { type: "application/json" }), "sama-mathboard-backup.json");
    setStatus("فایل پشتیبان شامل نوشته‌ها، تصاویر و وسایل دریافت شد");
  };
  const restoreBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > 30 * 1024 * 1024) throw new Error("Backup too large");
      const scene: unknown = JSON.parse(await file.text());
      if (!isBoardScene(scene)) throw new Error("Invalid backup");
      if (!window.confirm("فایل پشتیبان جایگزین تختهٔ فعلی شود؟ با «برگشت» می‌توانید تختهٔ فعلی را بازیابی کنید.")) return;
      await history.restoreScene(scene);
      setMode("pointer");
      setStatus("فایل پشتیبان بازیابی شد");
    } catch { setStatus("این فایل پشتیبان معتبر نیست یا بیش از ۳۰ مگابایت است"); }
  };
  const exportImage = async () => {
    const surface = boardSurfaceRef.current;
    if (!surface || exporting) return;
    setExporting(true);
    setStatus("در حال آماده‌سازی تصویر تخته…");
    try {
      const { toBlob } = await import("html-to-image");
      const blob = await toBlob(surface, {
        pixelRatio: Math.min(2, 1800 / surface.clientWidth), backgroundColor: "#fffefd", cacheBust: true,
        filter: (node) => !(node instanceof Element && node.matches("[data-export-ignore], .board-instrument__head, .board-instrument__controls, .board-instrument__rotation-control, .board-instrument__angle-control, .board-instrument__resize, .board-instrument__rotate-handle, .whiteboard-canvas__hint, .whiteboard-expand-button")),
      });
      if (!blob) throw new Error("Image export unavailable");
      download(blob, "sama-mathboard.png");
      setStatus("تصویر کامل تخته دریافت شد");
    } catch {
      setStatus("خروجی تصویر در این مرورگر ممکن نشد؛ فایل پشتیبان بگیرید");
    } finally { setExporting(false); }
  };

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest("input, textarea, [contenteditable=true]")) return;
      if (event.key === "Escape") setInstrumentsOpen(false);
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.key.toLowerCase() === "z") { event.preventDefault(); if (event.shiftKey) void history.redo(); else void history.undo(); }
      if (event.key.toLowerCase() === "y") { event.preventDefault(); void history.redo(); }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [history.undo, history.redo]);

  const chooseMode = (nextMode: "pen" | "eraser" | "pointer") => {
    finish();
    if (nextMode === "pen" || nextMode === "eraser") setInstrumentsOpen(false);
    setMode(nextMode);
    setStatus(nextMode === "pen" ? "قلم فعال است" : nextMode === "eraser" ? "پاک‌کن فعال است" : "حالت انتخاب فعال است");
  };

  const addInstrument = (kind: InstrumentKind, placeValueModel?: PlaceValueModel, cuisenaireValue?: 1 | 10 | 100 | 1000) => {
    const offset = instruments.length % 4;
    const box = canvasRef.current?.getBoundingClientRect();
    const edge = box?.width ? Math.min(50, 160 / box.width * 100) : 25;
    const initialScale = box?.height ? Math.max(.55, Math.min(1, (box.height - 36) / 420)) : 1;
    const fractionMate = kind === "fraction" ? instruments.find((item) => item.kind === "fractionCalculator") : kind === "fractionCalculator" ? instruments.find((item) => item.kind === "fraction") : undefined;
    const sideBySide = (box?.width ?? window.innerWidth) >= 1180;
    const tabletCanvas = (box?.width ?? window.innerWidth) >= 560 && !sideBySide;
    const compactCalculatorY = tabletCanvas ? 88 : 0;
    const compactCalculatorX = tabletCanvas ? 50 : 72;
    const pairedPosition = fractionMate ? { x: sideBySide ? kind === "fraction" ? 26 : 78 : kind === "fraction" ? 50 : compactCalculatorX, y: sideBySide ? 50 : kind === "fraction" ? 22 : compactCalculatorY } : undefined;
    if (fractionMate) {
      const matePosition = { x: sideBySide ? fractionMate.kind === "fraction" ? 26 : 78 : fractionMate.kind === "fraction" ? 50 : compactCalculatorX, y: sideBySide ? 50 : fractionMate.kind === "fraction" ? 22 : compactCalculatorY };
      setInstruments((items) => items.map((item) => item.id === fractionMate.id ? { ...item, ...matePosition } : item));
    }
    const makeInstrument = (suffix: string, index = offset, cuisenaireBlocks?: number[]): BoardInstrumentState => ({
      id: `${kind}-${Date.now()}-${suffix}`,
      kind,
      x: kind === "cuisenaire" ? [16, 84, 16, 84][index] : pairedPosition?.x ?? Math.max(edge, Math.min(100 - edge, 22 + index * 18)),
      y: kind === "cuisenaire" ? [16, 16, 84, 84][index] : pairedPosition?.y ?? 50,
      scale: kind === "cuisenaire" ? Math.min(initialScale, .58) : kind === "fraction" && sideBySide ? Math.min(initialScale, .88) : kind === "fraction" && tabletCanvas ? Math.min(initialScale, .8) : initialScale,
      rotation: 0,
      compassAngle: 60,
      measurementAngle: 60,
      cubeOpen: false,
      cuisenaireLevel: 0,
      cuisenaireBlocks,
      placeValueModel,
      text: kind === "text" ? "" : undefined,
      fontSize: kind === "text" ? 30 : undefined,
      divisionDividend: kind === "division" ? "" : undefined,
      divisionDivisor: kind === "division" ? "" : undefined,
      divisionNotes: kind === "division" ? "" : undefined,
      clockHour: kind === "clock" ? 3 : undefined,
      clockMinute: kind === "clock" ? 0 : undefined,
      clockSecond: kind === "clock" ? 0 : undefined,
      clockFaceSize: kind === "clock" ? window.innerWidth < 560 ? 190 : 228 : undefined,
      clockShowHands: kind === "clock" ? true : undefined,
      clockShowDigital: kind === "clock" ? true : undefined,
      clockShowHandles: kind === "clock" ? false : undefined,
      clockMinuteStep: kind === "clock" ? 5 : undefined,
      clockRunning: kind === "clock" ? false : undefined,
      clockHourColor: kind === "clock" ? "#d66375" : undefined,
      clockMinuteColor: kind === "clock" ? "#3d76bd" : undefined,
      fractionModel: kind === "fraction" ? "circle" : undefined,
      fractionNumerator: kind === "fraction" ? 1 : undefined,
      fractionDenominator: kind === "fraction" ? 4 : undefined,
      fractionFilled: kind === "fraction" ? [0] : undefined,
      fractionColor: kind === "fraction" ? "#6b58c9" : undefined,
      fractionOrientation: kind === "fraction" ? "horizontal" : undefined,
      rulerOrientation: kind === "rulerCm" || kind === "rulerMm" ? "horizontal" : undefined,
      rulerLocked: kind === "rulerCm" || kind === "rulerMm" ? false : undefined,
      rulerVisible: kind === "rulerCm" || kind === "rulerMm" ? true : undefined,
    });
    const added = kind === "cuisenaire"
      ? [makeInstrument(`level-${cuisenaireValue ?? 1}`, offset, [cuisenaireValue ?? 1])]
      : [makeInstrument("single")];
    setInstruments((items) => [...items, ...added]);
    setSelectedInstrumentId(added[0].id);
    setInstrumentsOpen(false);
    setMode("pointer");
    const names: Record<InstrumentKind, string> = { ruler: "خط‌کش", rulerCm: "خط‌کش سانتی‌متری", rulerMm: "خط‌کش میلی‌متری", protractor: "نقاله", triangle: "گونیا ۴۵–۴۵–۹۰", triangle3060: "گونیا ۳۰–۶۰–۹۰", compass: "پرگار", numberLine: "محور اعداد", pattern: "الگوی شکل‌ها", shapes: "مجموعه شکل‌ها", cube: "مکعب سه‌بعدی", cuisenaire: `کوییزنر ${cuisenaireValue ? cuisenaireValue.toLocaleString("fa-IR") : ""}`, placeValue: "جدول ارزش مکانی", text: "متن", division: "تقسیم چکشی", clock: "ساعت آموزشی", fraction: "کسر تصویری", fractionCalculator: "محاسبات کسرها" };
    setStatus(`${names[kind]} روی تخته قرار گرفت؛ دستگیره‌های اندازه، چرخش و حذف فقط روی وسیلهٔ انتخاب‌شده دیده می‌شوند`);
  };

  const updateInstrument = (id: string, patch: Partial<BoardInstrumentState>) => {
    setInstruments((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  };

  const duplicateInstrument = (id: string) => {
    const source = instruments.find((item) => item.id === id);
    if (!source) return;
    const duplicateId = `${source.kind}-${Date.now()}-${instruments.length}`;
    setInstruments((items) => {
      if (!items.some((item) => item.id === id)) return items;
      return [...items, { ...source, id: duplicateId, x: Math.min(88, source.x + 8), y: Math.min(84, source.y + 8) }];
    });
    setSelectedInstrumentId(duplicateId);
    setStatus("وسیله تکثیر شد؛ نسخه جدید را روی تخته جابه‌جا کنید");
  };

  const duplicateSelectedInstrument = () => {
    if (selectedInstrumentId) duplicateInstrument(selectedInstrumentId);
  };

  const removeInstrument = (id: string) => {
    setInstruments((items) => items.filter((item) => item.id !== id));
    setSelectedInstrumentId((selected) => selected === id ? null : selected);
  };

  return (
    <div className={`whiteboard-page whiteboard-page--${mode}`}>
      <header className="whiteboard-topbar">
        <div className="whiteboard-topbar__history" aria-label="تاریخچه مرورگر">
          <button type="button" aria-label="صفحه قبل" onClick={() => window.history.back()}><ArrowRight size={18} /></button>
          <button type="button" aria-label="صفحه بعد" onClick={() => window.history.forward()}><ArrowLeft size={18} /></button>
        </div>
        <Link to="/board" className="whiteboard-brand" aria-label="تخته آزاد سما سروستان"><BrandMark linked={false} /></Link>
        <div className="whiteboard-topbar__title">
          <h1>تخته هوشمند ریاضی دبستان سما سروستان</h1>
          <span>محیط تعاملی آموزش ریاضی برای کلاس و خانه</span>
        </div>
        <span className="whiteboard-class-switcher">بدون نیاز به ثبت‌نام</span>
      </header>

      <main ref={boardHostRef} className="whiteboard-main" inert={!history.ready}>
        <section className="whiteboard-app-tools" aria-label="ابزارهای تخته">
          <button className={`whiteboard-app-tool whiteboard-app-tool--eraser ${mode === "eraser" ? "is-active" : ""}`} type="button" aria-pressed={mode === "eraser"} onClick={() => chooseMode("eraser")}><Eraser size={22} /><span>پاک‌کن</span></button>
          <button className="whiteboard-app-tool whiteboard-app-tool--image" type="button" onClick={() => imageInputRef.current?.click()}><ImageIcon size={22} /><span>تصویر</span></button>
          <button className="whiteboard-app-tool whiteboard-app-tool--text" type="button" onClick={() => addInstrument("text")}><Type size={22} /><span>متن</span></button>
          <button className="whiteboard-app-tool whiteboard-app-tool--book" type="button" onClick={() => pdfInputRef.current?.click()}><BookOpen size={22} /><span>کتاب درسی PDF</span></button>
          <button className={`whiteboard-app-tool whiteboard-app-tool--instruments ${instrumentsOpen ? "is-active" : ""}`} type="button" aria-pressed={instrumentsOpen} onClick={() => setInstrumentsOpen((open) => !open)}><Ruler size={22} /><span>وسایل ترسیم</span></button>
          <Link className="whiteboard-app-tool whiteboard-app-tool--place-value" to="/tool/place-value-smart" aria-label="باز کردن جدول ارزش مکانی هوشمند"><Grid3X3 size={22} /><span>جدول ارزش مکانی</span></Link>
          <button className="whiteboard-app-tool whiteboard-app-tool--palette" type="button" onClick={() => document.getElementById("whiteboard-color")?.click()}><Palette size={22} /><span>رنگ‌ها</span></button>
          <button className="whiteboard-app-tool whiteboard-app-tool--undo" type="button" onClick={undo} disabled={!history.canUndo} aria-label="برگشت آخرین تغییر" title="Ctrl+Z"><Undo2 size={22} /><span>برگشت</span></button>
          <button className="whiteboard-app-tool whiteboard-app-tool--redo" type="button" onClick={redo} disabled={!history.canRedo} aria-label="اعمال دوباره تغییر" title="Ctrl+Shift+Z"><Redo2 size={22} /><span>دوباره</span></button>
          <button className="whiteboard-app-tool whiteboard-app-tool--export" type="button" onClick={exportImage} disabled={exporting}><Download size={22} /><span>{exporting ? "در حال دریافت…" : "خروجی تصویر"}</span></button>
          <button className="whiteboard-app-tool whiteboard-app-tool--save" type="button" onClick={saveBackup}><Save size={22} /><span>فایل پشتیبان</span></button>
          <button className="whiteboard-app-tool whiteboard-app-tool--restore" type="button" onClick={() => backupInputRef.current?.click()}><Upload size={22} /><span>بازیابی فایل</span></button>
        </section>

        <nav className="whiteboard-learning-tools" aria-label="مسیرهای آموزش ریاضی">
          <Link to="/tool/coordinate-plane" className="whiteboard-learning-tool whiteboard-learning-tool--coordinate"><Target size={22} /><span><strong>محور مختصات</strong><small>نقطه، نشانی و تمرین</small></span><ArrowLeft size={16} /></Link>
          <Link to="/tool/number-line-common" className="whiteboard-learning-tool whiteboard-learning-tool--number"><ArrowLeftRight size={22} /><span><strong>محور اعداد</strong><small>۰ تا ۲۰، با فاصلهٔ بیشتر</small></span><ArrowLeft size={16} /></Link>
          <Link to="/tool/symmetry-lab" className="whiteboard-learning-tool whiteboard-learning-tool--symmetry"><Compass size={22} /><span><strong>آزمایشگاه تقارن</strong><small>محور، مرکز و بازتاب</small></span><ArrowLeft size={16} /></Link>
          <Link to="/tool/geometry-shapes" className="whiteboard-learning-tool whiteboard-learning-tool--geometry"><Shapes size={22} /><span><strong>حجم و گسترده‌ها</strong><small>چند شکل و گستردهٔ آن‌ها</small></span><ArrowLeft size={16} /></Link>
        </nav>

        <section className="whiteboard-prompt-row" aria-label="راهنمای بوم">
          <span className="whiteboard-lock"><LockKeyhole size={15} /> قلم: نوشتن روی تصویر</span>
          {boardPrompts.map((prompt) => <span className="whiteboard-prompt" key={prompt}>{prompt}</span>)}
        </section>

        <div className="whiteboard-toolbar" aria-label="کنترل‌های تخته">
          <div className="whiteboard-tools">
            <button type="button" className={mode === "pen" ? "is-active" : ""} aria-pressed={mode === "pen"} onClick={() => chooseMode("pen")}><Pencil size={19} />قلم</button>
            <button type="button" className={mode === "eraser" ? "is-active" : ""} aria-pressed={mode === "eraser"} onClick={() => chooseMode("eraser")}><Eraser size={19} />پاک‌کن</button>
            <button type="button" className={mode === "pointer" ? "is-active" : ""} aria-pressed={mode === "pointer"} onClick={() => chooseMode("pointer")}><MousePointer2 size={19} />انتخاب</button>
            <button type="button" className="whiteboard-duplicate-selected" onClick={duplicateSelectedInstrument} disabled={!selectedInstrumentId || !instruments.some((item) => item.id === selectedInstrumentId)} aria-label="تکثیر وسیله انتخاب‌شده" title="تکثیر وسیله انتخاب‌شده"><Copy size={18} />تکثیر</button>
            <label className="whiteboard-color" title="رنگ قلم"><input id="whiteboard-color" aria-label="رنگ قلم" type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label>
            <label className="whiteboard-size"><span>ضخامت</span><input aria-label="ضخامت قلم" type="range" min="2" max="18" value={size} onChange={(event) => setSize(Number(event.target.value))} /></label>
          </div>
          <div className="whiteboard-toolbar-actions">
            <button type="button" onClick={shareBoard} aria-label="اشتراک‌گذاری تخته"><Share2 size={18} /></button>
            <button type="button" onClick={toggleFullscreen} aria-label="تمام صفحه"><Expand size={18} /></button>
            <button type="button" className="whiteboard-clear" onClick={reset}>پاک‌کردن نوشته‌ها</button>
          </div>
        </div>

        {instrumentsOpen && (
          <aside className="whiteboard-instrument-panel" aria-label="وسایل ترسیم روی تخته">
            <div className="whiteboard-instrument-panel__head"><div><span className="whiteboard-kicker">وسایل قابل جابه‌جایی</span><h2>ابزار ترسیم</h2></div><button type="button" onClick={() => setInstrumentsOpen(false)} aria-label="بستن وسایل ترسیم"><X size={19} /></button></div>
            <p>با انتخاب هر وسیله، دستگیره‌های کوچک اندازه، چرخش و حذف روی خود آن ظاهر می‌شوند. برای تکثیر، از دکمهٔ «تکثیر» در نوار بالای تخته استفاده کنید. نقاله نیم‌دایره‌ای ۱۸۰ درجه است و بازشدگی پرگار جداگانه تنظیم می‌شود.</p>
            <div className="whiteboard-instrument-list">
              <button type="button" onClick={() => addInstrument("rulerCm")}><Ruler size={21} /><span>خط‌کش سانتی‌متری دقیق (۲۰ سانتی‌متر)</span></button>
              <button type="button" onClick={() => addInstrument("rulerMm")}><Ruler size={21} /><span>خط‌کش میلی‌متری دقیق (۲۰۰ میلی‌متر)</span></button>
              <button type="button" onClick={() => addInstrument("protractor")}><Compass size={21} /><span>نقاله</span></button>
              <button type="button" onClick={() => addInstrument("triangle")}><Triangle size={21} /><span>گونیا ۴۵–۴۵–۹۰</span></button>
              <button type="button" onClick={() => addInstrument("triangle3060")}><Triangle size={21} /><span>گونیا ۳۰–۶۰–۹۰</span></button>
              <button type="button" onClick={() => addInstrument("compass")}><Compass size={21} /><span>پرگار</span></button>
              <button type="button" onClick={() => addInstrument("numberLine")}><ArrowLeftRight size={21} /><span>محور اعداد</span></button>
              <button type="button" onClick={() => addInstrument("pattern")}><Shapes size={21} /><span>اشکال الگو</span></button>
              <button type="button" onClick={() => addInstrument("shapes")}><Shapes size={21} /><span>مجموعه شکل‌ها</span></button>
              <button type="button" onClick={() => addInstrument("cube")}><Shapes size={21} /><span>مکعب سه‌بعدی</span></button>
              <div className="cuisenaire-menu" aria-label="انتخاب کوییزنر">
                <span><Shapes size={21} />کوییزنر؛ فقط یک نوع را انتخاب کنید</span>
                <button type="button" onClick={() => addInstrument("cuisenaire", undefined, 1000)}>فقط هزارگان</button>
                <button type="button" onClick={() => addInstrument("cuisenaire", undefined, 100)}>فقط صدتایی</button>
                <button type="button" onClick={() => addInstrument("cuisenaire", undefined, 10)}>فقط ده‌تایی</button>
                <button type="button" onClick={() => addInstrument("cuisenaire", undefined, 1)}>فقط یکی</button>
              </div>
              <button type="button" onClick={() => addInstrument("text")}><Type size={21} /><span>متن با فونت بی‌کودک</span></button>
              <button type="button" onClick={() => addInstrument("division")}><Calculator size={21} /><span>تقسیم چکشی</span></button>
              <button type="button" onClick={() => addInstrument("clock")}><Clock3 size={21} /><span>ساعت آموزشی تعاملی</span></button>
              <button type="button" onClick={() => addInstrument("fraction")}><Shapes size={21} /><span>کسر تصویری</span></button>
              <button type="button" onClick={() => addInstrument("fractionCalculator")}><Calculator size={21} /><span>محاسبات کسرها</span></button>
            </div>
            {instruments.some((item) => item.kind === "rulerCm" || item.kind === "rulerMm") && <div className="ruler-manager" aria-label="مدیریت خط‌کش‌ها">
              <h3>نمایش خط‌کش‌ها</h3>
              {instruments.filter((item) => item.kind === "rulerCm" || item.kind === "rulerMm").map((ruler) => {
                const name = ruler.kind === "rulerCm" ? "خط‌کش سانتی‌متری" : "خط‌کش میلی‌متری";
                const visible = ruler.rulerVisible !== false;
                return <div className="ruler-manager__row" key={ruler.id}>
                  <span>{name}{ruler.rulerLocked ? "؛ قفل" : ""}</span>
                  <button type="button" aria-label={`${visible ? "مخفی‌کردن" : "نمایش"} ${name}`} onClick={() => updateInstrument(ruler.id, { rulerVisible: !visible })}>{visible ? "مخفی‌کردن" : "نمایش"}</button>
                </div>;
              })}
            </div>}
          </aside>
        )}

        <section ref={boardSurfaceRef} className="whiteboard-canvas-wrap" aria-label="تخته سفید تعاملی سما سروستان">
          <div className="whiteboard-watermark"><img src={publicAssetUrl("images/sama-sarvestan-emblem.png")} alt="" aria-hidden="true" /><span>سما سروستان</span></div>
          <canvas ref={canvasRef} className="whiteboard-canvas" width="1600" height="1050" onPointerDown={(event) => { setSelectedInstrumentId(null); start(event); }} onPointerMove={draw} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} aria-label="بوم تخته سفید قابل رسم" />
          <div className="whiteboard-images-layer" aria-label="تصاویر واردشده روی تخته">
            {boardImages.map((image) => <BoardImage key={image.id} image={image} interactive={mode === "pointer"} onChange={updateBoardImage} onRemove={removeBoardImage} />)}
          </div>
          <div className="whiteboard-instruments-layer" aria-label="وسایل واردشده روی تخته">
            {instruments.filter((instrument) => !((instrument.kind === "rulerCm" || instrument.kind === "rulerMm") && instrument.rulerVisible === false)).map((instrument) => <BoardInstrument key={instrument.id} instrument={instrument} selected={instrument.id === selectedInstrumentId} onSelect={setSelectedInstrumentId} onChange={updateInstrument} onRemove={removeInstrument} />)}
          </div>
          <button className="whiteboard-expand-button" type="button" onClick={toggleFullscreen} aria-label="باز کردن بوم در حالت تمام صفحه"><Expand size={20} /></button>
          <span className="whiteboard-canvas__hint" aria-live="polite">{status}</span>
        </section>
        <footer className="whiteboard-save-status" role="status"><span>{history.saveState}</span><span>تصاویر و نوشته‌ها فقط در مرورگر شما نگه‌داری می‌شوند</span></footer>
      </main>

      {cropImage && (
        <div className="whiteboard-modal-backdrop" role="presentation">
          <section className="whiteboard-modal crop-modal" role="dialog" aria-modal="true" aria-labelledby="crop-title">
            <div className="whiteboard-modal__head"><div><span className="whiteboard-kicker">ویرایش پیش از ورود</span><h2 id="crop-title">برش تصویر</h2></div><button type="button" onClick={() => setCropImage(null)} aria-label="بستن برش تصویر"><X size={20} /></button></div>
            <p>با چهار کنترل زیر حاشیهٔ تصویر را تنظیم کنید. فقط بخش انتخاب‌شده روی تخته قرار می‌گیرد.</p>
            <div className="crop-preview"><img src={cropImage.src} alt="پیش‌نمایش تصویر برای برش" style={{ clipPath: `inset(${crop.top}% ${100 - crop.right}% ${100 - crop.bottom}% ${crop.left}%)` }} /></div>
            <div className="crop-controls">
              <label>چپ <input type="range" min="0" max={Math.max(0, crop.right - 5)} value={crop.left} onChange={(e) => setCrop((v) => ({ ...v, left: Number(e.target.value) }))} /><output>{crop.left}%</output></label>
              <label>بالا <input type="range" min="0" max={Math.max(0, crop.bottom - 5)} value={crop.top} onChange={(e) => setCrop((v) => ({ ...v, top: Number(e.target.value) }))} /><output>{crop.top}%</output></label>
              <label>راست <input type="range" min={Math.min(95, crop.left + 5)} max="100" value={crop.right} onChange={(e) => setCrop((v) => ({ ...v, right: Number(e.target.value) }))} /><output>{crop.right}%</output></label>
              <label>پایین <input type="range" min={Math.min(95, crop.top + 5)} max="100" value={crop.bottom} onChange={(e) => setCrop((v) => ({ ...v, bottom: Number(e.target.value) }))} /><output>{crop.bottom}%</output></label>
            </div>
            <div className="whiteboard-modal__actions"><button type="button" className="button-secondary" onClick={() => setCrop({ left: 0, top: 0, right: 100, bottom: 100 })}>بازنشانی</button><button type="button" className="button-primary" onClick={addCroppedImage}>برش و افزودن به تخته</button></div>
          </section>
        </div>
      )}

      {pdfViewer && (
        <div className="whiteboard-modal-backdrop" role="presentation">
          <section className="whiteboard-modal pdf-modal" role="dialog" aria-modal="true" aria-labelledby="pdf-title">
            <div className="whiteboard-modal__head"><div><span className="whiteboard-kicker">کتاب درسی محلی</span><h2 id="pdf-title">{pdfViewer.name}</h2></div><button type="button" onClick={() => setPdfViewer(null)} aria-label="بستن نمایشگر PDF"><X size={20} /></button></div>
            <div className="pdf-viewer-page"><canvas ref={pdfCanvasRef} style={{ maxWidth: pdfZoom > 1 ? "none" : "100%" }} aria-label={`صفحه ${pdfViewer.page} از ${pdfViewer.pdf.numPages}`} />{pdfRendering && <span className="pdf-viewer-loading">در حال نمایش صفحه…</span>}</div>
            <div className="pdf-viewer-controls"><button type="button" disabled={pdfRendering || pdfViewer.page <= 1} onClick={() => setPdfViewer((v) => v ? { ...v, page: v.page - 1 } : v)}><ArrowRight size={19} /> صفحهٔ قبل</button><strong>صفحهٔ {pdfViewer.page} از {pdfViewer.pdf.numPages}</strong><button type="button" disabled={pdfRendering || pdfViewer.page >= pdfViewer.pdf.numPages} onClick={() => setPdfViewer((v) => v ? { ...v, page: v.page + 1 } : v)}>صفحهٔ بعد <ArrowLeft size={19} /></button></div>
            <div className="pdf-viewer-zoom" aria-label="بزرگ‌نمایی PDF"><button type="button" onClick={() => setPdfZoom((value) => Math.max(.65, Number((value - .15).toFixed(2))))} aria-label="کوچک‌نمایی PDF"><ZoomOut size={19} /></button><output>{Math.round(pdfZoom * 100)}٪</output><button type="button" onClick={() => setPdfZoom((value) => Math.min(2.4, Number((value + .15).toFixed(2))))} aria-label="بزرگ‌نمایی PDF"><ZoomIn size={19} /></button><button type="button" className="pdf-select-page" onClick={addPdfPageToBoard} disabled={pdfRendering}><MousePointer2 size={18} /> انتخاب صفحه و افزودن به تخته</button></div>
          </section>
        </div>
      )}

      {!history.ready && <div className="whiteboard-loading" role="status">در حال بازیابی تختهٔ شما…</div>}
      <input ref={imageInputRef} className="whiteboard-file-input" type="file" accept="image/*" onChange={addImage} />
      <input ref={pdfInputRef} className="whiteboard-file-input" type="file" accept="application/pdf,.pdf" onChange={openPdf} />
      <input ref={backupInputRef} className="whiteboard-file-input" type="file" accept="application/json,.json" onChange={restoreBackup} />
    </div>
  );
}
