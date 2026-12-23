import { useEffect, useMemo, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Check, ChevronLeft, Flag, Gamepad2,
  Compass, Grid2X2, Home, Lightbulb, Link2, Pencil, Play, RotateCcw, Sparkles, Target,
  Trash2, Trophy,
} from "lucide-react";
import { toPersianNumber } from "../../data/grades";
import {
  coordinatePictures, coordinateQuizQuestions, parsePositiveCoordinate,
  sameCoordinate, type Coordinate, type CoordinatePicture,
} from "./coordinateMath";
import "./coordinate-academy.css";

type Section = "home" | "learn" | "board" | "practice" | "pictures" | "games" | "challenge" | "quiz" | "missions";
type PlotPoint = Coordinate & { id: string; name: string; color: string };
type Lesson = { title: string; lead: string; steps: string[]; example: Coordinate; compare?: Coordinate };
type GameId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const fa = (value: number | string) => toPersianNumber(value);
const pair = (point: Coordinate) => `(${fa(point.x)}، ${fa(point.y)})`;
const levelSizes: Record<string, number> = { "آسان": 5, "متوسط": 8, "پیشرفته": 10 };
const lessonData: Lesson[] = [
  { title: "آشنایی با صفحهٔ مختصات", lead: "دو محور ساده، نشانی هر نقطه را پیدا می‌کنند.", steps: ["محور افقی X یا محور طول‌ها از چپ به راست می‌رود.", "محور عمودی Y یا محور عرض‌ها از پایین به بالا می‌رود.", "محل برخورد دو محور، مبدأ است و مختصات آن (۰،۰) است.", "در این ماجراجویی، فقط در ناحیهٔ مثبت‌ها و سمت راست و بالای مبدأ کار می‌کنیم."], example: { x: 2, y: 3 } },
  { title: "زوج مرتب؛ اول افقی، بعد عمودی", lead: "هر نقطه یک نشانی دو بخشی دارد: (x،y).", steps: ["از مبدأ روی محور افقی تا عدد اول حرکت کن.", "سپس از آنجا به سمت بالا تا عدد دوم برو.", "نقطهٔ A(۲،۳) یعنی ۲ خانه به راست و ۳ خانه به بالا.", "عدد اول همیشه x و عدد دوم همیشه y است."], example: { x: 2, y: 3 } },
  { title: "جای عددها مهم است", lead: "عوض‌شدن جای دو عدد، نشانی تازه‌ای می‌سازد.", steps: ["برای A(۲،۵)، ۲ خانه به راست و ۵ خانه بالا می‌رویم.", "برای B(۵،۲)، ۵ خانه به راست و ۲ خانه بالا می‌رویم.", "این دو نقطه روی یک خط مورب هستند، اما یکی نیستند.", "هنگام خواندن مختصات، همیشه از عدد اول شروع کن."], example: { x: 2, y: 5 }, compare: { x: 5, y: 2 } },
  { title: "خواندن مختصات از روی نقطه", lead: "ردیف و ستون هر نقطه را با دقت پیدا کن.", steps: ["از نقطه مستقیم به پایین برو تا محور افقی را ببینی.", "عدد روی محور افقی، مختصهٔ x است.", "از نقطه به چپ برو تا محور عمودی را پیدا کنی.", "عدد روی محور عمودی، مختصهٔ y است؛ سپس نشانی را به صورت (x،y) بنویس."], example: { x: 4, y: 3 } },
];

const gameData: { id: GameId; title: string; subtitle: string; emoji: string; color: string; hint: string }[] = [
  { id: 1, title: "شکار نقطه", subtitle: "مختصات را بخوان و روی شبکه پیدا کن.", emoji: "🎯", color: "mint", hint: "اول عدد افقی را روی محور X پیدا کن؛ بعد به سمت بالا حرکت کن." },
  { id: 2, title: "رمزگشایی مختصات", subtitle: "به نقطه نگاه کن و نشانی آن را کشف کن.", emoji: "🔎", color: "blue", hint: "از نقطه به پایین برای x و به چپ برای y راهنما بگیر." },
  { id: 3, title: "نقشهٔ گنج", subtitle: "قدم‌های مسیر را یکی‌یکی دنبال کن.", emoji: "🗺️", color: "gold", hint: "مختصات هر ایستگاه را به ترتیب اجرا کن تا به گنج برسی." },
  { id: 4, title: "خانه‌سازی", subtitle: "گوشه‌ها را به ترتیب به هم وصل کن.", emoji: "🏠", color: "coral", hint: "گوشه‌های مستطیل را دور تا دور، به ترتیب دنبال کن." },
  { id: 5, title: "مختصات اشتباه", subtitle: "نقطه‌ای را پیدا کن که نشانی‌اش نادرست است.", emoji: "🕵️", color: "purple", hint: "هر نقطه را با زوج مرتب نوشته‌شده مقایسه کن؛ ترتیب مهم است." },
  { id: 6, title: "مسابقهٔ سرعت", subtitle: "در زمان محدود نشانی‌ها را درست انتخاب کن.", emoji: "⚡", color: "pink", hint: "نفس عمیق؛ اول x را بخوان و بعد y را." },
  { id: 7, title: "نقاشی با مختصات", subtitle: "نقطه‌ها را وصل کن تا یک تصویر آشکار شود.", emoji: "🎨", color: "orange", hint: "نقطه‌های تصویر را دقیقاً به ترتیب فهرست‌شده وصل کن." },
];
const gamePath: Coordinate[] = [{ x: 2, y: 2 }, { x: 5, y: 2 }, { x: 5, y: 4 }, { x: 2, y: 4 }];
const treasurePath: Coordinate[] = [{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 4 }, { x: 6, y: 4 }];
const mistakeOptions = [
  { name: "A", actual: { x: 2, y: 5 }, shown: { x: 2, y: 5 } },
  { name: "B", actual: { x: 5, y: 2 }, shown: { x: 2, y: 5 } },
  { name: "C", actual: { x: 4, y: 4 }, shown: { x: 4, y: 4 } },
];
const challengeQuestions = [
  { prompt: "نقطهٔ A در (۳،۴) است. اگر یک خانه به راست برود، کجا می‌رسد؟", options: ["(۴،۴)", "(۳،۵)", "(۲،۴)"], answer: 0, why: "یک خانه به راست یعنی یک واحد به x اضافه می‌کنیم." },
  { prompt: "نقطهٔ B(۵،۲) و C(۲،۵) چه تفاوتی دارند؟", options: ["جای x و y آن‌ها جابه‌جا شده", "هر دو یک نقطه‌اند", "فقط نامشان فرق دارد"], answer: 0, why: "عدد اول و دوم جایگاه مشخص دارند؛ جابه‌جایی آن‌ها نقطه را عوض می‌کند." },
  { prompt: "۳ خانه به راست و سپس ۵ خانه بالا می‌رویم. مقصد کدام است؟", options: ["(۵،۳)", "(۳،۵)", "(۸،۰)"], answer: 1, why: "اول حرکت افقی و بعد عمودی را می‌نویسیم: (۳،۵)." },
  { prompt: "رأس‌های (۲،۲)، (۶،۲)، (۶،۵)، (۲،۵) چه شکلی می‌سازند؟", options: ["مستطیل", "مثلث", "دایره"], answer: 0, why: "چهار گوشه با ضلع‌های افقی و عمودی یک مستطیل می‌سازند." },
  { prompt: "نقطهٔ (۴،۶) دو خانه به پایین حرکت می‌کند. نشانی تازه چیست؟", options: ["(۴،۴)", "(۲،۶)", "(۶،۴)"], answer: 0, why: "حرکت پایین، مقدار y را از ۶ به ۴ می‌رساند." },
];
const missions = [
  { title: "نشانی اولم را پیدا کردم", detail: "یک نقطه را روی تختهٔ هوشمند رسم کن.", section: "board" as Section, reward: "نشان نقطه‌یاب" },
  { title: "راهنمای مسیر شدم", detail: "یک درس را تا پایان پیش ببر.", section: "learn" as Section, reward: "نشان راهنما" },
  { title: "شکارچی نقطه", detail: "یک مرحله از بازی‌ها را حل کن.", section: "games" as Section, reward: "نشان شکارچی" },
  { title: "نقاش مختصاتی", detail: "یک تصویر را با نقطه‌ها کامل کن.", section: "pictures" as Section, reward: "نشان هنرمند" },
  { title: "قهرمان آزمون", detail: "آزمون مختصات را آغاز کن.", section: "quiz" as Section, reward: "نشان قهرمان" },
];

