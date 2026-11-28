import React, { useCallback, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { ActionButton, Card, Label, Page, ProgressBar, SectionTitle } from "../components/UI";
import { badges, categories, dailyPractices, GameDefinition, getGame, games, levels, missions } from "../data/games";
import { useProgress } from "../context/ProgressContext";
import { colors, spacing } from "../theme";
import { isSupabaseConfigured, ScoreReceipt } from "../services/progress";

export type RootStackParamList = {
  Welcome: undefined;
  Account: undefined;
  Main: undefined;
  Categories: undefined;
  GameLibrary: undefined;
  DailyChallenge: undefined;
  Game: { gameId: string; daily?: boolean };
  GameResult: { receipt: ScoreReceipt; gameTitle: string; gameId: string; daily?: boolean };
  Achievements: undefined;
  Impact: undefined;
  Notifications: undefined;
  Settings: undefined;
  Admin: undefined;
};

type TabsParamList = {
  Home: undefined;
  Explore: undefined;
  Games: undefined;
  Missions: undefined;
  Profile: undefined;
};

const Tabs = createBottomTabNavigator<TabsParamList>();
const dateLabel = new Intl.DateTimeFormat("ar", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
const today = () => new Date().toISOString().slice(0, 10);

function levelProgressFor(xp: number, levelNumber: number) {
  const rank = levels[Math.min(Math.max(0, levelNumber - 1), levels.length - 1)] ?? levels[0];
  const next = levels[Math.min(levelNumber, levels.length - 1)];
  const target = next?.min ?? rank.max;
  return { rank, target, progress: Math.max(0, Math.min(100, ((xp - rank.min) / Math.max(1, target - rank.min)) * 100)) };
}

function useRootNavigation() {
  return useNavigation<NativeStackScreenProps<RootStackParamList>["navigation"]>();
}

export function WelcomeScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Welcome">) {
  const [step, setStep] = useState(0);
  const slides = [
    { icon: "☼", title: "من المعرفة إلى الممارسة", body: "مبادرة تربوية شبابية جزائرية تساعدك على تحويل ما تتعلمه إلى سلوك وأثر." },
    { icon: "⌂", title: "كل فكرة بداية لأثر", body: "اكتشف ألعاباً ومواقف حياتية وممارسات يومية تنمّي قيمك ومهاراتك." },
  ];
  const slide = slides[step];
  return (
    <Page scroll={false}>
      <View style={styles.welcomeWrap}>
        <Label style={styles.brandMark}>بِسْمَة</Label>
        <View style={styles.welcomeArt}><Label style={styles.welcomeIcon}>{slide.icon}</Label></View>
        <Label style={styles.welcomeTitle}>بصمة مشكاة</Label>
        <Label style={styles.welcomeBody}>{slide.title}{"\n"}{slide.body}</Label>
        <View style={styles.dots}><View style={[styles.dot, step === 0 && styles.dotActive]} /><View style={[styles.dot, step === 1 && styles.dotActive]} /></View>
        <ActionButton title={step === 0 ? "التالي" : "لنبدأ رحلتنا"} onPress={() => step === 0 ? setStep(1) : navigation.navigate("Account")} />
        <Label style={styles.welcomeFoot}>تعلّم • اكتشف • اترك أثراً</Label>
      </View>
    </Page>
  );
}

export function AccountScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Account">) {
  const { authenticate } = useProgress();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ageRange, setAgeRange] = useState("13–17");
  const [wilaya, setWilaya] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const enter = async (choice: "guest" | "login" | "register") => {
    setBusy(true);
    setMessage("");
    try {
      await authenticate(choice, email, password, name, choice === "register" ? { ageRange, wilaya: wilaya.trim(), interests } : undefined);
      navigation.replace("Main");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذّر إنشاء الحساب.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Page>
      <Label style={styles.eyebrow}>أهلاً بك في مجتمع مشكاة</Label>
      <Label style={styles.pageTitle}>{mode === "register" ? "أنشئ حسابك" : "مرحباً بعودتك"}</Label>
      <Label style={styles.muted}>رحلتك تبدأ بخطوة صغيرة اليوم.</Label>
      {mode === "register" && <TextInput value={name} onChangeText={setName} placeholder="الاسم الذي تحب أن نناديك به" placeholderTextColor={colors.muted} style={styles.input} textAlign="right" />}
      {mode === "register" && <>
        <Label style={styles.fieldLabel}>الفئة العمرية · دون تاريخ الميلاد</Label>
        <View style={styles.chipRow}>{["13–17", "18–24", "25+"].map((age) => <Pressable key={age} onPress={() => setAgeRange(age)} style={[styles.selectionChip, ageRange === age && styles.selectionChipActive]}><Label style={[styles.selectionChipText, ageRange === age && styles.selectionChipTextActive]}>{age}</Label></Pressable>)}</View>
        <TextInput value={wilaya} onChangeText={setWilaya} placeholder="الولاية (اختياري)" placeholderTextColor={colors.muted} style={styles.input} textAlign="right" />
        <Label style={styles.fieldLabel}>ما المجالات التي تهمك؟ · اختياري</Label>
        <View style={styles.chipRow}>{["القيم", "الكشافة", "القيادة", "البيئة", "ثقافة الجزائر"].map((interest) => {
          const selected = interests.includes(interest);
          return <Pressable key={interest} onPress={() => setInterests(selected ? interests.filter((item) => item !== interest) : [...interests, interest])} style={[styles.selectionChip, selected && styles.selectionChipActive]}><Label style={[styles.selectionChipText, selected && styles.selectionChipTextActive]}>{interest}</Label></Pressable>;
        })}</View>
      </>}
      <TextInput value={email} onChangeText={setEmail} placeholder="البريد الإلكتروني" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" style={styles.input} textAlign="right" />
      <TextInput value={password} onChangeText={setPassword} placeholder="كلمة المرور" placeholderTextColor={colors.muted} secureTextEntry style={styles.input} textAlign="right" />
      {message ? <Label style={styles.error}>{message}</Label> : null}
      <ActionButton title={busy ? "جارٍ المتابعة…" : mode === "register" ? "إنشاء حساب" : "تسجيل الدخول"} onPress={() => enter(mode)} disabled={busy} />
      <ActionButton title="المتابعة كضيف" secondary onPress={() => enter("guest")} disabled={busy} />
      <Pressable onPress={() => setMode(mode === "register" ? "login" : "register")}><Label style={styles.linkText}>{mode === "register" ? "لديك حساب؟ سجّل الدخول" : "مستخدم جديد؟ أنشئ حساباً"}</Label></Pressable>
      <Label style={styles.backendNote}>{isSupabaseConfigured ? "تُدار الجلسة عبر إعدادات Supabase لديك." : "وضع تجريبي محلي: بيانات الحساب محفوظة على هذا الجهاز فقط."}</Label>
    </Page>
  );
}

export function MainTabs() {
  return (
    <View style={styles.appShell}>
      <SafeAreaView edges={["top"]} style={styles.headerSafeArea}>
        <BrandHeader />
      </SafeAreaView>
      <Tabs.Navigator screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.emerald,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: styles.tabLabel,
      }}>
        <Tabs.Screen name="Home" component={HomeScreen} options={{ title: "الرئيسية", tabBarIcon: () => <Label style={styles.tabIcon}>⌂</Label> }} />
        <Tabs.Screen name="Explore" component={ExploreScreen} options={{ title: "تعلّم", tabBarIcon: () => <Label style={styles.tabIcon}>▤</Label> }} />
        <Tabs.Screen name="Games" component={GamesHubScreen} options={{ title: "الألعاب", tabBarIcon: () => <Label style={styles.tabIcon}>✧</Label> }} />
        <Tabs.Screen name="Missions" component={MissionsScreen} options={{ title: "التحديات", tabBarIcon: () => <Label style={styles.tabIcon}>⚑</Label> }} />
        <Tabs.Screen name="Profile" component={ProfileScreen} options={{ title: "حسابي", tabBarIcon: () => <Label style={styles.tabIcon}>◉</Label> }} />
      </Tabs.Navigator>
    </View>
  );
}

