export type ToolIconName =
  | "tenFrame"
  | "numberLine"
  | "abacus"
  | "pattern"
  | "placeValue"
  | "clock"
  | "addSubtract"
  | "multiplication"
  | "fraction"
  | "perimeter"
  | "fractionCompare"
  | "angle"
  | "bigNumbers"
  | "decimal"
  | "percent"
  | "volume"
  | "ratio"
  | "equation"
  | "probability"
  | "pen"
  | "bundles"
  | "symmetry"
  | "shapes"
  | "ruler"
  | "grid"
  | "calculator"
  | "coordinates";

export type MathTool = {
  id: string;
  gradeId: number;
  number: number;
  title: string;
  description: string;
  skill: string;
  instructions: string;
  tip: string;
  icon: ToolIconName;
  isCommon?: boolean;
};

export const tools: MathTool[] = [
  {
    id: "ten-frame",
    gradeId: 1,
    number: 1,
    title: "قاب ده‌تایی",
    description: "با پر کردن خانه‌ها بشمار و عددها را تا ۲۰ بساز.",
    skill: "عدد و شمارش",
    instructions:
      "روی خانه‌های قاب بزن یا با دکمه‌های کنار آن تعداد را تغییر بده. هر قاب کامل، یک دسته ده‌تایی است.",
    tip: "قبل از شمردن، حدس بزن چند خانه پر است؛ بعد بشمار.",
    icon: "tenFrame",
  },
  {
    id: "number-line",
    gradeId: 1,
    number: 2,
    title: "خط عدد",
    description: "روی خط عدد حرکت کن و همسایه‌های هر عدد را ببین.",
    skill: "عدد و مقایسه",
    instructions:
      "روی هر عدد بزن تا نشانگر روی خط حرکت کند. عدد انتخاب‌شده، عدد قبل و بعد و زوج یا فرد بودن آن را ببین.",
    tip: "عددهای زوج را با یک رنگ و عددهای فرد را با رنگ دیگر پیدا کن.",
    icon: "numberLine",
  },
  {
    id: "shape-pattern",
    gradeId: 1,
    number: 3,
    title: "الگوی شکل‌ها",
    description: "شکل بعدی الگو را پیدا کن و مسیر رنگ‌ها را ادامه بده.",
    skill: "الگو و منطق",
    instructions:
      "به ترتیب شکل‌ها نگاه کن، شکل بعدی را از بین گزینه‌ها انتخاب کن و بعد الگوی تازه را امتحان کن.",
    tip: "الگو را با صدای بلند بخوان: دایره، ستاره، دایره، ستاره...",
    icon: "pattern",
  },
  {
    id: "place-value",
    gradeId: 2,
    number: 1,
    title: "جدول ارزش مکانی",
    description: "با میله‌های ده‌تایی و مکعب‌های یکی، عدد بساز.",
    skill: "عدد و ارزش مکانی",
    instructions:
      "تعداد دهگان و یکی‌ها را تغییر بده. عدد ساخته‌شده و شکل گسترده آن را ببین.",
    tip: "هر میله ده‌تایی برابر ۱۰ مکعب یکی است.",
    icon: "placeValue",
  },
  {
    id: "clock",
    gradeId: 2,
    number: 2,
    title: "ساعت آموزشی تعاملی",
    description: "عقربه‌ها را با لمس یا ماوس حرکت بده و ساعت کامل، نیم‌ساعت و ربع‌ساعت را تمرین کن.",
    skill: "زمان و اندازه‌گیری",
    instructions:
      "عقربه‌ها را بکش، گام ۱ یا ۵ دقیقه را انتخاب کن، درس‌های ساعت کامل، نیم‌ساعت، ربع‌ساعت و گذر زمان را ببین و در آزمون پاسخ بده.",
    tip: "برای نیم‌ساعت، عقربه دقیقه‌شمار روی ۶ و عقربه ساعت‌شمار بین دو عدد است.",
    icon: "clock",
  },
  {
    id: "add-subtract",
    gradeId: 2,
    number: 3,
    title: "ماشین جمع و تفریق",
    description: "دو عدد را وارد کن و حاصل جمع یا تفریق را ببین.",
    skill: "جمع و تفریق",
    instructions:
      "اعداد را تغییر بده و بین جمع و تفریق جابه‌جا شو. چوب‌خط‌ها مقدار هر عدد را نشان می‌دهند.",
    tip: "در تفریق، عدد بزرگ‌تر را اول بگذار تا تعداد باقی‌مانده را راحت‌تر ببینی.",
    icon: "addSubtract",
  },
  {
    id: "multiplication-grid",
    gradeId: 3,
    number: 1,
    title: "جدول ضرب تعاملی",
    description: "خانه‌های جدول را لمس کن و آرایه ضرب را ببین.",
    skill: "ضرب و آرایه",
    instructions:
      "یک سطر و ستون انتخاب کن. حاصل ضرب و آرایه نقطه‌ای آن را ببین؛ هر ردیف یک گروه است.",
    tip: "جابه‌جایی عددها در ضرب، حاصل را تغییر نمی‌دهد.",
    icon: "multiplication",
  },
  {
    id: "fraction-strips",
    gradeId: 3,
    number: 2,
    title: "کسر با نوار",
    description: "یک نوار را به قسمت‌های مساوی تقسیم کن و کسر بساز.",
    skill: "کسر و بخش‌های مساوی",
    instructions:
      "تعداد قسمت‌ها و قسمت‌های رنگی را تغییر بده. کسر ساخته‌شده را ببین و روی نوار لمس کن.",
    tip: "برای اینکه نوار را کسر کنیم، همه قسمت‌ها باید هم‌اندازه باشند.",
    icon: "fraction",
  },
  {
    id: "perimeter-area",
    gradeId: 3,
    number: 3,
    title: "محیط و مساحت",
    description: "طول و عرض شکل را تغییر بده و محیط و مساحت را مقایسه کن.",
    skill: "محیط و مساحت",
    instructions:
      "طول و عرض مستطیل را تنظیم کن. تعداد خانه‌های رنگی مساحت و خط دور شکل محیط را نشان می‌دهد.",
    tip: "مساحت را با واحد مربع و محیط را با واحد طول می‌شماریم.",
    icon: "perimeter",
  },
  {
    id: "fraction-compare",
    gradeId: 4,
    number: 1,
    title: "مقایسه کسرها",
    description: "دو کسر بساز و ببین کدام بزرگ‌تر است.",
    skill: "کسر و مقایسه",
    instructions:
      "صورت و مخرج هر دو کسر را تغییر بده. نوارهای رنگی و علامت مقایسه به تو کمک می‌کنند.",
    tip: "اگر مخرج‌ها برابر باشند، کسری که صورت بزرگ‌تری دارد، بزرگ‌تر است.",
    icon: "fractionCompare",
  },
  {
    id: "angle-lab",
    gradeId: 4,
    number: 2,
    title: "کارگاه زاویه",
    description: "زاویه را بچرخان و نوع آن را تشخیص بده.",
    skill: "هندسه و زاویه",
    instructions:
      "دستگیره زاویه را حرکت بده. درجه زاویه و دسته آن (تند، قائمه، باز، نیم‌صفحه) تغییر می‌کند.",
    tip: "زاویه قائمه دقیقاً ۹۰ درجه است و گوشه کاغذ می‌تواند الگوی خوبی باشد.",
    icon: "angle",
  },
  {
    id: "big-numbers",
    gradeId: 4,
    number: 3,
    title: "عددهای بزرگ",
    description: "رقم‌های یک عدد شش‌رقمی را تغییر بده و ارزش هر رقم را ببین.",
    skill: "عدد و ارزش مکانی",
    instructions:
      "هر رقم را کم یا زیاد کن. عدد کامل و شکل گسترده آن را در جدول ارزش مکانی ببین.",
    tip: "ارزش هر رقم به جای آن بستگی دارد؛ ۵ در دهگان هزار با ۵ در دهگان فرق دارد.",
    icon: "bigNumbers",
  },
  {
    id: "place-value-smart",
    gradeId: 4,
    number: 4,
    title: "جدول ارزش مکانی هوشمند",
    description: "از یکان تا میلیارد رقم وارد کن و عدد را بساز، بخوان و تجزیه کن.",
    skill: "عددهای بزرگ و ارزش مکانی",
    instructions: "طبقه‌ها را به‌ترتیب اضافه کن، رقم‌ها را وارد کن و ارزش هر جایگاه، عدد به حروف و تجزیهٔ آن را بررسی کن.",
    tip: "هر خانه فقط یک رقم می‌گیرد؛ صفر جایگاه رقم‌های دیگر را نگه می‌دارد.",
    icon: "placeValue",
  },
  {
    id: "decimal-lab",
    gradeId: 5,
    number: 1,
    title: "کارگاه اعشار",
    description: "دهم و صدم را جابه‌جا کن و عدد اعشاری بساز.",
    skill: "عدد اعشاری",
    instructions:
      "بخش صحیح، دهم و صدم را تنظیم کن. عدد اعشاری، شکل گسترده و خانه‌های صدم را ببین.",
    tip: "هر دهم برابر ۱۰ صدم است.",
    icon: "decimal",
  },
  {
    id: "percent-bar",
    gradeId: 5,
    number: 2,
    title: "نوار درصد",
    description: "درصد را تغییر بده و کسر و اعشار معادل آن را ببین.",
    skill: "درصد و کسر",
    instructions:
      "دستگیره درصد را حرکت بده یا یکی از درصدهای آماده را انتخاب کن. نوار ۱۰۰ خانه‌ای، درصد را نشان می‌دهد.",
    tip: "۵۰٪ یعنی نصف و ۲۵٪ یعنی یک‌چهارم.",
    icon: "percent",
  },
  {
    id: "volume-lab",
    gradeId: 5,
    number: 3,
    title: "جعبه حجم",
    description: "ابعاد مکعب‌مستطیل را تغییر بده و حجم را محاسبه کن.",
    skill: "حجم و اندازه",
    instructions:
      "طول، عرض و ارتفاع را تنظیم کن. حجم، مساحت سطح و شکل سه‌بعدی را ببین.",
    tip: "حجم را با مکعب واحد اندازه می‌گیریم.",
    icon: "volume",
  },
  {
    id: "ratio-mixer",
    gradeId: 6,
    number: 1,
    title: "نسبت و مخلوط",
    description: "آب و آبمیوه را مخلوط کن و نسبت ساده‌شده را ببین.",
    skill: "نسبت و تناسب",
    instructions:
      "مقدار آبمیوه و آب را تغییر بده. نسبت، شکل ساده‌شده و مقدار کل را ببین.",
    tip: "نسبت ۲ به ۴ با نسبت ۱ به ۲ برابر است.",
    icon: "ratio",
  },
  {
    id: "balance-equation",
    gradeId: 6,
    number: 2,
    title: "ترازوی معادله",
    description: "مقدار x را پیدا کن و ترازو را به تعادل برسان.",
    skill: "معادله و استدلال",
    instructions:
      "دستگیره x را تغییر بده تا دو طرف معادله برابر شوند. وقتی ترازو صاف شد، جواب درست است.",
    tip: "برای پیدا کردن x، کاری کن دو طرف ترازو دقیقاً هم‌وزن شوند.",
    icon: "equation",
  },
  {
    id: "probability-spinner",
    gradeId: 6,
    number: 3,
    title: "گردونه احتمال",
    description: "گردونه را بچرخان و احتمال هر رنگ را مشاهده کن.",
    skill: "احتمال و کسر",
    instructions:
      "تعداد بخش‌ها را انتخاب کن، گردونه را بچرخان و نتیجه‌ها را بشمار. احتمال هر بخش را ببین.",
    tip: "با بیشتر شدن تعداد چرخش‌ها، نتیجه‌ها به احتمال نظری نزدیک‌تر می‌شوند.",
    icon: "probability",
  },
];