function xyFor(point: Coordinate, gridSize: number) {
  const step = 420 / gridSize;
  return { x: 72 + point.x * step, y: 460 - point.y * step };
}

function CoordinateGraph({
  size, points = [], lineIds = [], onSelect, onPointClick, target, showLabels = true,
}: {
  size: number; points?: PlotPoint[]; lineIds?: string[]; onSelect?: (point: Coordinate) => void;
  onPointClick?: (point: PlotPoint) => void; target?: Coordinate; showLabels?: boolean;
}) {
  const [cursor, setCursor] = useState<Coordinate | null>(null);
  const step = 420 / size;
  const graphPoint = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * 560;
    const py = ((event.clientY - rect.top) / rect.height) * 520;
    return { x: Math.round((px - 72) / step), y: Math.round((460 - py) / step) };
  };
  const handleMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const point = graphPoint(event);
    setCursor(point.x >= 0 && point.y >= 0 && point.x <= size && point.y <= size ? point : null);
  };
  const path = lineIds.map((id) => points.find((point) => point.id === id)).filter((point): point is PlotPoint => Boolean(point));
  const targetPosition = target ? xyFor(target, size) : null;
  return (
    <div className="ca-graph-frame">
      <svg
        className={`ca-graph ${onSelect ? "ca-graph--interactive" : ""}`} viewBox="0 0 560 520" role="img"
        aria-label={`صفحهٔ مختصات مثبت از صفر تا ${fa(size)}`} onPointerMove={handleMove}
        onPointerLeave={() => setCursor(null)} onPointerDown={(event) => {
          if (!onSelect) return;
          const point = graphPoint(event);
          if (point.x >= 0 && point.y >= 0 && point.x <= size && point.y <= size) onSelect(point);
        }}
      >
        <defs><marker id="ca-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#446287" /></marker></defs>
        <rect x="0" y="0" width="560" height="520" rx="22" fill="#fffefa" />
        {Array.from({ length: size + 1 }, (_, index) => {
          const position = 72 + index * step;
          const verticalY = 460 - index * step;
          return <g key={index}>
            <line x1={position} x2={position} y1={460 - size * step} y2="460" stroke={index === 0 ? "#b9c7d6" : "#e6ebf1"} strokeWidth={index === 0 ? 1.8 : 1} />
            <line x1="72" x2={72 + size * step} y1={verticalY} y2={verticalY} stroke={index === 0 ? "#b9c7d6" : "#e6ebf1"} strokeWidth={index === 0 ? 1.8 : 1} />
            <text x={position} y="483" textAnchor="middle" className="ca-graph__tick">{fa(index)}</text>
            {index > 0 && <text x="53" y={verticalY + 4} textAnchor="middle" className="ca-graph__tick">{fa(index)}</text>}
          </g>;
        })}
        <line x1="72" y1="460" x2="510" y2="460" stroke="#446287" strokeWidth="3" markerEnd="url(#ca-arrow)" />
        <line x1="72" y1="460" x2="72" y2="28" stroke="#446287" strokeWidth="3" markerEnd="url(#ca-arrow)" />
        <text x="523" y="466" className="ca-graph__axis-label">X</text>
        <text x="65" y="20" className="ca-graph__axis-label">Y</text>
        <text x="84" y="448" className="ca-graph__origin">مبدأ (۰،۰)</text>
        {targetPosition && <g className="ca-graph__target"><circle cx={targetPosition.x} cy={targetPosition.y} r="12" /><circle cx={targetPosition.x} cy={targetPosition.y} r="4" /></g>}
        {path.length > 1 && <polyline className="ca-graph__path" points={path.map((point) => { const position = xyFor(point, size); return `${position.x},${position.y}`; }).join(" ")} />}
        {points.map((point) => {
          const position = xyFor(point, size);
          return <g key={point.id} className="ca-graph__point" onPointerDown={(event) => { if (onPointClick) { event.stopPropagation(); onPointClick(point); } }}>
            <circle cx={position.x} cy={position.y} r="13" fill="transparent" />
            <circle cx={position.x} cy={position.y} r="7" fill={point.color} stroke="white" strokeWidth="2.5" />
            {showLabels && <text x={position.x + 11} y={position.y - 11} className="ca-graph__point-label">{point.name}</text>}
          </g>;
        })}
        {cursor && <g className="ca-graph__cursor" pointerEvents="none"><circle cx={xyFor(cursor, size).x} cy={xyFor(cursor, size).y} r="5" /><text x={xyFor(cursor, size).x + 11} y={xyFor(cursor, size).y + 20}>{pair(cursor)}</text></g>}
      </svg>
      <div className="ca-graph-hover" aria-live="polite">{cursor ? <>نشانی نشانگر: <strong>{pair(cursor)}</strong></> : <>نشانگر را روی شبکه حرکت بده تا مختصات دیده شود.</>}</div>
    </div>
  );
}

function Button({ children, onClick, tone = "primary", type = "button", disabled = false, className = "" }: {
  children: React.ReactNode; onClick?: () => void; tone?: "primary" | "soft" | "quiet" | "success"; type?: "button" | "submit"; disabled?: boolean; className?: string;
}) {
  return <button type={type} className={`ca-button ca-button--${tone} ${className}`} onClick={onClick} disabled={disabled}>{children}</button>;
}

function QuizChoices({ choices, onChoose, disabled = false }: { choices: string[]; onChoose: (index: number) => void; disabled?: boolean }) {
  return <div className="ca-choice-list">{choices.map((choice, index) => <button key={`${choice}-${index}`} type="button" disabled={disabled} className="ca-choice" onClick={() => onChoose(index)}><span>{fa(index + 1)}</span>{choice}</button>)}</div>;
}

