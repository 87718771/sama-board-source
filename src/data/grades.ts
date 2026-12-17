export type GradeTheme = {
  accent: string;
  accentStrong: string;
  soft: string;
  tint: string;
  border: string;
};

export type Grade = {
  id: number;
  label: string;
  shortLabel: string;
  focus: string;
  tagline: string;
  description: string;
  welcome: string;
  mascot: string;
  image: string;
  imageAlt: string;
  theme: GradeTheme;
};

const artworkRoot = "/images";

export const heroImage = `${artworkRoot}/hero-class-branded.webp`;

export const grades: Grade[] = [
  {
    id: 1,
    label: "پایه اول",
    shortLabel: "کلاس اول",
    focus: "عددها و شمردن",
    tagline: "اولین قدم‌های عددها",
    description: "با شمردن، مقایسه و شکل‌های ساده، عددها را به دوست‌های تازه تبدیل می‌کنیم.",
    welcome:
      "سلام کوچولوی کنجکاو! به کلاس اول خوش آمدی. اینجا با عددها آشنا می‌شویم و هر روز یک قدم تازه برمی‌داریم.",
    mascot: "خرگوش کوچولو",
    image: `${artworkRoot}/grade-1.webp`,
    imageAlt: "تصویر کارتونی خرگوش سفید در حال شمردن سیب‌ها و چیدن مکعب‌های رنگی",
    theme: {
      accent: "#ef866f",
      accentStrong: "#954032",
      soft: "#ffe6de",
      tint: "#fff5f0",
      border: "#f5c7b9",
    },
  },
  {
    id: 2,
    label: "پایه دوم",
    shortLabel: "کلاس دوم",
    focus: "جمع و تفریق",
    tagline: "بازی با عددهای دوست‌داشتنی",
    description: "جمع و تفریق را با چوب‌خط و دسته‌های رنگی تمرین می‌کنیم و عددها را بهتر می‌شناسیم.",
    welcome:
      "به کلاس دوم خوش آمدی! اینجا با جمع و تفریق بازی می‌کنیم، عددها را کنار هم می‌گذاریم و جواب‌های تازه پیدا می‌کنیم.",
    mascot: "روباه نارنجی",
    image: `${artworkRoot}/grade-2.webp`,
    imageAlt: "تصویر کارتونی روباه نارنجی در حال کار با چوب‌خط و دو سبد توپ رنگی",
    theme: {
      accent: "#e7b24b",
      accentStrong: "#815609",
      soft: "#ffefcc",
      tint: "#fffaee",
      border: "#f1d798",
    },
  },
  {
    id: 3,
    label: "پایه سوم",
    shortLabel: "کلاس سوم",
    focus: "ضرب و الگوها",
    tagline: "ردپای الگوها را پیدا کن",
    description: "ردیف‌های ستاره‌ای، ضرب و الگوهای رنگی را کشف می‌کنیم و دنیای عددها را گسترده‌تر می‌بینیم.",
    welcome:
      "به کلاس سوم خوش آمدی! آماده‌ای ردپای الگوها را پیدا کنی؟ اینجا ضرب، ردیف‌ها و کشف‌های تازه در انتظار توست.",
    mascot: "خرس عسلی",
    image: `${artworkRoot}/grade-3.webp`,
    imageAlt: "تصویر کارتونی خرس قهوه‌ای با روسری سبز در حال چیدن ستاره‌های شکلاتی در ردیف",
    theme: {
      accent: "#57ae8a",
      accentStrong: "#2b654d",
      soft: "#e2f5e9",
      tint: "#f2fcf6",
      border: "#b6e0cb",
    },
  },
  {
    id: 4,
    label: "پایه چهارم",
    shortLabel: "کلاس چهارم",
    focus: "کسرها و شکل‌ها",
    tagline: "دنیای کسرها و هندسه",
    description: "با پیتزای کسری، تا کردن کاغذ و شکل‌های هندسی، بخش‌های مساوی را لمس می‌کنیم.",
    welcome:
      "به کلاس چهارم خوش آمدی! امروز بخش‌های مساوی را پیدا می‌کنیم، با کسرها آشنا می‌شویم و شکل‌ها را از نزدیک می‌بینیم.",
    mascot: "جغد دانا",
    image: `${artworkRoot}/grade-4.webp`,
    imageAlt: "تصویر کارتونی جغد بنفش با عینک در حال مرتب کردن برش‌های مساوی یک پیتزا",
    theme: {
      accent: "#9884d2",
      accentStrong: "#554184",
      soft: "#eee7ff",
      tint: "#faf7ff",
      border: "#d6caf1",
    },
  },
  {
    id: 5,
    label: "پایه پنجم",
    shortLabel: "کلاس پنجم",
    focus: "اعشار و اندازه‌گیری",
    tagline: "دقت، اندازه و کشف",
    description: "با ترازو، پیمانه و قطعه‌های ارزش مکانی، اندازه‌ها و عددهای اعشاری را دقیق‌تر می‌بینیم.",
    welcome:
      "به کلاس پنجم خوش آمدی! اینجا با ترازو و پیمانه اندازه می‌گیریم، عددهای اعشاری را مقایسه می‌کنیم و دقیق‌تر نگاه می‌کنیم.",
    mascot: "لاک‌پشت سبز",
    image: `${artworkRoot}/grade-5.webp`,
    imageAlt: "تصویر کارتونی لاک‌پشت سبز در حال مقایسه پیمانه‌ها و قطعه‌های ارزش مکانی",
    theme: {
      accent: "#5a9fcf",
      accentStrong: "#2b5e80",
      soft: "#e2f1fc",
      tint: "#f2f9fe",
      border: "#b9dcf0",
    },
  },
  {
    id: 6,
    label: "پایه ششم",
    shortLabel: "کلاس ششم",
    focus: "هندسه و استدلال",
    tagline: "برای ذهن‌های جست‌وجوگر",
    description: "حجم‌ها، نسبت‌ها و مسئله‌های چندمرحله‌ای را با هم بررسی می‌کنیم و برای هر کشف دلیل می‌آوریم.",
    welcome:
      "به کلاس ششم خوش آمدی! اینجا شکل‌های سه‌بعدی را بررسی می‌کنیم، مسئله‌های چندمرحله‌ای را حل می‌کنیم و برای هر جواب دلیل می‌آوریم.",
    mascot: "گربه سفید",
    image: `${artworkRoot}/grade-6.webp`,
    imageAlt: "تصویر کارتونی گربه سفید با روسری صورتی در حال بررسی شکل‌های هندسی سه‌بعدی",
    theme: {
      accent: "#db86a2",
      accentStrong: "#85394f",
      soft: "#ffe7ef",
      tint: "#fff5f8",
      border: "#efc3d1",
    },
  },
];

export const getGradeById = (id: string | number) => {
  const numericId = typeof id === "number" ? id : Number(id);
  return grades.find((grade) => grade.id === numericId);
};

export const toPersianNumber = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
