export type GameKind = "quiz" | "matching" | "ordering" | "trueFalse" | "memory" | "scenario";

export type GameQuestion = {
  id: string;
  prompt: string;
  options?: string[];
  answer: string;
  explanation?: string;
  context?: string;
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
  featured?: boolean;
};

export const games: GameDefinition[] = [
  {
    id: "scenario",
    title: "تحدّي المعرفة والممارسة",
    subtitle: "مواقف واقعية واختيار السلوك الأقوم",
    icon: "⌘",
    kind: "scenario",
    duration: "٥ دقائق",
    featured: true,
    questions: [
      {
        id: "s1",
        context: "في الحي والبيئة",
        prompt: "لاحظت تراكم النفايات عند مدخل الحي. ما المبادرة الأنسب؟",
        options: ["أكتفي بانتقاد الجيران على الإنترنت.", "أنظّم مع الجيران حملة آمنة للتنظيف والتوعية.", "أتجاهل الأمر لأنه ليس من مسؤوليتي."],
        answer: "أنظّم مع الجيران حملة آمنة للتنظيف والتوعية.",
        explanation: "المبادرة الآمنة والتعاون مع المجتمع يحوّلان الاهتمام بالبيئة إلى أثر ملموس.",
      },
      {
        id: "s2",
        context: "في المدرسة أو الجامعة",
        prompt: "زميلك يواجه صعوبة في مادة دراسية ويشعر بالإحباط. كيف تساعده؟",
        options: ["أخصص وقتاً لمراجعة الدرس معه وأشجعه.", "أخبره أن المادة صعبة ولن ينجح.", "أتجاهل طلبه وأواصل عملي."],
        answer: "أخصص وقتاً لمراجعة الدرس معه وأشجعه.",
        explanation: "مشاركة المعرفة والدعم العملي يعززان التعاون والثقة بالنفس.",
      },
      {
        id: "s3",
        context: "في العالم الرقمي",
        prompt: "وصلك خبر غير موثّق في مجموعة دردشة. ما التصرف المسؤول؟",
        options: ["أعيد إرساله بسرعة.", "أتحقق من مصدر موثوق قبل النشر.", "أضيف إليه تفاصيل من عندي."],
        answer: "أتحقق من مصدر موثوق قبل النشر.",
        explanation: "التحقق قبل المشاركة يحمي الآخرين من الشائعات والضرر.",
      },
      {
        id: "s4",
        context: "في الأسرة",
        prompt: "تستعد أسرتك لاستقبال ضيوف والمنزل يحتاج إلى المساعدة. ماذا تفعل؟",
        options: ["أبادر بالمساعدة بما أستطيع.", "أنتظر حتى يطلب مني أحد ذلك.", "أدخل غرفتي وأترك العمل للجميع."],
        answer: "أبادر بالمساعدة بما أستطيع.",
        explanation: "المبادرة في البيت صورة عملية من صور المسؤولية والاهتمام بالآخرين.",
      },
    ],
  },
  {
    id: "quiz",
    title: "مشكاة القيم",
    subtitle: "مسابقة ثقافية تربوية مع مؤقّت",
    icon: "ϟ",
    kind: "quiz",
    duration: "٥ أسئلة",
    featured: true,
    questions: [
      { id: "q1", prompt: "ما الشعار المركزي لمبادرة بصمة مشكاة؟", options: ["العلم نور والجهل ظلام", "من المعرفة إلى الممارسة", "معاً نحو القمة", "القراءة حياة"], answer: "من المعرفة إلى الممارسة", explanation: "تدعو المبادرة إلى تحويل المعرفة والقيم إلى سلوك وأثر يومي." },
      { id: "q2", prompt: "أي سلوك يعبّر عن روح المبادرة الكشفية؟", options: ["فعل خير نافع كل يوم", "تجنب العمل الجماعي", "انتظار الآخرين دائماً"], answer: "فعل خير نافع كل يوم", explanation: "المبادرة اليومية والعمل النافع من القيم التي تشجع عليها التربية الكشفية." },
      { id: "q3", prompt: "متى تأسست جمعية العلماء المسلمين الجزائريين؟", options: ["1921م", "1931م", "1954م", "1962م"], answer: "1931م", explanation: "تأسست جمعية العلماء المسلمين الجزائريين سنة 1931م." },
      { id: "q4", prompt: "رأيت صنبور ماء يقطر في المدرسة. ما التصرف العملي؟", options: ["أغلقه وأبلّغ المسؤول إن كان معطلاً.", "أتجاهله لأنه ليس في بيتي.", "أصوره فقط."], answer: "أغلقه وأبلّغ المسؤول إن كان معطلاً.", explanation: "ترشيد الماء يبدأ بخطوة عملية، وإبلاغ المسؤول يساعد على إصلاح العطل." },
      { id: "q5", prompt: "ما الخطوة الأولى قبل مشاركة خبرٍ متداول؟", options: ["التحقق من مصدره", "إضافة رأيي إليه", "إرساله إلى الجميع"], answer: "التحقق من مصدره", explanation: "التحقق يحمي المجتمع من تداول المعلومات المضللة." },
    ],
  },
  {
    id: "ordering",
    title: "رتّب خطوات الأثر",
    subtitle: "خطّط لمبادرة من الفكرة إلى الاستدامة",
    icon: "↕",
    kind: "ordering",
    duration: "تحدّيان",
    featured: true,
    questions: [
      {
        id: "o1",
        prompt: "رتّب مراحل إطلاق مبادرة لتشجير الحي",
        answer: "تحديد الحاجة|التخطيط وتنسيق الفريق|غرس الأشجار|تنظيم الرعاية المستمرة",
        items: ["تحديد الحاجة", "التخطيط وتنسيق الفريق", "غرس الأشجار", "تنظيم الرعاية المستمرة"],
        explanation: "تبدأ المبادرة بملاحظة الحاجة، ثم التخطيط، فالتنفيذ، ثم متابعة الأثر.",
      },
      {
        id: "o2",
        prompt: "رتّب كيف تتحول المعرفة إلى سلوك يومي",
        answer: "فهم الفكرة|اختيار سلوك عملي|تطبيقه في موقف يومي|مراجعته ومشاركة أثره",
        items: ["فهم الفكرة", "اختيار سلوك عملي", "تطبيقه في موقف يومي", "مراجعته ومشاركة أثره"],
        explanation: "الفهم يوجّه الاختيار، ثم تأتي الممارسة ومراجعة أثرها.",
      },
    ],
  },
  {
    id: "matching",
    title: "صِل واكتشف",
    subtitle: "طابق القيمة بمعناها العملي",
    icon: "⟷",
    kind: "matching",
    duration: "٤ دقائق",
    questions: [{
      id: "m1",
      prompt: "اختر معنى كل قيمة",
      answer: "",
      pairs: [
        { left: "التعاون", right: "العمل معاً لتحقيق هدف" },
        { left: "الأمانة", right: "حفظ الحقوق وأداء المسؤولية" },
        { left: "الرفق", right: "التعامل بلطف ورحمة" },
      ],
    }],
  },
  {
    id: "true-false",
    title: "صح أم خطأ؟",
    subtitle: "قرّر وتعرّف على السبب",
    icon: "✓",
    kind: "trueFalse",
    duration: "٣ دقائق",
    questions: [
      { id: "tf1", prompt: "التحقق من الخبر قبل مشاركته مسؤولية رقمية.", options: ["صح", "خطأ"], answer: "صح", explanation: "التحقق يساعد على وقف الشائعات وحماية الآخرين." },
      { id: "tf2", prompt: "يمكن لمبادرة صغيرة أن تُحدث فرقاً في الحي.", options: ["صح", "خطأ"], answer: "صح", explanation: "الأثر المجتمعي يبدأ غالباً بخطوة صغيرة وتعاون مستمر." },
      { id: "tf3", prompt: "ترشيد الماء مسؤولية تقع على الآخرين فقط.", options: ["صح", "خطأ"], answer: "خطأ", explanation: "كل فرد يستطيع المساهمة في حماية الموارد." },
    ],
  },
  {
    id: "memory",
    title: "الذاكرة الذكية",
    subtitle: "اكشف أزواج القيم ومعانيها",
    icon: "▦",
    kind: "memory",
    duration: "٣ دقائق",
    questions: [{
      id: "mem1",
      prompt: "اقلب البطاقات واعثر على الأزواج المتطابقة",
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
  { title: "القيم الإسلامية", icon: "♡", tint: "#F7EEDA", gameId: "scenario", detail: "الصدق، الأمانة، الرحمة، الصبر، والتسامح.", available: true },
  { title: "السيرة النبوية", icon: "☾", tint: "#E8F0E7", gameId: "matching", detail: "مواقف تربوية وأخلاق نبيلة ودروس وعبر.", available: false },
  { title: "القرآن الكريم", icon: "▤", tint: "#E9E8F1", gameId: "true-false", detail: "مسار قيد الإعداد والمراجعة العلمية.", available: false },
  { title: "الصحابة والتاريخ", icon: "⌂", tint: "#F6E8E1", gameId: "quiz", detail: "شخصيات ومحطات من تاريخنا الإسلامي والجزائري.", available: true },
  { title: "المهارات الحياتية", icon: "✧", tint: "#E1F0E7", gameId: "ordering", detail: "القيادة، التواصل، إدارة الوقت، وحل المشكلات.", available: true },
  { title: "المواطنة والكشافة", icon: "⚑", tint: "#F5EDD9", gameId: "scenario", detail: "التطوع، البيئة، خدمة المجتمع، وروح الفريق.", available: true },
  { title: "الثقافة الجزائرية", icon: "✦", tint: "#E8F0E7", gameId: "quiz", detail: "معرفة عامة وجغرافيا وتراث وطننا الجزائر.", available: true },
];

export const getGame = (id: string) => games.find((game) => game.id === id);

export const dailyPractices = [
  { id: "path", title: "أزل أذى عن الطريق أو ساهم في تنظيف مكان عام", category: "الحي والبيئة", points: 30, icon: "❋", reflection: true },
  { id: "family", title: "ساعد أحد الوالدين أو كبار السن في المنزل", category: "الأسرة", points: 25, icon: "♡", reflection: false },
  { id: "knowledge", title: "اقرأ صفحة نافعة واكتب فائدة تعلمتها", category: "المعرفة", points: 20, icon: "▤", reflection: true },
  { id: "kindness", title: "أفشِ السلام وابدأ بابتسامة مع زميل أو جار", category: "الأخلاق", points: 15, icon: "☼", reflection: false },
  { id: "share", title: "شارك صديقاً فكرة مفيدة أو قيمة تربوية", category: "نشر الأثر", points: 20, icon: "↗", reflection: true },
  { id: "resources", title: "رشّد استهلاك الماء أو الكهرباء اليوم", category: "المواطنة", points: 20, icon: "◉", reflection: false },
];

export const missions = [
  { id: "water", title: "رفيق الماء", detail: "أغلق الصنبور أثناء تنظيف أسنانك، وتفقّد تسرباً قريباً إن استطعت.", icon: "❋" },
  { id: "kindness", title: "كلمة طيبة", detail: "شارك اليوم كلمة امتنان صادقة مع شخص تحبه.", icon: "♡" },
  { id: "reading", title: "حكاية من تراثنا", detail: "اسأل أحد أفراد عائلتك عن حكاية أو ذكرى من الجزائر.", icon: "⌂" },
];

export const levels = [
  { name: "كشاف ناشئ", min: 0, max: 200, icon: "✿" },
  { name: "مبادر واعد", min: 200, max: 450, icon: "✦" },
  { name: "حامل المشكاة", min: 450, max: 800, icon: "☼" },
  { name: "صانع الأثر", min: 800, max: 1200, icon: "✧" },
  { name: "قائد ملهم", min: 1200, max: 2000, icon: "♛" },
  { name: "سفير مشكاة", min: 2000, max: 3000, icon: "۞" },
];

export const badges = [
  { id: "first-game", title: "بذرة المعرفة", detail: "أكمل أول لعبة", points: 100, icon: "✿" },
  { id: "three-day-streak", title: "وسام المبادر", detail: "حوّل المعرفة إلى ممارسة", points: 250, icon: "♡" },
  { id: "century", title: "الكشاف القدوة", detail: "تعلّم وشارك بانتظام", points: 450, icon: "⚑" },
  { id: "lantern-light", title: "المشكاة المضيئة", detail: "انشر نور القيم والمعرفة", points: 700, icon: "☼" },
  { id: "impact-maker", title: "صانع الأثر المستدام", detail: "ساهم في ممارسة مجتمعية", points: 1000, icon: "✧" },
  { id: "values-ambassador", title: "سفير القيم الجزائرية", detail: "اجمع العلم والعمل وخدمة المجتمع", points: 1500, icon: "۞" },
];