function BrandHeader() {
  const navigation = useRootNavigation();
  const { progress } = useProgress();
  return <View style={styles.brandHeader}>
    <View style={styles.brandIdentity}>
      <View style={styles.brandEmblem}><Label style={styles.brandEmblemIcon}>☼</Label><Label style={styles.brandBook}>⌒</Label></View>
      <View style={styles.brandCopy}>
        <View style={styles.brandNameRow}><Label style={styles.brandName}>بصمة مشكاة</Label><Label style={styles.countryPill}>الجزائر 🇩🇿</Label></View>
        <Label style={styles.brandTagline}>من المعرفة إلى الممارسة</Label>
      </View>
    </View>
    <View style={styles.brandActions}>
      <Pressable onPress={() => navigation.navigate("Notifications")} style={styles.headerButton}><Label style={styles.headerBell}>♧</Label></Pressable>
      <View style={styles.pointsPill}><Label style={styles.pointsIcon}>✦</Label><Label style={styles.pointsValue}>{progress.xp}</Label><Label style={styles.pointsLabel}>أثر</Label></View>
    </View>
  </View>;
}

function HomeScreen() {
  const navigation = useRootNavigation();
  const { progress } = useProgress();
  const [announcement, setAnnouncement] = useState("رحلة تربوية شبابية تجمع التعلم والمتعة، وتحول القيم إلى مواقف عملية تصنع الفرق.");
  const [announcementError, setAnnouncementError] = useState("");
  useFocusEffect(useCallback(() => {
    let active = true;
    AsyncStorage.getItem("basmat-mishkat.admin-preview.v1")
      .then((value) => { if (active && value) setAnnouncement(value); })
      .catch(() => { if (active) setAnnouncementError("تعذّر تحميل رسالة المعاينة."); });
    return () => { active = false; };
  }, []));
  const { rank: currentLevel, target: nextTarget, progress: levelProgress } = levelProgressFor(progress.xp, progress.level);
  return (
    <Page safeTop={false}>
      <View style={styles.homeTop}><Label style={styles.eyebrow}>{dateLabel}</Label><Label style={styles.projectLabel}>مشروع تربوي شبابي</Label></View>
      <Card style={styles.hero}>
        <View style={styles.heroLantern}><Label style={styles.heroLanternText}>☼</Label></View>
        <Label style={styles.heroGreeting}>مرحباً يا {progress.displayName || "صديقنا"} ✨</Label>
        <Label style={styles.heroTagline}>من المعرفة إلى الممارسة</Label>
        <Label style={styles.heroTitle}>ليست المعرفة مجرد معلومات نتعلمها، بل أثر نتركه في حياتنا وسلوكنا.</Label>
        <Label style={styles.heroCaption}>{announcement}</Label>
        {announcementError ? <Label style={styles.headerError}>{announcementError}</Label> : null}
        <ActionButton title="ابدأ رحلة الأثر  ←" onPress={() => navigation.navigate("Games" as never)} />
      </Card>
      <Card style={styles.levelCard}>
        <View style={styles.levelTop}>
          <View style={styles.levelIcon}><Label style={styles.levelIconText}>{currentLevel.icon}</Label></View>
          <View style={styles.flex}><Label style={styles.muted}>المستوى الحالي · الرتبة {progress.level}</Label><Label style={styles.levelName}>{currentLevel.name}</Label></View>
          <View><Label style={styles.xpScore}>{progress.xp} أثر</Label><Label style={styles.muted}>من {nextTarget}</Label></View>
        </View>
        <ProgressBar value={levelProgress} />
        <View style={styles.statsRow}>
          <Stat value={`${progress.xp}`} label="نقاط الأثر" />
          <Stat value={`${progress.badges.length}/${badges.length}`} label="الأوسمة" />
          <Stat value={`${Object.values(progress.dailyPractices).filter((task) => task.date === today()).length}/${dailyPractices.length}`} label="ممارسات اليوم" />
        </View>
      </Card>
      <View style={styles.featuredHeader}><Label style={styles.sectionText}>الألعاب التربوية التفاعلية</Label><Pressable onPress={() => navigation.navigate("Games" as never)}><Label style={styles.actionText}>عرض الكل</Label></Pressable></View>
      {games.filter((game) => game.featured).map((game) => <GameCard key={game.id} game={game} onPress={() => navigation.navigate("Game", { gameId: game.id })} />)}
      <Card style={styles.dailyShortcut}>
        <View style={styles.dailyShortcutIcon}><Label style={styles.missionIcon}>⚑</Label></View>
        <View style={styles.flex}><Label style={styles.dailyShortcutEyebrow}>بصمتك في الواقع</Label><Label style={styles.cardHeading}>ماذا طبّقت اليوم؟</Label><Label style={styles.muted}>سجّل ممارستك وحوّل الفكرة إلى أثر.</Label></View>
        <Pressable onPress={() => navigation.navigate("Missions" as never)} style={styles.shortcutButton}><Label style={styles.shortcutButtonText}>سجّل</Label></Pressable>
      </Card>
      <SectionTitle title="مسارات التعلّم" action="كل المسارات" onAction={() => navigation.navigate("Explore" as never)} />
      {categories.filter((item) => item.available).slice(0, 3).map((item) => <CategoryRow key={item.title} item={item} onPress={() => navigation.navigate("Game", { gameId: item.gameId })} />)}
      <Card style={styles.quoteCard}><Label style={styles.quoteMark}>“</Label><Label style={styles.quoteText}>الأثر الحقيقي لا يقاس بما نعرفه، بل بما نطبقه.</Label><Label style={styles.quoteAttribution}>بصمة مشكاة · الجزائر</Label></Card>
      <Card style={styles.streakCard}>
        <View style={styles.row}><Label style={styles.streakCount}>🔥 {progress.streak} أيام</Label><Label style={styles.cardHeading}>كل يوم فرصة لبصمة جديدة</Label></View>
        <Label style={styles.muted}>لا بأس إن فاتك يوم؛ ابدأ من جديد متى استطعت.</Label>
      </Card>
    </Page>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return <Card style={styles.stat}><Label style={styles.statValue}>{value}</Label><Label style={styles.statLabel}>{label}</Label></Card>;
}

function CategoryTile({ item, onPress }: { item: (typeof categories)[number]; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.categoryTile, { backgroundColor: item.tint }]}><Label style={styles.categoryIcon}>{item.icon}</Label><Label style={styles.categoryName}>{item.title}</Label></Pressable>;
}

function ExploreScreen() {
  const navigation = useRootNavigation();
  return (
    <Page safeTop={false}>
      <Label style={styles.eyebrow}>تعلّم واكتشف</Label><Label style={styles.pageTitle}>مسارات بصمة مشكاة</Label>
      <Label style={styles.muted}>معرفة وقيم ومهارات تنمو معك، من الفهم إلى الممارسة.</Label>
      <Card style={styles.pathBanner}><Label style={styles.pathBannerIcon}>☼</Label><Label style={styles.cardHeading}>رحلة الصدق · بداية تفاعلية</Label><Label style={styles.muted}>تأمل مواقف واقعية، واختر كيف تحوّل قيمة الصدق إلى ممارسة.</Label><ActionButton title="ابدأ الرحلة" secondary onPress={() => navigation.navigate("Game", { gameId: "scenario" })} /></Card>
      <SectionTitle title="اختر مجالاً يهمك" />
      {categories.map((item) => <CategoryRow key={item.title} item={item} onPress={() => navigation.navigate("Game", { gameId: item.gameId })} />)}
      <Card style={styles.editorialNote}><Label style={styles.cardHeading}>المعرفة بأمانة</Label><Label style={styles.muted}>المحتوى الديني يحتاج إلى مراجعة موثوقة قبل نشره. هذه النسخة تعرض أنشطة قيمية ومعارف عامة فقط.</Label></Card>
    </Page>
  );
}