const commonToolTemplates: Omit<MathTool, "gradeId" | "number">[] = [
  {
    id: "pen-eraser",
    title: "قلم و پاک‌کن",
    description: "روی تخته بنویس، شکل بکش و هر وقت خواستی پاک کن.",
    skill: "رسم و نوشتن",
    instructions: "رنگ و اندازه قلم را انتخاب کن، روی بوم بکش و با پاک‌کن بخش‌های دلخواه را پاک کن.",
    tip: "برای توضیح راه‌حل، از رنگ‌های جدا برای داده و پاسخ استفاده کن.",
    icon: "pen",
    isCommon: true,
  },
  {
    id: "number-line-common",
    title: "محور اعداد",
    description: "اعداد مثبت و منفی را روی محور پیدا کن و پرش انجام بده.",
    skill: "اعداد صحیح",
    instructions: "روی محور نقطه شروع و تعداد پرش‌ها را انتخاب کن؛ حرکت به راست جمع و حرکت به چپ تفریق است.",
    tip: "پرش‌های مساوی، الگوی تغییر عدد را روشن می‌کنند.",
    icon: "numberLine",
    isCommon: true,
  },
  {
    id: "abacus-common",
    title: "چرتکه آموزشی",
    description: "مهره‌ها را حرکت بده و عدد را با یکان، دهگان و صدگان بساز.",
    skill: "شمارش و ارزش مکانی",
    instructions: "روی مهره هر میله بزن تا آن را به سمت شمارش ببری. رقم هر مرتبه و عدد کامل هم‌زمان نمایش داده می‌شود.",
    tip: "از یکان شروع کن و هر ۱۰ مهره را با یک مهره در مرتبه بعدی مقایسه کن.",
    icon: "abacus",
    isCommon: true,
  },
  {
    id: "place-value-table",
    title: "جدول ارزش مکانی",
    description: "یکی تا میلیون را کنار هم بچین و عدد بساز.",
    skill: "ارزش مکانی",
    instructions: "برای هر ستون رقم انتخاب کن و عدد ساخته‌شده و شکل گسترده آن را بخوان.",
    tip: "صفر هم جای یک رقم است و جایگاه عدد را حفظ می‌کند.",
    icon: "placeValue",
    isCommon: true,
  },
  {
    id: "place-value-bundles",
    title: "چینه‌های ارزش مکانی",
    description: "بسته‌ها را باز کن و تبدیل ۱۰ یکی به یک ده‌تایی را ببین.",
    skill: "تبدیل و دسته‌بندی",
    instructions: "با دوبار کلیک روی هر بسته، آن را به ۱۰ بسته کوچک‌تر باز کن؛ دوباره کلیک کن تا به اجزای ریزتر برسد.",
    tip: "بازکردن بسته‌ها راهی دیداری برای فهم تقسیم و خارج‌قسمت است.",
    icon: "bundles",
    isCommon: true,
  },
  {
    id: "symmetry-lab",
    title: "آزمایشگاه تقارن",
    description: "از کشف تقارن تا قرینه‌سازی روی شبکه، با شش مسیر پایه‌ای، بوم رسم، بازی و آزمون.",
    skill: "تقارن پایهٔ اول تا ششم",
    instructions: "پایه و فعالیت را انتخاب کن؛ با رسم، جابه‌جایی محور و مرکز، الگوها، بازی‌ها و آزمون تعاملی تقارن را تجربه کن.",
    tip: "تقارن مرکزی دقیقاً با دوران ۱۸۰ درجه تعریف می‌شود؛ تقارن چرخشی می‌تواند زاویه‌های دیگری هم داشته باشد.",
    icon: "symmetry",
    isCommon: true,
  },
  {
    id: "geometry-shapes",
    title: "اشکال و گسترده‌ها",
    description: "شکل سه‌بعدی را بچرخان و با دکمهٔ «دیدن گسترده» گسترده‌اش را باز کن.",
    skill: "هندسه و حجم",
    instructions: "شکل را انتخاب کن، با لغزنده بچرخان و دکمهٔ «دیدن گسترده» را بزن تا گستردهٔ همان شکل را ببینی.",
    tip: "گسترده نشان می‌دهد چند وجه برای ساختن یک حجم لازم است.",
    icon: "shapes",
    isCommon: true,
  },
  {
    id: "ruler-protractor",
    title: "خط‌کش و نقاله",
    description: "طول بگیر و زاویه‌های شکل را روی تخته رسم کن.",
    skill: "اندازه‌گیری",
    instructions: "ابزار را انتخاب کن، طول یا زاویه را تغییر بده و مقدار اندازه‌گیری‌شده را بخوان.",
    tip: "واحد اندازه‌گیری را همیشه کنار عدد بنویس.",
    icon: "ruler",
    isCommon: true,
  },
  {
    id: "grid-board",
    title: "صفحه شطرنجی",
    description: "روی شبکه شکل رسم کن و محیط و مساحت را ببین.",
    skill: "رسم، محیط و مساحت",
    instructions: "تعداد خانه‌ها را انتخاب کن و روی شبکه بکش؛ خانه‌های رنگی مساحت و دورخط، محیط را نشان می‌دهد.",
    tip: "هر خانه شبکه یک واحد مربع است.",
    icon: "grid",
    isCommon: true,
  },
  {
    id: "fraction-tool",
    title: "آزمایشگاه کسر",
    description: "نوار و دایره کسری را هم‌زمان ببین و کسرها را مقایسه کن.",
    skill: "کسر و عملیات",
    instructions: "مخرج و صورت را تغییر بده و بین نوار و دایره جابه‌جا شو تا مخرج مشترک تصویری را ببینی.",
    tip: "کسرهای هم‌ارز اندازه تصویری یکسانی دارند.",
    icon: "fraction",
    isCommon: true,
  },
  {
    id: "calculation-lab",
    title: "ابزار محاسبات",
    description: "جمع، تفریق، ضرب و تقسیم را با مدل تصویری تمرین کن.",
    skill: "چهار عمل اصلی",
    instructions: "عمل را انتخاب کن و دو عدد را تغییر بده؛ مدل دسته‌ها و پاسخ هم‌زمان به‌روز می‌شوند.",
    tip: "اول مدل تصویری را توضیح بده، بعد پاسخ عددی را بخوان.",
    icon: "calculator",
    isCommon: true,
  },
  {
    id: "clock-class",
    title: "ساعت آموزشی تعاملی",
    description: "یک ساعت واقعی روی تخته بگذار و عقربه‌ها را با لمس یا ماوس جابه‌جا کن.",
    skill: "زمان",
    instructions: "ساعت را به وسایل ترسیم اضافه کن؛ آن را جابه‌جا، بزرگ و کوچک کن و عقربه‌ها، عدد دیجیتال و گام دقیقه را کنترل کن.",
    tip: "برای خواندن ساعت، اول عقربه ساعت‌شمار و بعد دقیقه‌شمار را بخوان.",
    icon: "clock",
    isCommon: true,
  },
  {
    id: "cube-3d",
    title: "مکعب سه‌بعدی",
    description: "ابعاد مکعب‌مستطیل را تغییر بده و حجم را ببین.",
    skill: "حجم",
    instructions: "طول، عرض و ارتفاع را تغییر بده و حجم مکعب‌واحدها را بشمار.",
    tip: "حجم برابر است با طول × عرض × ارتفاع.",
    icon: "volume",
    isCommon: true,
  },
  {
    id: "coordinate-plane",
    title: "ماجراجویی در دنیای مختصات",
    description: "درس، تختهٔ هوشمند، تمرین، هفت بازی و آزمون ۴۰ پرسشی مختصات پایهٔ ششم.",
    skill: "مختصات پایهٔ ششم · فقط ربع اول",
    instructions: "از چهار درس شروع کن، بعد با تخته نقطه رسم کن، بازی‌ها را انجام بده و در آزمون دانسته‌هایت را بسنج.",
    tip: "در زوج مرتب (x،y)، اول روی محور افقی و بعد روی محور عمودی حرکت کن.",
    icon: "coordinates",
    isCommon: true,
  },
];

export const getCommonTools = (gradeId: number): MathTool[] => {
  const offset = tools.filter((tool) => tool.gradeId === gradeId).length;
  return commonToolTemplates.map((tool, index) => ({ ...tool, gradeId, number: offset + index + 1 }));
};

export const getGradeTools = (gradeId: number) =>
  tools.filter((tool) => tool.gradeId === gradeId);

export const getToolsByGrade = (gradeId: number) => {
  const items = [...getGradeTools(gradeId), ...getCommonTools(gradeId)];
  return items.map((tool, index) => ({ ...tool, number: index + 1 }));
};

export const getToolById = (gradeId: number, toolId: string) =>
  getToolsByGrade(gradeId).find((tool) => tool.id === toolId);
