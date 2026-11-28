export type GameKind = "quiz" | "matching" | "ordering" | "trueFalse" | "memory";

export type GameQuestion = {
  id: string;
  prompt: string;
  options?: string[];
  answer: string;
  pairs?: { left: string; right: string }[];
  items?: string[];
};

export type GameDefinition = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  kind: GameKind;
  duration: string;
  questions: GameQuestion[];
};

export const games: GameDefinition[] = [
  {
    id: "quiz",
    title: "اختبر معلوماتك",
    subtitle: "أسئلة اختيار من متعدد",
    icon: "✦",
    kind: "quiz",
    duration: "٣ دقائق",
    questions: [
      { id: "q1", prompt: "ما عاصمة المغرب؟", options: ["الرباط", "فاس", "مراكش"], answer: "الرباط" },
      { id: "q2", prompt: "ما القيمة التي تعني حفظ الأمانة؟", options: ["الكرم", "الصدق", "الشجاعة"], answer: "الصدق" },
      { id: "q3", prompt: "أي مدينة تُعرف بالمدينة الحمراء؟", options: ["طنجة", "مراكش", "تطوان"], answer: "مراكش" },
    ],
  },
  {
    id: "matching",
    title: "طابق المعاني",
    subtitle: "أوصل القيمة بمعناها",
    icon: "⌘",
    kind: "matching",
    duration: "٤ دقائق",
    questions: [{
      id: "m1",
      prompt: "اختر معنى كل قيمة",
      answer: "",
      pairs: [
        { left: "التعاون", right: "العمل معاً" },
        { left: "الكرم", right: "العطاء بسخاء" },
        { left: "الصبر", right: "الثبات عند الشدائد" },
      ],
    }],
  },
  {
    id: "ordering",
    title: "رتّب الحكاية",
    subtitle: "ضع الأحداث في تسلسلها",
    icon: "↕",
    kind: "ordering",
    duration: "٣ دقائق",
    questions: [{
      id: "o1",
      prompt: "رتّب خطوات زراعة نبتة",
      answer: "نضع البذرة|نسقي التربة|تظهر النبتة|تنمو الأوراق",
      items: ["نضع البذرة", "نسقي التربة", "تظهر النبتة", "تنمو الأوراق"],
    }],
  },
  {
    id: "true-false",
    title: "صح أم خطأ",
    subtitle: "قرّر بسرعة واكتشف",
    icon: "✓",
    kind: "trueFalse",
    duration: "دقيقتان",
    questions: [
      { id: "tf1", prompt: "الماء مورد طبيعي يجب المحافظة عليه.", options: ["صح", "خطأ"], answer: "صح" },
      { id: "tf2", prompt: "العمل الجماعي يعني أن يعمل كل شخص وحده.", options: ["صح", "خطأ"], answer: "خطأ" },
      { id: "tf3", prompt: "تعلّم مهارة جديدة يمكن أن يحدث في أي عمر.", options: ["صح", "خطأ"], answer: "صح" },
    ],
  },
  {
    id: "memory",
    title: "ذاكرة القيم",
    subtitle: "اكشف البطاقات المتشابهة",
    icon: "▦",
    kind: "memory",
    duration: "٣ دقائق",
    questions: [{
      id: "mem1",
      prompt: "اقلب البطاقات واعثر على الأزواج",
      answer: "",
      pairs: [
        { left: "صدق", right: "صدق" },
        { left: "عطاء", right: "عطاء" },
        { left: "تعاون", right: "تعاون" },
      ],
    }],
  },
];

export const categories = [
  { title: "قيمنا", icon: "♡", tint: "#F6E8E1", gameId: "quiz" },
  { title: "تراثنا", icon: "⌂", tint: "#EAE8F3", gameId: "matching" },
  { title: "بيئتنا", icon: "❋", tint: "#E1F0E7", gameId: "ordering" },
  { title: "مهاراتي", icon: "✎", tint: "#F5EDD9", gameId: "true-false" },
];

export const getGame = (id: string) => games.find((game) => game.id === id);

export const missions = [
  { id: "water", title: "رفيق الماء", detail: "أغلق الصنبور أثناء تنظيف أسنانك.", icon: "❋" },
  { id: "kindness", title: "كلمة طيبة", detail: "شارك اليوم كلمة امتنان مع شخص تحبه.", icon: "♡" },
  { id: "reading", title: "حكاية من تراثنا", detail: "اسأل أحد أفراد عائلتك عن حكاية قديمة.", icon: "⌂" },
];