function GamesHubScreen() {
  const navigation = useRootNavigation();
  return <Page safeTop={false}>
    <Label style={styles.eyebrow}>تعلّم بالتجربة</Label><Label style={styles.pageTitle}>عالم الألعاب</Label>
    <Card style={styles.gamesIntro}><Label style={styles.cardHeading}>مختبر الألعاب التربوية</Label><Label style={styles.muted}>اختر لعبة لتحوّل الفهم إلى ممارسة، واكتشف أفكاراً جديدة لخدمة مجتمعك.</Label></Card>
    {games.map((game, index) => <Card key={game.id} style={styles.gameFeatureCard}>
      <View style={[styles.gameFeatureHead, index % 2 === 0 ? styles.gameFeatureGreen : styles.gameFeatureGold]}>
        <View style={styles.gameFeatureIcon}><Label style={styles.gameIcon}>{game.icon}</Label></View>
        <View style={styles.flex}><Label style={[styles.gameFeatureTitle, index % 2 !== 0 && styles.gameFeatureTitleDark]}>{game.title}</Label><Label style={[styles.gameFeatureSub, index % 2 !== 0 && styles.gameFeatureSubDark]}>{game.subtitle}</Label></View>
      </View>
      <Label style={styles.muted}>{game.kind === "scenario" ? "واجه مواقف من المدرسة والحي والأسرة، واختر السلوك الذي يصنع أثراً إيجابياً." : game.kind === "quiz" ? "اختبر معلوماتك في القيم والثقافة الجزائرية بأسئلة قصيرة ومؤقّت لكل سؤال." : game.kind === "ordering" ? "رتّب خطوات المبادرات المجتمعية، من ملاحظة الحاجة إلى استدامة الأثر." : game.subtitle}</Label>
      <View style={styles.gameFeatureFooter}><Label style={styles.gameDuration}>{game.duration} · نقاط أثر عند الإكمال</Label><ActionButton title="العب الآن ←" onPress={() => navigation.navigate("Game", { gameId: game.id })} /></View>
    </Card>)}
  </Page>;
}

function GameCard({ game, onPress }: { game: GameDefinition; onPress: () => void }) {
  return <Pressable onPress={onPress}><Card style={styles.rowCard}>
    <View style={styles.gameBadge}><Label style={styles.gameIcon}>{game.icon}</Label></View>
    <View style={styles.flex}><Label style={styles.cardHeading}>{game.title}</Label><Label style={styles.muted}>{game.subtitle} • {game.duration}</Label></View>
    <Label style={styles.arrow}>‹</Label>
  </Card></Pressable>;
}

export function GameLibraryScreen() {
  const navigation = useRootNavigation();
  return <Page><Label style={styles.eyebrow}>مكتبة مشكاة</Label><Label style={styles.pageTitle}>اختر لعبة</Label><Label style={styles.muted}>ألعاب تربوية تفاعلية، تركّز على الفهم والتطبيق.</Label>{games.map((game) => <GameCard key={game.id} game={game} onPress={() => navigation.navigate("Game", { gameId: game.id })} />)}</Page>;
}

export function CategoriesScreen() {
  const navigation = useRootNavigation();
  return <Page><Label style={styles.eyebrow}>مساراتنا</Label><Label style={styles.pageTitle}>تعلّم ما تحب</Label>{categories.map((item) => <CategoryRow key={item.title} item={item} onPress={() => navigation.navigate("Game", { gameId: item.gameId })} />)}</Page>;
}

function CategoryRow({ item, onPress }: { item: (typeof categories)[number]; onPress: () => void }) {
  return <Pressable disabled={!item.available} onPress={onPress}><Card style={[styles.rowCard, !item.available && styles.lockedCard]}><View style={[styles.categoryIconBox, { backgroundColor: item.tint }]}><Label style={styles.categoryIcon}>{item.icon}</Label></View><View style={styles.flex}><Label style={styles.cardHeading}>{item.title}</Label><Label style={styles.muted}>{item.detail}</Label></View><Label style={item.available ? styles.arrow : styles.comingSoon}>قريباً</Label></Card></Pressable>;
}

export function DailyChallengeScreen() {
  const navigation = useRootNavigation();
  const { progress } = useProgress();
  return <Page><Label style={styles.eyebrow}>تحدّي اليوم</Label><Label style={styles.pageTitle}>بصمة صغيرة، أثر كبير</Label><Card style={styles.dailyCard}><Label style={styles.dailyIcon}>✦</Label><Label style={styles.cardHeading}>مشكاة القيم</Label><Label style={styles.muted}>خمس أسئلة قصيرة عن المبادرة والقيم والثقافة الجزائرية.</Label><Label style={styles.pill}>{progress.dailyCompletedOn === today() ? "أنجزت تحدّي اليوم ✓" : "مكافأة الإنجاز: حتى ٣٥ نقطة أثر"}</Label></Card>{progress.dailyCompletedOn !== today() && <ActionButton title="ابدأ التحدّي" onPress={() => navigation.navigate("Game", { gameId: "quiz", daily: true })} />}<Label style={styles.muted}>يتجدد التحدّي مع بداية كل يوم.</Label></Page>;
}