export function CoordinatePlaneTool() {
  const [section, setSection] = useState<Section>("home");
  const [lessonIndex, setLessonIndex] = useState(0);
  const [boardSize, setBoardSize] = useState(10);
  const [points, setPoints] = useState<PlotPoint[]>([]);
  const [connectIds, setConnectIds] = useState<string[]>([]);
  const [pointColor, setPointColor] = useState("#ef806c");
  const [boardFeedback, setBoardFeedback] = useState("");
  const [plotX, setPlotX] = useState("۴");
  const [plotY, setPlotY] = useState("۳");
  const [practiceMode, setPracticeMode] = useState<"locate" | "discover">("locate");
  const [practiceTarget, setPracticeTarget] = useState<Coordinate>({ x: 4, y: 3 });
  const [practiceGuessX, setPracticeGuessX] = useState("");
  const [practiceGuessY, setPracticeGuessY] = useState("");
  const [practiceFeedback, setPracticeFeedback] = useState("");
  const [practicePoints, setPracticePoints] = useState(0);
  const [selectedPicture, setSelectedPicture] = useState<CoordinatePicture>(coordinatePictures[0]);
  const [pictureStep, setPictureStep] = useState(0);
  const [picturePoints, setPicturePoints] = useState<Coordinate[]>([]);
  const [pictureFeedback, setPictureFeedback] = useState("");
  const [gameId, setGameId] = useState<GameId | null>(null);
  const [gameLevel, setGameLevel] = useState("آسان");
  const [gameStep, setGameStep] = useState(0);
  const [gameScore, setGameScore] = useState(0);
  const [gameFeedback, setGameFeedback] = useState("");
  const [gameStarted, setGameStarted] = useState(false);
  const [gameSeconds, setGameSeconds] = useState(30);
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [challengeFeedback, setChallengeFeedback] = useState("");
  const [quizCount, setQuizCount] = useState(10);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<(number | null)[]>([]);
  const [quizSeconds, setQuizSeconds] = useState(0);
  const [completedMissions, setCompletedMissions] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("coordinate-missions-v1") ?? "[]") as string[]; } catch { return []; }
  });

  useEffect(() => { localStorage.setItem("coordinate-missions-v1", JSON.stringify(completedMissions)); }, [completedMissions]);
  useEffect(() => {
    if (!quizStarted || quizIndex >= quizCount) return;
    const timer = window.setInterval(() => setQuizSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [quizStarted, quizIndex, quizCount]);
  useEffect(() => {
    if (gameId !== 6 || !gameStarted || gameSeconds <= 0) return;
    const timer = window.setInterval(() => setGameSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [gameId, gameStarted, gameSeconds]);

  const activeLesson = lessonData[lessonIndex];
  const quizSet = useMemo(() => coordinateQuizQuestions.slice(0, quizCount), [quizCount]);
  const quizDone = quizStarted && quizIndex >= quizSet.length;
  const currentQuestion = quizSet[quizIndex];
  const boardPoint = (point: Coordinate, color = pointColor): PlotPoint => ({ ...point, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: String.fromCharCode(65 + (points.length % 26)), color });
  const markMission = (title: string) => setCompletedMissions((current) => current.includes(title) ? current : [...current, title]);
  const goTo = (next: Section) => { setSection(next); setBoardFeedback(""); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const clearBoard = () => { setPoints([]); setConnectIds([]); setBoardFeedback("تخته پاک شد؛ آمادهٔ یک رسم تازه‌ای!"); };
  const resetBoard = () => { setPoints([]); setConnectIds([]); setBoardSize(10); setPointColor("#ef806c"); setBoardFeedback("تخته به حالت آغازین برگشت."); };

  const addBoardPoint = (point: Coordinate) => {
    setPoints((current) => {
      const existing = current.find((item) => sameCoordinate(item, point));
      if (existing) {
        if (section === "board" && connectIds.includes(existing.id)) setConnectIds((ids) => ids.filter((id) => id !== existing.id));
        return current;
      }
      const created = { ...point, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: String.fromCharCode(65 + (current.length % 26)), color: pointColor };
      if (section === "board") {
        setConnectIds((ids) => [...ids, created.id]);
        setBoardFeedback(`نقطهٔ ${created.name} در ${pair(point)} رسم شد.`);
        markMission("نشانی اولم را پیدا کردم");
      }
      return [...current, created];
    });
  };

  const submitPlot = () => {
    const point = parsePositiveCoordinate(plotX, plotY, boardSize);
    if (!point) { setBoardFeedback(`دو عدد صحیح از ۰ تا ${fa(boardSize)} وارد کن.`); return; }
    addBoardPoint(point);
    setBoardFeedback(`نقطهٔ ${pair(point)} روی تخته قرار گرفت.`);
    markMission("نشانی اولم را پیدا کردم");
  };

  const nextPractice = () => {
    const max = levelSizes[gameLevel] ?? 8;
    setPracticeTarget((previous) => ({ x: previous.x % max + 1, y: (previous.y + 1) % max + 1 }));
    setPracticeFeedback("");
    setPracticeGuessX("");
    setPracticeGuessY("");
  };
  const handlePracticePoint = (point: Coordinate) => {
    if (practiceMode !== "locate") return;
    if (sameCoordinate(point, practiceTarget)) {
      setPracticeFeedback("آفرین! دقیقاً نشانی درست را پیدا کردی.");
      setPracticePoints((value) => value + 1);
      markMission("شکارچی نقطه");
    } else setPracticeFeedback(`این نقطه ${pair(point)} است. به عدد افقی ${fa(practiceTarget.x)} و سپس ارتفاع ${fa(practiceTarget.y)} دقت کن.`);
  };
  const checkPracticeCoordinates = () => {
    const guess = parsePositiveCoordinate(practiceGuessX, practiceGuessY, 10);
    if (!guess) { setPracticeFeedback("مختصهٔ افقی و عمودی را با عددی از ۰ تا ۱۰ وارد کن."); return; }
    if (sameCoordinate(guess, practiceTarget)) {
      setPracticeFeedback("درست خواندی! زوج مرتب را عالی پیدا کردی.");
      setPracticePoints((value) => value + 1);
      markMission("شکارچی نقطه");
    } else setPracticeFeedback("هنوز نه؛ اول عدد روی محور X و بعد عدد روی محور Y را بخوان.");
  };

  const beginPicture = (picture: CoordinatePicture) => { setSelectedPicture(picture); setPictureStep(0); setPicturePoints([]); setPictureFeedback(""); };
  const handlePicturePoint = (point: Coordinate) => {
    const expected = selectedPicture.points[pictureStep];
    if (sameCoordinate(point, expected)) {
      setPicturePoints((current) => [...current, point]);
      setPictureStep((value) => value + 1);
      setPictureFeedback(pictureStep + 1 === selectedPicture.points.length ? `چه عالی! تصویر ${selectedPicture.title} کامل شد.` : `درست بود؛ نقطهٔ بعدی را پیدا کن: ${pair(selectedPicture.points[pictureStep + 1])}`);
      if (pictureStep + 1 === selectedPicture.points.length) markMission("نقاش مختصاتی");
    } else setPictureFeedback(`یک بار دیگر نگاه کن؛ راهنما: ${selectedPicture.hint}`);
  };

  const resetGame = (id: GameId) => {
    setGameId(id); setGameStep(0); setGameScore(0); setGameFeedback(""); setGameStarted(true); setGameSeconds(30);
    if (id === 7) { setSelectedPicture(coordinatePictures[0]); setPictureStep(0); setPicturePoints([]); }
  };
  const roundTarget = (gameStep % 4 === 0) ? { x: 3, y: 4 } : (gameStep % 4 === 1) ? { x: 5, y: 2 } : (gameStep % 4 === 2) ? { x: 2, y: 6 } : { x: 6, y: 3 };
  const gameGridSize = levelSizes[gameLevel] ?? 5;
  const handleGamePoint = (point: Coordinate) => {
    if (!gameStarted) return;
    const expected = gameId === 3 ? treasurePath[Math.min(gameStep, treasurePath.length - 1)] : gameId === 4 ? gamePath[Math.min(gameStep, gamePath.length - 1)] : gameId === 7 ? selectedPicture.points[Math.min(gameStep, selectedPicture.points.length - 1)] : roundTarget;
    if (sameCoordinate(point, expected)) {
      const limit = gameId === 3 ? treasurePath.length : gameId === 4 ? gamePath.length : gameId === 7 ? selectedPicture.points.length : 1;
      const done = gameStep + 1 >= limit;
      setGameStep((value) => value + 1);
      setGameScore((value) => value + 10);
      setGameFeedback(done ? "درست پیدا کردی! این مرحله با موفقیت کامل شد." : `درست است! حالا نقطهٔ بعدی ${pair(gameId === 3 ? treasurePath[gameStep + 1] : gameId === 4 ? gamePath[gameStep + 1] : selectedPicture.points[gameStep + 1])} را پیدا کن.`);
      if (done) markMission("شکارچی نقطه");
    } else setGameFeedback(`هنوز نه. از مبدأ ${fa(expected.x)} خانه به راست و ${fa(expected.y)} خانه به بالا حرکت کن.`);
  };
  const chooseWrongPoint = (index: number) => {
    if (index === 1) { setGameScore((value) => value + 10); setGameStep((value) => value + 1); setGameFeedback("پیدایش کردی! نشانی B با جای واقعی نقطه جور نیست."); markMission("شکارچی نقطه"); }
    else setGameFeedback("این نشانی درست است. دو نقطهٔ دیگر را بررسی کن.");
  };
  const answerSpeed = (choice: Coordinate) => {
    if (sameCoordinate(choice, roundTarget)) { setGameScore((value) => value + 10); setGameFeedback("درست و سریع!"); setGameStep((value) => value + 1); }
    else setGameFeedback(`پاسخ درست ${pair(roundTarget)} بود. سؤال بعدی را امتحان کن.`);
  };

  const startQuiz = () => { setQuizIndex(0); setQuizAnswers([]); setQuizSeconds(0); setQuizStarted(true); };
  const answerQuiz = (index: number) => {
    if (!currentQuestion) return;
    const updated = [...quizAnswers, index];
    setQuizAnswers(updated);
    if (index !== currentQuestion.answer) setChallengeFeedback(currentQuestion.explain);
    else setChallengeFeedback("آفرین، پاسخ درست است!");
    setTimeout(() => { setQuizIndex((value) => value + 1); setChallengeFeedback(""); }, 550);
  };
  const quizCorrect = quizAnswers.reduce<number>((total, answer, index) => total + (answer === quizSet[index]?.answer ? 1 : 0), 0);
  const missedSkills = quizAnswers.map((answer, index) => answer === quizSet[index]?.answer ? null : quizSet[index]?.skill).filter(Boolean) as string[];
  const weakSkills = [...new Set(missedSkills)];
  const formatTime = (seconds: number) => `${fa(Math.floor(seconds / 60))}:${fa(String(seconds % 60).padStart(2, "0"))}`;

  const cards: { section: Section; title: string; detail: string; icon: React.ReactNode; color: string }[] = [
    { section: "learn", title: "آموزش مفاهیم", detail: "چهار درس کوتاه و تصویری", icon: <BookOpen />, color: "lavender" },
    { section: "board", title: "تختهٔ هوشمند", detail: "نقطه بگذار، نشانی ببین، وصل کن", icon: <Grid2X2 />, color: "mint" },
    { section: "practice", title: "تمرین پیدا کردن نقطه", detail: "نقطه پیدا کن یا مختصاتش را بخوان", icon: <Target />, color: "blue" },
    { section: "pictures", title: "رسم شکل با مختصات", detail: "خانه، درخت، قایق و تصویرهای دیگر", icon: <Pencil />, color: "coral" },
    { section: "games", title: "بازی‌های آموزشی", detail: "هفت بازی؛ سه درجهٔ دشواری", icon: <Gamepad2 />, color: "gold" },
    { section: "challenge", title: "چالش‌های هوش", detail: "مسئله‌های مرحله‌ای و کاربردی", icon: <Lightbulb />, color: "pink" },
    { section: "quiz", title: "آزمون و ارزشیابی", detail: "۴۰ پرسش با پاسخ و تحلیل", icon: <Trophy />, color: "purple" },
    { section: "missions", title: "مأموریت‌های ریاضی", detail: "نشان‌هایت را جمع کن", icon: <Flag />, color: "orange" },
  ];

  const renderHome = () => <>
    <section className="ca-hero">
      <div className="ca-hero__copy"><span className="ca-eyebrow"><Sparkles size={15} /> ماجراجویی ریاضی پایهٔ ششم</span><h1>به سرزمین شگفت‌انگیز <em>مختصات</em> خوش آمدی!</h1><p>با یادگیری مختصات، جای هر نقطه را پیدا کن و شکل‌های شگفت‌انگیز بساز.</p><div className="ca-hero__actions"><Button onClick={() => goTo("learn")}><Play size={17} /> شروع ماجراجویی</Button><span className="ca-hero__slogan">هر نقطه، یک نشانی دارد!</span></div></div>
      <div className="ca-hero__art" aria-hidden="true"><div className="ca-hero__board"><span className="ca-hero__cross-x"/><span className="ca-hero__cross-y"/><i className="ca-hero__dot ca-hero__dot--one">A</i><i className="ca-hero__dot ca-hero__dot--two">B</i><i className="ca-hero__dot ca-hero__dot--three">C</i><span className="ca-hero__doodle">(۲، ۵)</span></div><span className="ca-hero__spark ca-hero__spark--one">✦</span><span className="ca-hero__spark ca-hero__spark--two">✷</span><span className="ca-hero__planet">✦</span></div>
    </section>
    <div className="ca-section-heading"><div><span className="ca-eyebrow">انتخاب مسیر</span><h2>امروز چه چیزی کشف می‌کنی؟</h2></div><span className="ca-positive-note"><Compass size={17}/> فقط در دنیای عددهای مثبت</span></div>
    <div className="ca-path-grid">{cards.map((card, index) => <button type="button" key={card.section} className={`ca-path-card ca-path-card--${card.color}`} onClick={() => goTo(card.section)}><span className="ca-path-card__icon">{card.icon}</span><span className="ca-path-card__body"><strong>{card.title}</strong><small>{card.detail}</small></span><span className="ca-path-card__number">{fa(index + 1)}</span><ChevronLeft size={18} className="ca-path-card__arrow" /></button>)}</div>
    <div className="ca-home-footer"><span>نشان‌های به‌دست‌آمده</span><strong><Trophy size={17}/> {fa(completedMissions.length)} از {fa(missions.length)}</strong><Button tone="soft" onClick={() => goTo("missions")}>دیدن مأموریت‌ها <ArrowLeft size={16}/></Button></div>
  </>;

  const renderLearn = () => <section className="ca-content-section">
    <div className="ca-section-heading"><div><span className="ca-eyebrow">قدم‌به‌قدم یاد بگیر</span><h2>چهار ایستگاه در سرزمین مختصات</h2><p>هر درس را بخوان، نقطه را ببین و با دکمهٔ بعدی جلو برو.</p></div><span className="ca-progress-pill">درس {fa(lessonIndex + 1)} از {fa(lessonData.length)}</span></div>
    <div className="ca-lesson-layout"><aside className="ca-lesson-list">{lessonData.map((lesson, index) => <button key={lesson.title} className={index === lessonIndex ? "is-active" : ""} onClick={() => setLessonIndex(index)} type="button"><span>{fa(index + 1)}</span>{lesson.title}</button>)}</aside><article className="ca-card ca-lesson-card"><div className="ca-lesson-card__top"><div><span className="ca-eyebrow">درس {fa(lessonIndex + 1)}</span><h3>{activeLesson.title}</h3><p>{activeLesson.lead}</p></div><span className="ca-lesson-icon">{lessonIndex === 0 ? "🧭" : lessonIndex === 1 ? "🪜" : lessonIndex === 2 ? "🔄" : "🔍"}</span></div><div className="ca-lesson-visual"><CoordinateGraph size={8} points={[{ ...activeLesson.example, id: "lesson-a", name: "A", color: "#ee816b" }, ...(activeLesson.compare ? [{ ...activeLesson.compare, id: "lesson-b", name: "B", color: "#597ed4" }] : [])]} showLabels /></div><ol className="ca-lesson-steps">{activeLesson.steps.map((step, index) => <li key={step}><span>{fa(index + 1)}</span>{step}</li>)}</ol><div className="ca-lesson-tip"><Lightbulb size={18}/><p><strong>به خاطر بسپار:</strong> {lessonIndex === 2 ? "(۲،۵) و (۵،۲) دو نشانی و دو نقطهٔ جدا هستند." : "عدد اول افقی است و عدد دوم عمودی."}</p></div><div className="ca-lesson-footer"><Button tone="soft" onClick={() => setLessonIndex((value) => Math.max(0, value - 1))} disabled={lessonIndex === 0}><ArrowRight size={16}/> درس پیشین</Button><span>{fa(lessonIndex + 1)} / {fa(lessonData.length)}</span><Button onClick={() => { if (lessonIndex === lessonData.length - 1) markMission("راهنمای مسیر شدم"); setLessonIndex((value) => Math.min(lessonData.length - 1, value + 1)); }} disabled={lessonIndex === lessonData.length - 1}>درس بعدی <ArrowLeft size={16}/></Button></div></article></div>
  </section>;

  const renderBoard = () => <section className="ca-content-section"><div className="ca-section-heading"><div><span className="ca-eyebrow">کارگاه آزاد</span><h2>تختهٔ هوشمند مختصات</h2><p>روی شبکه لمس کن یا کلیک کن؛ مختصات هر خانه را کنار نشانگر ببین.</p></div><span className="ca-positive-note"><Grid2X2 size={16}/> ربع اول؛ از صفر به سمت عددهای مثبت</span></div>
    <div className="ca-board-layout"><div className="ca-card ca-board-card"><CoordinateGraph size={boardSize} points={points} lineIds={connectIds} onSelect={addBoardPoint} onPointClick={(point) => { setBoardFeedback(`${point.name} در ${pair(point)} قرار دارد. برای حذف از فهرست کنار تخته استفاده کن.`); }} /><div className="ca-board-legend"><span><i/> محور X و محور Y</span><span><i className="ca-board-legend__dot"/> نقطه‌های رسم‌شده</span><span><i className="ca-board-legend__line"/> مسیر اتصال</span></div></div>
      <aside className="ca-card ca-board-controls"><div className="ca-panel-title"><span className="ca-panel-icon"><Pencil size={18}/></span><div><h3>ابزارهای تخته</h3><small>رسم با کلیک یا لمس</small></div></div><label className="ca-field"><span>اندازهٔ صفحه</span><select value={boardSize} onChange={(event) => { setBoardSize(Number(event.target.value)); setPoints([]); setConnectIds([]); }}><option value={5}>۵ × ۵ خانه</option><option value={8}>۸ × ۸ خانه</option><option value={10}>۱۰ × ۱۰ خانه</option></select></label><div className="ca-color-row"><label htmlFor="ca-point-color">رنگ نقطه‌ها</label><input id="ca-point-color" type="color" value={pointColor} onChange={(event) => setPointColor(event.target.value)} /><span>{pointColor.toUpperCase()}</span></div><div className="ca-plot-form"><strong>نقطه‌یابی سریع</strong><div className="ca-pair-inputs"><label>x<input type="text" inputMode="numeric" value={plotX} onChange={(event) => setPlotX(event.target.value)} aria-label="مختصه افقی برای رسم" /></label><span>،</span><label>y<input type="text" inputMode="numeric" value={plotY} onChange={(event) => setPlotY(event.target.value)} aria-label="مختصه عمودی برای رسم" /></label><Button onClick={submitPlot}><PlusIcon/> رسم</Button></div><small>زوج مرتب (x،y)، فقط عددهای صفر تا {fa(boardSize)}</small></div><div className="ca-tool-row"><Button tone="soft" onClick={() => setConnectIds(points.map((point) => point.id))}><Link2 size={16}/> اتصال همه به ترتیب</Button><Button tone="quiet" onClick={() => setConnectIds([])}>قطع اتصال</Button></div>{boardFeedback && <div className="ca-feedback ca-feedback--info" role="status">{boardFeedback}</div>}<div className="ca-point-list-heading"><strong>نقطه‌های تخته</strong><span>{fa(points.length)}</span></div>{points.length ? <ul className="ca-point-list">{points.map((point) => <li key={point.id}><i style={{ background: point.color }}/><span><b>{point.name}</b> {pair(point)}</span><button type="button" aria-label={`حذف نقطه ${point.name}`} onClick={() => { setPoints((current) => current.filter((item) => item.id !== point.id)); setConnectIds((current) => current.filter((id) => id !== point.id)); }}><Trash2 size={15}/></button></li>)}</ul> : <p className="ca-empty">هنوز نقطه‌ای رسم نشده؛ روی یکی از خانه‌های شبکه بزن.</p>}<div className="ca-tool-row ca-tool-row--bottom"><Button tone="soft" onClick={clearBoard}><Trash2 size={15}/> پاک‌کردن صفحه</Button><Button tone="quiet" onClick={resetBoard}><RotateCcw size={15}/> بازنشانی تخته</Button></div></aside></div>
  </section>;

  const renderPractice = () => <section className="ca-content-section"><div className="ca-section-heading"><div><span className="ca-eyebrow">نوبت توست</span><h2>تمرین پیدا کردن و خواندن نقطه</h2><p>یک بار خودت نقطه را پیدا کن و یک بار نشانی نقطه را کشف کن.</p></div><span className="ca-score-pill"><Trophy size={16}/> امتیاز: {fa(practicePoints)}</span></div><div className="ca-subtabs"><button className={practiceMode === "locate" ? "is-active" : ""} onClick={() => { setPracticeMode("locate"); setPracticeFeedback(""); }} type="button">پیدا کردن نقطه</button><button className={practiceMode === "discover" ? "is-active" : ""} onClick={() => { setPracticeMode("discover"); setPracticeFeedback(""); }} type="button">کشف مختصات</button></div><div className="ca-practice-layout"><div className="ca-card ca-practice-board"><CoordinateGraph size={10} target={practiceMode === "discover" ? practiceTarget : undefined} onSelect={practiceMode === "locate" ? handlePracticePoint : undefined}/></div><div className="ca-card ca-practice-card">{practiceMode === "locate" ? <><span className="ca-eyebrow">مأموریت نقطه‌یاب</span><h3>نقطهٔ <b>{pair(practiceTarget)}</b> را پیدا کن.</h3><p>از مبدأ تا مختصهٔ افقی برو و بعد به ارتفاع گفته‌شده بالا برو.</p><div className="ca-practice-coordinate">x: <strong>{fa(practiceTarget.x)}</strong><span>·</span> y: <strong>{fa(practiceTarget.y)}</strong></div><Button tone="soft" onClick={nextPractice}><RotateCcw size={16}/> مختصات تازه</Button></> : <><span className="ca-eyebrow">مأموریت رمزگشا</span><h3>نقطهٔ رنگی روی تخته چه مختصاتی دارد؟</h3><p>دو عدد را در کادرهای جدا بنویس: اول افقی، سپس عمودی.</p><div className="ca-pair-inputs ca-pair-inputs--large"><label>x<input inputMode="numeric" value={practiceGuessX} onChange={(event) => setPracticeGuessX(event.target.value)} aria-label="پاسخ محور افقی" /></label><span>،</span><label>y<input inputMode="numeric" value={practiceGuessY} onChange={(event) => setPracticeGuessY(event.target.value)} aria-label="پاسخ محور عمودی" /></label></div><Button onClick={checkPracticeCoordinates}><Check size={17}/> بررسی پاسخ</Button></>}{practiceFeedback && <div role="status" className={`ca-feedback ${practiceFeedback.startsWith("آفرین") || practiceFeedback.startsWith("درست") ? "ca-feedback--success" : "ca-feedback--info"}`}>{practiceFeedback}</div>}<div className="ca-mini-tip"><Lightbulb size={16}/> {practiceMode === "locate" ? "نخست x افقی، سپس y عمودی." : "به خط شبکه‌ای که نقطه روی آن ایستاده دقت کن."}</div></div></div></section>;

  const renderPictures = () => <section className="ca-content-section"><div className="ca-section-heading"><div><span className="ca-eyebrow">هنر و ریاضی</span><h2>تصویرها را با مختصات زنده کن</h2><p>نقطه‌ها را به ترتیب پیدا کن و مسیر تصویر را روی شبکه بساز.</p></div><span className="ca-progress-pill">{selectedPicture.emoji} {selectedPicture.title}</span></div><div className="ca-picture-picks">{coordinatePictures.map((picture) => <button key={picture.id} className={selectedPicture.id === picture.id ? "is-active" : ""} type="button" onClick={() => beginPicture(picture)}><span>{picture.emoji}</span><strong>{picture.title}</strong></button>)}</div><div className="ca-draw-layout"><div className="ca-card ca-draw-board"><CoordinateGraph size={10} points={picturePoints.map((point, index) => ({ ...point, id: `picture-${index}`, name: String.fromCharCode(65 + index), color: "#ef806c" }))} lineIds={picturePoints.map((_, index) => `picture-${index}`)} onSelect={handlePicturePoint}/></div><div className="ca-card ca-draw-card"><span className="ca-big-emoji">{selectedPicture.emoji}</span><h3>نقاشی {selectedPicture.title}</h3><p>{selectedPicture.hint}</p><div className="ca-next-dot"><span>نقطهٔ بعدی</span>{pictureStep < selectedPicture.points.length ? <strong>{pair(selectedPicture.points[pictureStep])}</strong> : <strong>کامل شد!</strong>}</div><div className="ca-draw-progress"><span style={{ width: `${Math.min(100, (pictureStep / selectedPicture.points.length) * 100)}%` }}/></div><small>{fa(Math.min(pictureStep, selectedPicture.points.length))} از {fa(selectedPicture.points.length)} نقطه</small>{pictureFeedback && <div className={`ca-feedback ${pictureFeedback.startsWith("چه عالی") ? "ca-feedback--success" : "ca-feedback--info"}`} role="status">{pictureFeedback}</div>}<Button tone="soft" onClick={() => beginPicture(selectedPicture)}><RotateCcw size={16}/> شروع دوبارهٔ تصویر</Button></div></div></section>;

  const renderGames = () => {
    if (!gameId) return <section className="ca-content-section"><div className="ca-section-heading"><div><span className="ca-eyebrow">بازی کن و یاد بگیر</span><h2>کدام بازی را انتخاب می‌کنی؟</h2><p>هر بازی چند دور دارد و در سه سطح قابل بازی است.</p></div><span className="ca-score-pill"><Trophy size={16}/> امتیاز: {fa(gameScore)}</span></div><div className="ca-level-pick"><span>سطح بازی:</span>{Object.keys(levelSizes).map((level) => <button type="button" key={level} className={gameLevel === level ? "is-active" : ""} onClick={() => setGameLevel(level)}>{level}</button>)}</div><div className="ca-game-grid">{gameData.map((game) => <button key={game.id} type="button" className={`ca-game-card ca-game-card--${game.color}`} onClick={() => resetGame(game.id)}><span>{game.emoji}</span><strong>{game.title}</strong><small>{game.subtitle}</small><b>شروع بازی <ArrowLeft size={15}/></b></button>)}</div></section>;
    const game = gameData.find((item) => item.id === gameId)!;
    const graphSize = gameGridSize;
    const chooseSpeedOptions = [roundTarget, { x: Math.max(0, roundTarget.x - 1), y: roundTarget.y }, { x: roundTarget.x, y: Math.min(graphSize, roundTarget.y + 1) }, { x: Math.min(graphSize, roundTarget.x + 1), y: Math.max(0, roundTarget.y - 1) }];
    return <section className="ca-content-section"><div className="ca-section-heading"><div><span className="ca-eyebrow">بازی {fa(gameId)} از ۷</span><h2>{game.emoji} {game.title}</h2><p>{game.subtitle}</p></div><Button tone="soft" onClick={() => { setGameId(null); setGameStarted(false); }}><ArrowRight size={16}/> برگشت به بازی‌ها</Button></div><div className="ca-game-status"><span className="ca-progress-pill">سطح {gameLevel}</span><span className="ca-score-pill"><Trophy size={15}/> {fa(gameScore)} امتیاز</span>{gameId === 6 && <span className="ca-timer-pill">زمان: {fa(gameSeconds)} ثانیه</span>}<Button tone="quiet" onClick={() => resetGame(gameId)}><RotateCcw size={15}/> شروع دوباره</Button></div>
      <div className="ca-game-layout"><div className="ca-card ca-game-board"><CoordinateGraph size={graphSize} points={gameId === 2 ? [{ ...roundTarget, id: "decode", name: "؟", color: "#ec816b" }] : gameId === 5 ? mistakeOptions.map((item) => ({ ...item.actual, id: item.name, name: item.name, color: "#5880d8" })) : gameId === 3 ? treasurePath.slice(0, gameStep).map((point, index) => ({ ...point, id: `treasure${index}`, name: String.fromCharCode(65 + index), color: "#efa83d" })) : gameId === 4 ? gamePath.slice(0, gameStep).map((point, index) => ({ ...point, id: `house${index}`, name: String.fromCharCode(65 + index), color: "#ee816b" })) : gameId === 7 ? selectedPicture.points.slice(0, gameStep).map((point, index) => ({ ...point, id: `art${index}`, name: String.fromCharCode(65 + index), color: "#9a77d2" })) : []} lineIds={gameId === 3 ? treasurePath.slice(0, gameStep).map((_, index) => `treasure${index}`) : gameId === 4 ? gamePath.slice(0, gameStep).map((_, index) => `house${index}`) : gameId === 7 ? selectedPicture.points.slice(0, gameStep).map((_, index) => `art${index}`) : []} onSelect={gameId === 1 || gameId === 3 || gameId === 4 || gameId === 7 ? handleGamePoint : undefined}/></div><div className="ca-card ca-game-panel"><div className="ca-panel-title"><span className="ca-panel-icon">{game.emoji}</span><div><h3>مرحلهٔ {fa(gameStep + 1)}</h3><small>با دقت فکر کن و پاسخ بده</small></div></div>
        {gameId === 1 && <><p>نقطهٔ <strong>{pair(roundTarget)}</strong> را روی صفحه پیدا کن.</p><div className="ca-hint-box">{game.hint}</div></>}
        {gameId === 2 && <><p>نقطهٔ <strong>؟</strong> را دیدی. مختصاتش را وارد کن.</p><div className="ca-pair-inputs"><label>x<input inputMode="numeric" value={practiceGuessX} onChange={(event) => setPracticeGuessX(event.target.value)} aria-label="مختصه x رمزگشایی" /></label><span>،</span><label>y<input inputMode="numeric" value={practiceGuessY} onChange={(event) => setPracticeGuessY(event.target.value)} aria-label="مختصه y رمزگشایی" /></label><Button onClick={() => { const guess = parsePositiveCoordinate(practiceGuessX, practiceGuessY, graphSize); if (!guess) setGameFeedback("دو عدد مثبت در محدودهٔ بازی بنویس."); else if (sameCoordinate(guess, roundTarget)) { setGameScore((value) => value + 10); setGameStep((value) => value + 1); setGameFeedback("درست رمزگشایی کردی!"); markMission("شکارچی نقطه"); } else setGameFeedback("این نشانی با جای نقطه یکی نیست؛ x را اول بخوان."); }}><Check size={16}/> بررسی</Button></div><div className="ca-hint-box">{game.hint}</div></>}
        {gameId === 3 && <><p>نقشه می‌گوید از نقطهٔ <strong>{pair(treasurePath[Math.min(gameStep, treasurePath.length - 1)])}</strong> بگذر.</p><div className="ca-hint-box">هر ایستگاه درست، ۱۰ امتیاز دارد. آخر مسیر گنج پیداست!</div>{gameStep >= treasurePath.length && <div className="ca-treasure">🏆 گنج پیدا شد!</div>}</>}
        {gameId === 4 && <><p>برای ساختن مستطیل، نقطهٔ بعدی <strong>{pair(gamePath[Math.min(gameStep, gamePath.length - 1)])}</strong> است.</p><div className="ca-hint-box">گوشه‌ها را به ترتیب دور شکل رسم کن.</div>{gameStep >= gamePath.length && <div className="ca-treasure">🏠 خانه ساخته شد!</div>}</>}
        {gameId === 5 && <><p>کدام برچسب با جای واقعی نقطه‌اش هماهنگ نیست؟</p><div className="ca-mistake-options">{mistakeOptions.map((item, index) => <button key={item.name} type="button" onClick={() => chooseWrongPoint(index)}><strong>{item.name}</strong><span>نشانی نوشته‌شده: {pair(item.shown)}</span></button>)}</div></>}
        {gameId === 6 && <><p>نقطهٔ <strong>{pair(roundTarget)}</strong> را در گزینه‌ها پیدا کن.</p><div className="ca-speed-choices">{chooseSpeedOptions.map((option, index) => <button type="button" key={`${option.x}-${option.y}-${index}`} onClick={() => answerSpeed(option)}>{pair(option)}</button>)}</div>{gameSeconds === 0 && <div className="ca-feedback ca-feedback--info">زمان تمام شد. شروع دوباره را بزن تا رکورد تازه‌ای ثبت کنی.</div>}<div className="ca-hint-box">{game.hint}</div></>}
        {gameId === 7 && <><label className="ca-field"><span>تصویر هدف</span><select value={selectedPicture.id} onChange={(event) => { const picture = coordinatePictures.find((item) => item.id === event.target.value)!; setSelectedPicture(picture); setGameStep(0); }} >{coordinatePictures.map((picture) => <option key={picture.id} value={picture.id}>{picture.title}</option>)}</select></label><p>نقطهٔ بعدی <strong>{pair(selectedPicture.points[Math.min(gameStep, selectedPicture.points.length - 1)])}</strong> را رسم کن.</p><div className="ca-hint-box">{game.hint}</div>{gameStep >= selectedPicture.points.length && <div className="ca-treasure">{selectedPicture.emoji} تصویر آشکار شد!</div>}</>}
        {gameFeedback && <div className={`ca-feedback ${gameFeedback.startsWith("درست") || gameFeedback.startsWith("پیدایش") ? "ca-feedback--success" : "ca-feedback--info"}`} role="status">{gameFeedback}</div>}
        <div className="ca-game-help"><Lightbulb size={16}/><span>{game.hint}</span></div>
      </div></div></section>;
  };

  const renderChallenge = () => { const question = challengeQuestions[challengeIndex]; return <section className="ca-content-section"><div className="ca-section-heading"><div><span className="ca-eyebrow">فکر کن، راه پیدا کن</span><h2>چالش‌های هوش و خلاقیت</h2><p>مسئله‌ها در مسیر حل‌کردن به تو کمک می‌کنند، نه اینکه عجله کنی.</p></div><span className="ca-progress-pill">چالش {fa(challengeIndex + 1)} از {fa(challengeQuestions.length)}</span></div><div className="ca-challenge-layout"><div className="ca-card ca-challenge-card"><span className="ca-challenge-number">{fa(challengeIndex + 1)}</span><span className="ca-eyebrow">مسئلهٔ کاربردی</span><h3>{question.prompt}</h3><QuizChoices choices={question.options} onChoose={(index) => { setChallengeFeedback(index === question.answer ? `درست است! ${question.why}` : `یک بار دیگر فکر کن. ${question.why}`); if (index === question.answer) setTimeout(() => setChallengeIndex((value) => (value + 1) % challengeQuestions.length), 1100); }} /><div className="ca-challenge-controls"><Button tone="soft" onClick={() => { setChallengeIndex((value) => (value + question.answer + 1) % challengeQuestions.length); setChallengeFeedback(""); }}><ArrowLeft size={16}/> مسئلهٔ بعدی</Button><Button onClick={() => goTo("board")}><Grid2X2 size={16}/> رفتن به تخته</Button></div>{challengeFeedback && <div className={`ca-feedback ${challengeFeedback.startsWith("درست") ? "ca-feedback--success" : "ca-feedback--info"}`} role="status">{challengeFeedback}</div>}</div><aside className="ca-card ca-challenge-tip"><Lightbulb size={23}/><h3>ترفند حل مسئله</h3><p>زوج مرتب را همیشه به ترتیب بخوان: اول حرکت افقی، بعد حرکت عمودی. اگر نقطه روی شکل است، از محور‌ها آرام‌آرام تا آن برو.</p><div className="ca-chip-row"><span>آسان</span><span>متوسط</span><span>پیشرفته</span></div></aside></div></section>; };

  const renderQuiz = () => <section className="ca-content-section"><div className="ca-section-heading"><div><span className="ca-eyebrow">آماده‌ای خودت را بسنجی؟</span><h2>آزمون و ارزشیابی مختصات</h2><p>۴۰ سؤال متنوع در بانک آزمون؛ تعداد دلخواهت را انتخاب کن.</p></div><span className="ca-progress-pill"><Trophy size={16}/> {fa(coordinateQuizQuestions.length)} پرسش</span></div>{!quizStarted ? <div className="ca-card ca-quiz-start"><div className="ca-quiz-badge">📝</div><h3>آزمون را با تمرکز شروع کن</h3><p>پرسش‌های چهارگزینه‌ای، درست و نادرست، جای خالی و حل مسئله همراه با توضیح پاسخ هستند.</p><label className="ca-field"><span>تعداد پرسش‌ها</span><select value={quizCount} onChange={(event) => setQuizCount(Number(event.target.value))}><option value={5}>۵ پرسش</option><option value={10}>۱۰ پرسش</option><option value={20}>۲۰ پرسش</option><option value={40}>۴۰ پرسش</option></select></label><Button onClick={startQuiz}><Play size={17}/> شروع آزمون</Button></div> : quizDone ? <div className="ca-card ca-quiz-result"><span className="ca-quiz-badge">{quizCorrect >= quizCount * .8 ? "🏆" : "🌱"}</span><span className="ca-eyebrow">کارنامهٔ تو</span><h3>آزمون به پایان رسید!</h3><div className="ca-result-stats"><div><strong>{fa(quizCorrect)} از {fa(quizCount)}</strong><span>پاسخ درست</span></div><div><strong>{fa(Math.round((quizCorrect / quizCount) * 100))}٪</strong><span>درصد موفقیت</span></div><div><strong>{formatTime(quizSeconds)}</strong><span>زمان آزمون</span></div></div><div className="ca-result-explain"><strong>پاسخ‌نامه</strong><ol>{quizSet.map((question, index) => <li key={question.id}><span>{fa(index + 1)}. {question.prompt}</span><b className={quizAnswers[index] === question.answer ? "is-correct" : "is-wrong"}>{question.choices[question.answer]}</b><small>{question.explain}</small></li>)}</ol></div><div className="ca-weak-skills"><strong>برای مرور بیشتر</strong><p>{weakSkills.length ? weakSkills.join("، ") : "آفرین! در این آزمون نقطه‌ضعف مشخصی نداشتی."}</p></div><Button onClick={startQuiz}><RotateCcw size={16}/> تکرار آزمون</Button></div> : currentQuestion ? <div className="ca-quiz-layout"><div className="ca-card ca-quiz-question"><div className="ca-quiz-meta"><span>پرسش {fa(quizIndex + 1)} از {fa(quizCount)}</span><span>زمان: {formatTime(quizSeconds)}</span></div><div className="ca-quiz-progress"><span style={{ width: `${(quizIndex / quizCount) * 100}%` }}/></div><span className="ca-question-type">{currentQuestion.kind} · {currentQuestion.skill}</span><h3>{currentQuestion.prompt}</h3><QuizChoices choices={currentQuestion.choices} onChoose={answerQuiz} />{challengeFeedback && <div role="status" className={`ca-feedback ${challengeFeedback.startsWith("آفرین") ? "ca-feedback--success" : "ca-feedback--info"}`}>{challengeFeedback}</div>}</div><aside className="ca-card ca-quiz-sidebar"><span>تذکر کوچک</span><p>در زوج مرتب (x،y)، عدد اول همیشه افقی است و عدد دوم عمودی.</p><div className="ca-mini-grid">{Array.from({ length: 9 }, (_, index) => <i key={index}/>)}</div></aside></div> : null}</section>;

  const renderMissions = () => <section className="ca-content-section"><div className="ca-section-heading"><div><span className="ca-eyebrow">ماجراجویی ادامه دارد</span><h2>مأموریت‌های ریاضی</h2><p>هر مأموریت را کامل کن و نشان تازه‌ای به دست بیاور.</p></div><span className="ca-score-pill"><Trophy size={16}/> {fa(completedMissions.length)} نشان</span></div><div className="ca-mission-grid">{missions.map((mission, index) => { const done = completedMissions.includes(mission.title); return <article className={`ca-card ca-mission-card ${done ? "is-done" : ""}`} key={mission.title}><span className="ca-mission-number">{done ? <Check size={20}/> : fa(index + 1)}</span><div><h3>{mission.title}</h3><p>{mission.detail}</p></div><span className="ca-mission-reward">{done ? "به‌دست‌آمده" : mission.reward}</span>{!done && <Button tone="soft" onClick={() => goTo(mission.section)}>رفتن به مأموریت <ArrowLeft size={15}/></Button>}</article>; })}</div><div className="ca-feedback ca-feedback--info">پیشرفت مأموریت‌ها روی همین مرورگر نگه‌داری می‌شود.</div></section>;

  const sectionTitle: Record<Section, string> = { home: "خانه", learn: "آموزش مفاهیم", board: "تختهٔ مختصات", practice: "تمرین نقاط", pictures: "رسم تصویر", games: "بازی‌ها", challenge: "چالش‌ها", quiz: "آزمون", missions: "مأموریت‌ها" };
  const renderSection = () => {
    switch (section) {
      case "home": return renderHome();
      case "learn": return renderLearn();
      case "board": return renderBoard();
      case "practice": return renderPractice();
      case "pictures": return renderPictures();
      case "games": return renderGames();
      case "challenge": return renderChallenge();
      case "quiz": return renderQuiz();
      case "missions": return renderMissions();
    }
  };

  return <div className="coordinate-academy" dir="rtl" data-testid="coordinate-academy">
    <header className="ca-topbar"><button className="ca-brand" type="button" onClick={() => goTo("home")} aria-label="بازگشت به خانه"><span className="ca-brand__mark"><Grid2X2 size={22}/></span><span><strong>ماجراجویی در دنیای مختصات</strong><small>هر نقطه، یک نشانی دارد!</small></span></button><nav className="ca-nav" aria-label="بخش‌های سامانه">{cards.map((card) => <button key={card.section} type="button" className={section === card.section ? "is-active" : ""} onClick={() => goTo(card.section)}>{card.icon}<span>{card.title}</span></button>)}</nav><span className="ca-topbar__grade">پایهٔ ششم</span></header>
    <main className="ca-main"><div className="ca-breadcrumb"><button type="button" onClick={() => goTo("home")}><Home size={15}/> خانه</button>{section !== "home" && <><ChevronLeft size={14}/><strong>{sectionTitle[section]}</strong></>}</div>{renderSection()}<footer className="ca-footer"><span>ماجراجویی در دنیای مختصات</span><span>مختصات مثبت · ربع اول · مناسب پایهٔ ششم</span><button type="button" onClick={() => goTo("home")}><ArrowRight size={15}/> بازگشت به خانه</button></footer></main>
  </div>;
}

function PlusIcon() { return <span className="ca-plus-icon">+</span>; }