type GameProps = NativeStackScreenProps<RootStackParamList, "Game">;
export function GameScreen({ route, navigation }: GameProps) {
  const { gameId, daily } = route.params;
  const game = getGame(gameId);
  const { submitScore } = useProgress();
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [memoryCards, setMemoryCards] = useState<string[]>([]);
  const [memoryOpen, setMemoryOpen] = useState<number[]>([]);
  const [memoryMatched, setMemoryMatched] = useState<number[]>([]);
  const [orderItems, setOrderItems] = useState<string[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(15);
  const [orderChecked, setOrderChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const startedAt = useMemo(() => Date.now(), []);
  const question = game?.questions[questionIndex];

  useEffect(() => {
    if (game?.kind === "memory" && question?.pairs) {
      setMemoryCards(question.pairs.flatMap((pair) => [pair.left, pair.right]).sort(() => 0.5 - Math.random()));
    }
    if (game?.kind === "ordering" && question?.items) {
      setOrderItems([...question.items].reverse());
    }
  }, [game, question]);

  useEffect(() => {
    if (game?.kind !== "quiz" || !question || selectedAnswer !== null || busy) return;
    const timer = setInterval(() => {
      setTimeLeft((remaining) => {
        if (remaining <= 1) {
          setAnswers((previous) => ({ ...previous, [question.id]: "" }));
          setSelectedAnswer("__timeout__");
          return 0;
        }
        return remaining - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [game?.kind, question?.id, selectedAnswer, busy]);

  useEffect(() => {
    setSelectedAnswer(null);
    setTimeLeft(15);
    setOrderChecked(false);
  }, [questionIndex]);

  if (!game || !question) return <Page><Label>اللعبة غير متاحة حالياً.</Label></Page>;

  const finish = async (allAnswers: Record<string, string>) => {
    setBusy(true);
    setError("");
    try {
      const receipt = await submitScore({ gameId: game.id, answers: allAnswers, durationSeconds: Math.max(1, Math.floor((Date.now() - startedAt) / 1000)), daily });
      navigation.replace("GameResult", { receipt, gameTitle: game.title, gameId: game.id, daily });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذّر حفظ النتيجة. حاول مرة أخرى.");
      setBusy(false);
    }
  };

  const next = (key: string, value: string) => {
    const updated = { ...answers, [key]: value };
    setAnswers(updated);
    if (questionIndex + 1 >= game.questions.length) void finish(updated);
    else setQuestionIndex(questionIndex + 1);
  };
  const chooseOption = (option: string) => {
    if (selectedAnswer !== null || busy) return;
    setAnswers((previous) => ({ ...previous, [question.id]: option }));
    setSelectedAnswer(option);
  };
  const continueGame = () => {
    if (questionIndex + 1 >= game.questions.length) void finish(answers);
    else setQuestionIndex(questionIndex + 1);
  };
  const pairs = question.pairs ?? [];
  const chooseMemory = (index: number) => {
    if (memoryOpen.includes(index) || memoryMatched.includes(index) || memoryOpen.length === 2) return;
    const open = [...memoryOpen, index];
    setMemoryOpen(open);
    if (open.length === 2) {
      const [first, second] = open;
      if (memoryCards[first] === memoryCards[second]) {
        const found = [...memoryMatched, first, second];
        setMemoryMatched(found);
        const pairValue = memoryCards[first];
        const pairIndex = pairs.findIndex((pair) => pair.left === pairValue);
        const updated = { ...answers, [`${question.id}:${pairIndex}`]: pairValue };
        setAnswers(updated);
        setMemoryOpen([]);
        if (found.length === memoryCards.length) setTimeout(() => {
          if (questionIndex + 1 >= game.questions.length) void finish(updated);
          else setQuestionIndex(questionIndex + 1);
        }, 250);
      } else {
        setTimeout(() => setMemoryOpen([]), 700);
      }
    }
  };

  return <Page>
    <View style={styles.gameHeader}><Pressable onPress={() => navigation.goBack()}><Label style={styles.back}>رجوع ‹</Label></Pressable><Label style={styles.muted}>{questionIndex + 1} / {game.questions.length}</Label></View>
    <ProgressBar value={questionIndex + 1} max={game.questions.length} />
    <Label style={styles.pageTitle}>{game.title}</Label>
    {game.kind === "quiz" && <View style={styles.timerCard}><Label style={styles.timerText}>⏱ {timeLeft} ثانية</Label><ProgressBar value={timeLeft} max={15} /></View>}
    {question.context ? <Label style={styles.contextPill}>{question.context}</Label> : null}
    <Card style={styles.questionCard}><Label style={styles.prompt}>{question.prompt}</Label></Card>
    {game.kind === "quiz" || game.kind === "trueFalse" || game.kind === "scenario" ? (question.options ?? []).map((option) => (
      <Pressable key={option} disabled={selectedAnswer !== null || busy} onPress={() => chooseOption(option)}><Card style={[styles.option, selectedAnswer === option && (option === question.answer ? styles.answerCorrect : styles.answerWrong), selectedAnswer !== null && option === question.answer && styles.answerCorrect]}><Label style={styles.optionText}>{option}</Label><Label style={styles.optionArrow}>{selectedAnswer !== null && option === question.answer ? "✓" : "‹"}</Label></Card></Pressable>
    )) : null}
    {(game.kind === "quiz" || game.kind === "trueFalse" || game.kind === "scenario") && selectedAnswer !== null && <Card style={selectedAnswer === question.answer ? styles.feedbackCorrect : styles.feedbackHint}>
      <Label style={styles.feedbackTitle}>{selectedAnswer === "__timeout__" ? "انتهى الوقت" : selectedAnswer === question.answer ? "أحسنت! اختيار موفق" : "تأمل في الموقف"}</Label>
      <Label style={styles.muted}>{question.explanation ?? `الإجابة المناسبة: ${question.answer}`}</Label>
      <ActionButton title={questionIndex + 1 === game.questions.length ? "إنهاء الجولة" : "السؤال التالي ←"} onPress={continueGame} />
    </Card>}
    {game.kind === "matching" && pairs.map((pair, index) => <View key={pair.left} style={styles.matchRow}>
      <Pressable onPress={() => setSelectedLeft(index)} disabled={matched.includes(index)} style={[styles.matchOption, selectedLeft === index && styles.matchSelected, matched.includes(index) && styles.matchCorrect]}><Label style={styles.optionText}>{pair.left}</Label></Pressable>
      <Pressable onPress={() => {
        if (selectedLeft === null) return;
        const selectedPair = pairs[selectedLeft];
        if (selectedPair.right === pair.right) {
          const nextMatched = [...matched, selectedLeft];
          setMatched(nextMatched);
          const updated = { ...answers, [`${question.id}:${selectedLeft}`]: pair.right };
          setAnswers(updated);
          if (nextMatched.length === pairs.length) {
            if (questionIndex + 1 >= game.questions.length) void finish(updated);
            else setQuestionIndex(questionIndex + 1);
          }
        }
        setSelectedLeft(null);
      }} disabled={matched.includes(index)} style={[styles.matchOption, matched.includes(index) && styles.matchCorrect]}><Label style={styles.optionText}>{pair.right}</Label></Pressable>
    </View>)}
    {game.kind === "ordering" && <View style={styles.orderList}>{orderItems.map((item, index) => <Card key={`${item}-${index}`} style={styles.orderRow}><View style={styles.orderControls}><Pressable onPress={() => { const moved = [...orderItems]; if (index < moved.length - 1) [moved[index], moved[index + 1]] = [moved[index + 1], moved[index]]; setOrder(moved); }}><Label style={styles.orderControl}>↓</Label></Pressable><Pressable onPress={() => { const moved = [...orderItems]; if (index > 0) [moved[index], moved[index - 1]] = [moved[index - 1], moved[index]]; setOrder(moved); }}><Label style={styles.orderControl}>↑</Label></Pressable></View><Label style={styles.flex}>{item}</Label><Label style={styles.orderIndex}>{index + 1}</Label></Card>)}{orderChecked ? <Card style={orderItems.join("|") === question.answer ? styles.feedbackCorrect : styles.feedbackHint}><Label style={styles.feedbackTitle}>{orderItems.join("|") === question.answer ? "ترتيب موفق!" : "راجع خطوات المبادرة"}</Label><Label style={styles.muted}>{question.explanation}</Label><ActionButton title={questionIndex + 1 === game.questions.length ? "إنهاء الجولة" : "المتابعة ←"} onPress={() => next(question.id, orderItems.join("|"))} /></Card> : <ActionButton title="تحقق من الترتيب ✓" onPress={() => { setAnswers((previous) => ({ ...previous, [question.id]: orderItems.join("|") })); setOrderChecked(true); }} />}</View>}
    {game.kind === "memory" && <View style={styles.memoryGrid}>{memoryCards.map((card, index) => {
      const open = memoryOpen.includes(index) || memoryMatched.includes(index);
      return <Pressable key={index} onPress={() => chooseMemory(index)} style={[styles.memoryCard, open && styles.memoryCardOpen]}><Label style={styles.memoryText}>{open ? card : "✦"}</Label></Pressable>;
    })}</View>}
    {error ? <Label style={styles.error}>{error}</Label> : null}
    {busy ? <ActivityIndicator color={colors.emerald} /> : null}
    {game.kind === "matching" && matched.length === pairs.length && game.questions.length > 1 ? <ActionButton title="التالي" onPress={() => setQuestionIndex(questionIndex + 1)} /> : null}
  </Page>;

  function setOrder(items: string[]) { setOrderItems(items); }
}

function GameResultScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "GameResult">) {
  const { receipt, gameTitle, gameId, daily } = route.params;
  const { progress } = useProgress();
  const { rank, progress: rankProgress } = levelProgressFor(progress.xp, progress.level);
  return <Page scroll={false}><View style={styles.resultWrap}><View style={styles.resultSeal}><Label style={styles.resultSealText}>{receipt.correctCount === receipt.totalCount ? "✦" : "✓"}</Label></View><Label style={styles.eyebrow}>أحسنت صنعاً!</Label><Label style={styles.pageTitle}>{receipt.correctCount === receipt.totalCount ? "إنجاز رائع" : "كل خطوة تعلّم"}</Label><Label style={styles.muted}>{gameTitle} • {receipt.correctCount} من {receipt.totalCount} إجابات مناسبة</Label><Card style={styles.resultCard}><Label style={styles.resultXp}>+{receipt.xpEarned} أثر</Label><Label style={styles.cardHeading}>نقاط أثر جديدة</Label><ProgressBar value={rankProgress} /><Label style={styles.muted}>{rank.name} · {progress.xp} نقطة أثر</Label></Card>{daily && <Label style={styles.successText}>أنجزت تحدّي اليوم بنجاح ✓</Label>}<ActionButton title="العودة للرئيسية" onPress={() => navigation.popToTop()} /><ActionButton title="العب مرة أخرى" secondary onPress={() => navigation.replace("Game", { gameId, daily: false })} /></View></Page>;
}

export function ProfileScreen() {
  const navigation = useRootNavigation();
  const { progress } = useProgress();
  const { rank: currentLevel, progress: rankProgress } = levelProgressFor(progress.xp, progress.level);
  return <Page safeTop={false}><Label style={styles.eyebrow}>مساحتك</Label><Label style={styles.pageTitle}>ملفي الشخصي</Label><Card style={styles.profileHero}><View style={styles.avatar}><Label style={styles.avatarText}>م</Label></View><Label style={styles.profileName}>{progress.displayName}</Label><Label style={styles.muted}>{progress.email || "عضو في رحلة مشكاة · الجزائر"}</Label><Label style={styles.pill}>{currentLevel.name} • {progress.xp} نقطة أثر</Label>{progress.ageRange || progress.wilaya ? <Label style={styles.muted}>{[progress.ageRange, progress.wilaya].filter(Boolean).join(" · ")}</Label> : null}{progress.interests?.length ? <Label style={styles.muted}>اهتماماتك: {progress.interests.join(" · ")}</Label> : null}</Card><Card><View style={styles.row}><Label style={styles.statValue}>🔥 {progress.streak}</Label><Label style={styles.cardHeading}>أيام شاركت فيها بالتعلّم</Label></View><ProgressBar value={rankProgress} /><Label style={styles.muted}>كل تقدّم يستحق التقدير؛ عُد إلى رحلتك متى استطعت.</Label></Card><View style={styles.statsRow}><Stat value={`${progress.completedGames}`} label="جولة لعب" /><Stat value={`${progress.badges.length}`} label="وسام أثر" /></View><MenuRow label="إنجازاتي وأوسمة الأثر" icon="✧" onPress={() => navigation.navigate("Achievements")} /><MenuRow label="بصمتي في الواقع" icon="♡" onPress={() => navigation.navigate("Impact")} /><MenuRow label="رسائل وإشعارات" icon="♧" onPress={() => navigation.navigate("Notifications")} /><MenuRow label="الإعدادات" icon="⚙" onPress={() => navigation.navigate("Settings")} /><MenuRow label="إدارة المحتوى · معاينة محلية" icon="▤" onPress={() => navigation.navigate("Admin")} /></Page>;
}

function MenuRow({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  return <Pressable onPress={onPress}><Card style={styles.rowCard}><Label style={styles.menuIcon}>{icon}</Label><Label style={styles.flex}>{label}</Label><Label style={styles.arrow}>‹</Label></Card></Pressable>;
}

export function AchievementsScreen() {
  const { progress } = useProgress();
  return <Page><Label style={styles.eyebrow}>إنجازاتك</Label><Label style={styles.pageTitle}>أوسمة صنّاع الأثر</Label><Label style={styles.muted}>أوسمتك تحتفي بخطواتك في التعلّم والممارسة.</Label><Card style={styles.badgeIntro}><Label style={styles.cardHeading}>{levels[Math.min(progress.level - 1, levels.length - 1)]?.name ?? levels[0].name}</Label><Label style={styles.muted}>{progress.xp} نقطة أثر · {progress.badges.length} من {badges.length} أوسمة</Label></Card>{badges.map((badge) => {
    const earned = progress.badges.includes(badge.id);
    return <Card key={badge.id} style={[styles.rowCard, !earned && styles.lockedCard]}><Label style={styles.badgeIcon}>{earned ? badge.icon : "◇"}</Label><View style={styles.flex}><Label style={styles.cardHeading}>{badge.title}</Label><Label style={styles.muted}>{badge.detail}</Label><Label style={styles.muted}>تُكتسب عند بلوغ {badge.points} نقطة أثر</Label></View><Label style={earned ? styles.successText : styles.muted}>{earned ? "مُكتسب ✓" : "مستمر"}</Label></Card>;
  })}<Card style={styles.quoteCard}><Label style={styles.quoteText}>بصمة مشكاة... لأن المعرفة الحقيقية تترك بصمة.</Label><Label style={styles.quoteAttribution}>كل معرفة خطوة نحو سلوك أفضل</Label></Card></Page>;
}

export function MissionsScreen() {
  const { progress } = useProgress();
  const completed = dailyPractices.filter((task) => progress.dailyPractices[task.id]?.date === today()).length;
  return <Page safeTop={false}>
    <Label style={styles.eyebrow}>من المعرفة إلى الممارسة</Label>
    <Label style={styles.pageTitle}>بصمتي اليومية</Label>
    <Label style={styles.muted}>اختر ممارسة تناسب يومك. الخطوات الصغيرة تصنع فرقاً، ولا بأس إن فاتك يوم.</Label>
    <Card style={styles.dailyProgressCard}>
      <View style={styles.row}><Label style={styles.dailyProgressValue}>{completed}/{dailyPractices.length} مُنجز</Label><Label style={styles.cardHeading}>أثر اليوم</Label></View>
      <ProgressBar value={completed} max={dailyPractices.length} />
      <Label style={styles.dailyProgressNote}>الممارسة لك ولمجتمعك؛ النقاط تذكير بالتقدّم وليست منافسة.</Label>
    </Card>
    {dailyPractices.map((task) => <DailyPracticeCard key={task.id} task={task} completed={progress.dailyPractices[task.id]?.date === today()} />)}
    <Card style={styles.reflectionBanner}><Label style={styles.cardHeading}>تأمل صغير</Label><Label style={styles.muted}>ما الفكرة التي فهمتها؟ وكيف ستطبّقها في حياتك؟</Label></Card>
  </Page>;
}

function DailyPracticeCard({ task, completed }: { task: (typeof dailyPractices)[number]; completed: boolean }) {
  const { completeDailyPractice } = useProgress();
  const [expanded, setExpanded] = useState(false);
  const [reflection, setReflection] = useState("");
  const [message, setMessage] = useState("");
  const complete = async () => {
      try {
        await completeDailyPractice(task.id, reflection);
        setExpanded(false);
        setMessage(`تم تسجيل بصمتك اليومية · +${task.points} أثر`);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "تعذّر تسجيل الممارسة.");
      }
  };
  return <Card style={[styles.practiceCard, completed && styles.practiceDone]}>
    <View style={styles.practiceRow}>
      <View style={[styles.practiceIcon, completed && styles.practiceIconDone]}><Label style={styles.missionIcon}>{completed ? "✓" : task.icon}</Label></View>
      <View style={styles.flex}><Label style={styles.practiceCategory}>{task.category}</Label><Label style={styles.cardHeading}>{task.title}</Label></View>
      <Label style={styles.practicePoints}>{completed ? "تم ✓" : `+${task.points}`}</Label>
    </View>
    {!completed && !expanded && <ActionButton title="سجّل هذه الممارسة" secondary onPress={() => { setExpanded(true); setMessage(""); }} />}
    {!completed && expanded && <View style={styles.practiceForm}>
      <Label style={styles.muted}>{task.reflection ? "اكتب فائدة صغيرة تعلمتها (مطلوب لهذا التحدي)." : "هل تود تدوين أثر هذه الخطوة؟ (اختياري)"}</Label>
      <TextInput value={reflection} onChangeText={setReflection} style={styles.reflectionInput} multiline maxLength={280} placeholder="ماذا تعلّمت أو لاحظت؟" placeholderTextColor={colors.muted} textAlign="right" />
      <View style={styles.practiceActions}><Pressable onPress={() => setExpanded(false)}><Label style={styles.cancelText}>إلغاء</Label></Pressable><View style={styles.flex}><ActionButton title="تأكيد الإنجاز" onPress={() => void complete()} /></View></View>
    </View>}
    {message ? <Label style={completed ? styles.successText : styles.error}>{message}</Label> : null}
  </Card>;
}

export function ImpactScreen() {
  const navigation = useRootNavigation();
  return <Page><Label style={styles.eyebrow}>أثرنا في الحياة</Label><Label style={styles.pageTitle}>العلم يثمر عملاً</Label><Label style={styles.muted}>خطوات صغيرة بقلب كبير تصنع مجتمعاً أجمل.</Label><Card style={styles.missionBanner}><Label style={styles.missionIcon}>♡</Label><Label style={styles.cardHeading}>الأثر يبدأ بخطوة</Label><Label style={styles.muted}>اختر مهمة بسيطة، وشارك أثرك في حياتك اليومية.</Label></Card>{missions.map((mission) => <ImpactMission key={mission.id} mission={mission} />)}<ActionButton title="العودة للرئيسية" onPress={() => navigation.navigate("Main")} /></Page>;
}

function ImpactMission({ mission }: { mission: (typeof missions)[number] }) {
  const { progress, completeMission } = useProgress();
  const completed = progress.completedMissions.includes(mission.id);
  const [message, setMessage] = useState("");
  return <Card style={styles.missionCard}><Label style={styles.missionIcon}>{mission.icon}</Label><Label style={styles.cardHeading}>{mission.title}</Label><Label style={styles.muted}>{mission.detail}</Label><ActionButton title={completed ? "تم الإنجاز ✓" : "أنجزت هذه المهمة"} secondary disabled={completed} onPress={async () => {
    try {
      await completeMission(mission.id);
      setMessage("تم حفظ المهمة وإضافة نقاط الخبرة.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذّر حفظ الإنجاز.");
    }
  }} />{message ? <Label style={styles.successText}>{message}</Label> : null}</Card>;
}

export function NotificationsScreen() {
  const { progress } = useProgress();
  const notifications = [
    { icon: "✦", title: "تحدّي اليوم جاهز", detail: "لديك تجربة جديدة تنتظرك في مكتبة مشكاة.", time: "اليوم" },
    { icon: "🔥", title: "حافظ على مواظبتك", detail: "دقائق قليلة اليوم تحافظ على سلسلة تعلّمك.", time: "تذكير" },
    { icon: "♡", title: "بصمة صغيرة تصنع فرقاً", detail: "اكتشف مهمات جديدة وشارك الأثر الجميل.", time: "رسالة" },
  ];
  return <Page><Label style={styles.eyebrow}>صندوق الوارد</Label><Label style={styles.pageTitle}>رسائل مشكاة</Label><Card style={styles.editorialNote}><Label style={styles.muted}>هذه رسائل معاينة داخل التطبيق؛ لا تُرسل إشعارات فعلية في هذه النسخة.</Label></Card>{notifications.map((item) => <Card key={item.title} style={styles.rowCard}><Label style={styles.menuIcon}>{item.icon}</Label><View style={styles.flex}><Label style={styles.cardHeading}>{item.title}</Label><Label style={styles.muted}>{item.detail}</Label><Label style={styles.notificationTime}>{item.time}</Label></View></Card>)}<Label style={styles.muted}>تفضيل الإشعارات: {progress.notificationsEnabled ? "مفعّلة" : "متوقفة"}</Label></Page>;
}

export function SettingsScreen() {
  const { progress, update } = useProgress();
  const navigation = useRootNavigation();
  return <Page><Label style={styles.eyebrow}>تخصيص التجربة</Label><Label style={styles.pageTitle}>الإعدادات</Label><Card style={styles.rowCard}><View style={styles.flex}><Label style={styles.cardHeading}>تذكيرات مشكاة</Label><Label style={styles.muted}>إشعارات التحدّي والمواظبة</Label></View><Pressable onPress={() => void update({ notificationsEnabled: !progress.notificationsEnabled })}><Label style={styles.toggle}>{progress.notificationsEnabled ? "مفعّلة ✓" : "متوقفة"}</Label></Pressable></Card><Card><Label style={styles.cardHeading}>اللغة والاتجاه</Label><Label style={styles.muted}>العربية • من اليمين إلى اليسار</Label></Card><Card><Label style={styles.cardHeading}>الخصوصية</Label><Label style={styles.muted}>{isSupabaseConfigured ? "تقدّمك محفوظ في مشروع Supabase الذي أعددته." : "تقدّمك المحلي محفوظ على هذا الجهاز. المزامنة تتطلب إعداد حساب Supabase."}</Label></Card><ActionButton title="العودة إلى ملفي" onPress={() => navigation.navigate("Main")} /></Page>;
}

export function AdminScreen() {
  const [announcement, setAnnouncement] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    AsyncStorage.getItem("basmat-mishkat.admin-preview.v1")
      .then((value) => setAnnouncement(value ?? "تحدّي جديد كل يوم في مشكاة!"))
      .catch(() => setError("تعذّر تحميل نص المعاينة."));
  }, []);
  const save = async () => {
    try {
      await AsyncStorage.setItem("basmat-mishkat.admin-preview.v1", announcement);
      setSaved(true);
      setError("");
    } catch {
      setError("تعذّر حفظ نص المعاينة على هذا الجهاز.");
    }
  };
  return <Page><Label style={styles.eyebrow}>مساحة تجريبية</Label><Label style={styles.pageTitle}>إدارة المحتوى</Label><Card style={styles.adminNotice}><Label style={styles.cardHeading}>لوحة أولية للمعاينة</Label><Label style={styles.muted}>هذه الشاشة محلية للمراجعة فقط. لا توجد صلاحيات إدارية أو نشر إلى خادم.</Label></Card><Label style={styles.fieldLabel}>رسالة الصفحة الرئيسية</Label><TextInput value={announcement} onChangeText={(text) => { setAnnouncement(text); setSaved(false); }} style={[styles.input, styles.announcementInput]} multiline textAlign="right" /><ActionButton title={saved ? "تم الحفظ محلياً ✓" : "حفظ المعاينة"} onPress={() => void save()} /><Label style={error ? styles.error : styles.muted}>{error || "محتوى تجريبي · التغيير لا يُنشر للمستخدمين الآخرين."}</Label></Page>;
}

export function LoadingScreen() {
  return <Page scroll={false}><View style={styles.loading}><ActivityIndicator color={colors.emerald} size="large" /><Label style={styles.muted}>نهيّئ مساحتك الجميلة…</Label></View></Page>;
}

const styles = StyleSheet.create({
  appShell: { flex: 1, backgroundColor: colors.cream },
  headerSafeArea: { backgroundColor: colors.emerald },
  brandHeader: { minHeight: 70, backgroundColor: colors.emerald, paddingHorizontal: spacing.md, paddingVertical: 9, flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
  brandIdentity: { flexDirection: "row-reverse", alignItems: "center", gap: 9, flex: 1 },
  brandEmblem: { width: 43, height: 43, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderColor: "rgba(234,179,8,0.5)", alignItems: "center", justifyContent: "center" },
  brandEmblemIcon: { color: colors.gold, fontSize: 25, lineHeight: 28 },
  brandBook: { color: colors.paper, position: "absolute", bottom: -3, fontSize: 19, fontWeight: "900" },
  brandCopy: { gap: 1, flex: 1 },
  brandNameRow: { flexDirection: "row-reverse", alignItems: "center", gap: 5 },
  brandName: { color: colors.paper, fontSize: 15, fontWeight: "900" },
  countryPill: { color: colors.deepEmerald, backgroundColor: colors.gold, fontSize: 8, fontWeight: "800", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 8 },
  brandTagline: { color: colors.paleGold, fontSize: 10, fontWeight: "600", textAlign: "right" },
  brandActions: { flexDirection: "row-reverse", alignItems: "center", gap: 7 },
  headerButton: { width: 34, height: 34, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" },
  headerBell: { color: colors.paper, fontSize: 20 },
  pointsPill: { flexDirection: "row-reverse", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 7, borderRadius: 13, backgroundColor: colors.deepEmerald, borderWidth: 1, borderColor: "rgba(234,179,8,0.45)" },
  pointsIcon: { color: colors.gold, fontSize: 13 },
  pointsValue: { color: colors.paper, fontWeight: "900", fontSize: 12 },
  pointsLabel: { color: colors.paleGold, fontSize: 9 },
  welcomeWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: spacing.lg, padding: spacing.md },
  brandMark: { color: colors.gold, fontWeight: "900", fontSize: 16, letterSpacing: 4 },
  welcomeArt: { width: 194, height: 194, borderRadius: 100, backgroundColor: colors.paleEmerald, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#D5E7DE" },
  welcomeIcon: { color: colors.emerald, fontSize: 86, fontWeight: "300" },
  welcomeTitle: { fontSize: 27, fontWeight: "800", color: colors.emerald, textAlign: "center" },
  welcomeBody: { color: colors.muted, fontSize: 16, lineHeight: 28, textAlign: "center", writingDirection: "rtl" },
  dots: { flexDirection: "row", gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 7, backgroundColor: colors.line },
  dotActive: { width: 22, backgroundColor: colors.gold },
  welcomeFoot: { color: colors.muted, fontSize: 12, marginTop: 4 },
  eyebrow: { color: colors.gold, fontWeight: "700", fontSize: 13, marginTop: 8 },
  pageTitle: { fontSize: 27, fontWeight: "800", color: colors.emerald, textAlign: "right", writingDirection: "rtl" },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 21, textAlign: "right", writingDirection: "rtl" },
  input: { minHeight: 54, borderRadius: 15, backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1, paddingHorizontal: spacing.md, color: colors.ink, fontSize: 15 },
  error: { color: colors.coral, fontWeight: "600" },
  linkText: { color: colors.emerald, fontWeight: "700", textAlign: "center", paddingVertical: 8 },
  backendNote: { color: colors.muted, fontSize: 11, lineHeight: 18, textAlign: "center", paddingHorizontal: spacing.md },
  tabBar: { height: 68, paddingBottom: 8, paddingTop: 6, backgroundColor: colors.paper, borderTopColor: colors.line },
  tabLabel: { fontSize: 10, fontWeight: "600" },
  tabIcon: { color: colors.emerald, fontSize: 20, fontWeight: "600" },
  sectionText: { color: colors.deepEmerald, fontSize: 17, fontWeight: "900", textAlign: "right" },
  actionText: { color: colors.emerald, fontSize: 12, fontWeight: "800" },
  homeTop: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  projectLabel: { color: colors.emerald, fontSize: 11, fontWeight: "700" },
  bell: { color: colors.emerald, fontSize: 23, padding: 8 },
  hero: { backgroundColor: colors.emerald, borderColor: colors.emerald, padding: spacing.lg, gap: 11, overflow: "hidden" },
  heroLantern: { position: "absolute", top: -25, left: -20, width: 120, height: 120, borderRadius: 70, backgroundColor: "rgba(234,179,8,0.11)", alignItems: "center", justifyContent: "center" },
  heroLanternText: { color: colors.gold, fontSize: 76, opacity: 0.75 },
  heroGreeting: { color: "#DFEDE5", fontSize: 14, fontWeight: "600" },
  heroTagline: { color: colors.deepEmerald, backgroundColor: colors.gold, fontWeight: "900", fontSize: 12, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 5, overflow: "hidden", alignSelf: "flex-end", transform: [{ rotate: "-1deg" }] },
  heroTitle: { color: colors.paper, fontSize: 20, lineHeight: 31, fontWeight: "800", textAlign: "right", writingDirection: "rtl" },
  heroCaption: { color: "#D1E2D9", fontSize: 12, lineHeight: 21, textAlign: "right", writingDirection: "rtl" },
  levelCard: { padding: spacing.md, gap: 12 },
  levelTop: { flexDirection: "row-reverse", alignItems: "center", gap: 10 },
  levelIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.paleGold, borderWidth: 1, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  levelIconText: { fontSize: 27, color: colors.emerald },
  levelName: { color: colors.emerald, fontSize: 16, fontWeight: "900", textAlign: "right" },
  xpScore: { color: colors.gold, fontWeight: "900", fontSize: 14, textAlign: "right" },
  featuredHeader: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginTop: 6 },
  statsRow: { flexDirection: "row-reverse", gap: 8 },
  stat: { flex: 1, alignItems: "center", paddingHorizontal: 5, paddingVertical: 9, gap: 4, backgroundColor: colors.cream, borderColor: colors.line },
  statValue: { color: colors.emerald, fontWeight: "800", fontSize: 15, textAlign: "center" },
  statLabel: { color: colors.muted, fontSize: 9, textAlign: "center" },
  streakCard: { backgroundColor: colors.paleGold, borderColor: "#EEE0C0" },
  row: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  streakCount: { color: colors.gold, fontWeight: "800" },
  cardHeading: { color: colors.ink, fontWeight: "700", fontSize: 15, textAlign: "right", writingDirection: "rtl" },
  rowCard: { flexDirection: "row-reverse", alignItems: "center", gap: 13 },
  gameBadge: { width: 45, height: 45, borderRadius: 14, backgroundColor: colors.paleEmerald, justifyContent: "center", alignItems: "center" },
  gameIcon: { color: colors.emerald, fontSize: 22 },
  flex: { flex: 1 },
  arrow: { fontSize: 25, color: colors.muted, fontWeight: "300" },
  categoryGrid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 10 },
  categoryTile: { width: "48%", minHeight: 102, borderRadius: 18, padding: 13, justifyContent: "space-between" },
  categoryIcon: { fontSize: 24, color: colors.emerald },
  categoryIconBox: { width: 43, height: 43, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  categoryName: { color: colors.ink, fontWeight: "700", textAlign: "right" },
  missionBanner: { backgroundColor: colors.paleEmerald, borderColor: "#D5E7DE", alignItems: "flex-end", padding: spacing.lg },
  missionIcon: { color: colors.emerald, fontSize: 28 },
  dailyCard: { backgroundColor: colors.paleGold, padding: spacing.lg, gap: 12 },
  dailyIcon: { color: colors.gold, fontSize: 38, textAlign: "right" },
  dailyShortcut: { flexDirection: "row-reverse", alignItems: "center", gap: 10, backgroundColor: "#F5EFE6", borderColor: "#EAD9BA", padding: 12 },
  dailyShortcutIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  dailyShortcutEyebrow: { color: "#9E6B00", fontSize: 10, fontWeight: "800", textAlign: "right" },
  shortcutButton: { backgroundColor: colors.emerald, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10 },
  shortcutButtonText: { color: colors.paper, fontSize: 12, fontWeight: "800" },
  quoteCard: { backgroundColor: colors.deepEmerald, borderColor: colors.deepEmerald, alignItems: "center", padding: spacing.lg },
  quoteMark: { color: colors.gold, fontSize: 42, lineHeight: 40 },
  quoteText: { color: colors.paper, fontSize: 16, lineHeight: 27, fontWeight: "800", textAlign: "center", writingDirection: "rtl" },
  quoteAttribution: { color: colors.paleGold, fontSize: 11, marginTop: 5 },
  pathBanner: { backgroundColor: colors.paleGold, borderColor: "#EAD9BA" },
  pathBannerIcon: { color: colors.gold, fontSize: 30, textAlign: "right" },
  editorialNote: { backgroundColor: colors.paleEmerald, borderColor: "#D5E7DE" },
  gamesIntro: { backgroundColor: colors.deepEmerald, borderColor: colors.deepEmerald },
  gameFeatureCard: { padding: 0, overflow: "hidden", gap: 12 },
  gameFeatureHead: { flexDirection: "row-reverse", alignItems: "center", gap: 11, padding: 15 },
  gameFeatureGreen: { backgroundColor: colors.emerald },
  gameFeatureGold: { backgroundColor: colors.paleGold },
  gameFeatureIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.18)", justifyContent: "center", alignItems: "center" },
  gameFeatureTitle: { color: colors.paper, fontWeight: "800", fontSize: 15, textAlign: "right" },
  gameFeatureSub: { color: "#E8F3EF", fontSize: 11, textAlign: "right" },
  gameFeatureTitleDark: { color: colors.deepEmerald },
  gameFeatureSubDark: { color: colors.emerald },
  gameFeatureFooter: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  gameDuration: { color: colors.muted, fontSize: 11, textAlign: "right" },
  dailyProgressCard: { backgroundColor: colors.emerald, borderColor: colors.emerald, gap: 12 },
  dailyProgressValue: { color: colors.gold, fontWeight: "900", fontSize: 16 },
  dailyProgressNote: { color: colors.paleGold, fontSize: 10, textAlign: "right", writingDirection: "rtl" },
  practiceCard: { gap: 12 },
  practiceDone: { backgroundColor: colors.paleEmerald, borderColor: "#B9D7C8" },
  practiceRow: { flexDirection: "row-reverse", alignItems: "center", gap: 10 },
  practiceIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.paleGold, alignItems: "center", justifyContent: "center" },
  practiceIconDone: { backgroundColor: colors.emerald },
  practiceCategory: { color: "#9E6B00", fontSize: 10, fontWeight: "800", textAlign: "right" },
  practicePoints: { color: colors.gold, fontSize: 13, fontWeight: "900" },
  practiceForm: { gap: 9, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.line },
  reflectionInput: { minHeight: 72, maxHeight: 120, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.cream, padding: 11, color: colors.ink, textAlignVertical: "top" },
  practiceActions: { flexDirection: "row-reverse", alignItems: "center", gap: 15 },
  cancelText: { color: colors.muted, fontWeight: "700" },
  reflectionBanner: { backgroundColor: colors.paleGold, borderColor: "#EAD9BA" },
  timerCard: { backgroundColor: colors.paleGold, padding: 11, borderRadius: 16, gap: 6 },
  timerText: { color: colors.emerald, textAlign: "right", fontWeight: "800" },
  contextPill: { alignSelf: "flex-end", color: colors.emerald, backgroundColor: colors.paleEmerald, borderRadius: 11, paddingHorizontal: 10, paddingVertical: 6, fontWeight: "700", fontSize: 11 },
  answerCorrect: { backgroundColor: colors.paleEmerald, borderColor: colors.success },
  answerWrong: { backgroundColor: "#FFF0E8", borderColor: colors.coral },
  feedbackCorrect: { backgroundColor: colors.paleEmerald, borderColor: "#B9D7C8" },
  feedbackHint: { backgroundColor: colors.paleGold, borderColor: "#EAD9BA" },
  feedbackTitle: { color: colors.emerald, fontSize: 15, fontWeight: "900", textAlign: "right" },
  badgeIntro: { backgroundColor: colors.paleGold, borderColor: "#EAD9BA" },
  pill: { alignSelf: "flex-end", color: colors.emerald, backgroundColor: colors.paleEmerald, overflow: "hidden", padding: 9, borderRadius: 12, fontWeight: "700", fontSize: 12 },
  gameHeader: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  back: { color: colors.emerald, fontWeight: "700" },
  questionCard: { backgroundColor: colors.emerald, paddingVertical: 28 },
  prompt: { color: colors.paper, fontWeight: "800", fontSize: 20, lineHeight: 31, textAlign: "right", writingDirection: "rtl" },
  option: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", paddingVertical: 16 },
  optionText: { fontSize: 15, fontWeight: "600" },
  optionArrow: { color: colors.gold, fontSize: 23 },
  matchRow: { flexDirection: "row-reverse", gap: 9 },
  matchOption: { flex: 1, borderRadius: 15, padding: 13, minHeight: 58, justifyContent: "center", alignItems: "center", backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  matchSelected: { borderColor: colors.gold, backgroundColor: colors.paleGold },
  matchCorrect: { backgroundColor: colors.paleEmerald, borderColor: colors.success },
  orderList: { gap: 9 },
  orderRow: { flexDirection: "row-reverse", alignItems: "center", gap: 12 },
  orderControls: { flexDirection: "column", gap: 2 },
  orderControl: { color: colors.emerald, fontSize: 17, fontWeight: "700" },
  orderIndex: { color: colors.gold, fontWeight: "800" },
  memoryGrid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 9, justifyContent: "center" },
  memoryCard: { width: "30%", height: 88, borderRadius: 16, backgroundColor: colors.emerald, justifyContent: "center", alignItems: "center" },
  memoryCardOpen: { backgroundColor: colors.paleGold },
  memoryText: { color: colors.emerald, fontWeight: "800", fontSize: 15 },
  resultWrap: { flex: 1, justifyContent: "center", alignItems: "stretch", gap: spacing.md },
  resultSeal: { alignSelf: "center", width: 106, height: 106, borderRadius: 53, backgroundColor: colors.paleGold, justifyContent: "center", alignItems: "center" },
  resultSealText: { color: colors.gold, fontSize: 48 },
  resultCard: { alignItems: "stretch", padding: spacing.lg, gap: 12 },
  resultXp: { color: colors.gold, fontSize: 34, fontWeight: "900", textAlign: "center" },
  successText: { color: colors.success, fontWeight: "700", textAlign: "right" },
  comingSoon: { color: colors.gold, fontSize: 11, fontWeight: "800", textAlign: "right" },
  profileHero: { alignItems: "center", padding: spacing.lg },
  avatar: { width: 70, height: 70, backgroundColor: colors.paleEmerald, borderRadius: 35, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 31, color: colors.emerald, fontWeight: "800" },
  profileName: { fontSize: 20, fontWeight: "800", color: colors.ink },
  menuIcon: { color: colors.gold, fontSize: 21 },
  badgeIcon: { fontSize: 27, color: colors.gold },
  lockedCard: { opacity: 0.65 },
  missionCard: { gap: 11 },
  notificationTime: { textAlign: "right", color: colors.gold, fontSize: 11, marginTop: 3 },
  toggle: { color: colors.emerald, fontWeight: "700" },
  adminNotice: { backgroundColor: colors.paleGold, borderColor: "#EEE0C0" },
  fieldLabel: { color: colors.ink, fontWeight: "700", textAlign: "right" },
  chipRow: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 },
  selectionChip: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  selectionChipActive: { backgroundColor: colors.paleEmerald, borderColor: colors.emerald },
  selectionChipText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  selectionChipTextActive: { color: colors.emerald, fontWeight: "800" },
  announcementInput: { minHeight: 100, textAlignVertical: "top", paddingTop: 13 },
  headerError: { color: "#FFE1D9", fontSize: 11, textAlign: "right" },
  loading: { flex: 1, justifyContent: "center", alignItems: "center", gap: 18 },
});

export { GameResultScreen };
