import React, { useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { ActionButton, Card, Label, Page, ProgressBar, SectionTitle } from "../components/UI";
import { categories, GameDefinition, getGame, games, missions } from "../data/games";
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
  GameResult: { receipt: ScoreReceipt; gameTitle: string; daily?: boolean };
  Achievements: undefined;
  Impact: undefined;
  Notifications: undefined;
  Settings: undefined;
  Admin: undefined;
};

type TabsParamList = {
  Home: undefined;
  Explore: undefined;
  Missions: undefined;
  Profile: undefined;
};

const Tabs = createBottomTabNavigator<TabsParamList>();
const dateLabel = new Intl.DateTimeFormat("ar", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
const today = () => new Date().toISOString().slice(0, 10);

function useRootNavigation() {
  return useNavigation<NativeStackScreenProps<RootStackParamList>["navigation"]>();
}

export function WelcomeScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Welcome">) {
  const [step, setStep] = useState(0);
  const slides = [
    { icon: "✦", title: "كل يوم، بصمة جديدة", body: "مساحة آمنة للتعلّم والمرح واكتشاف قيمنا الجميلة." },
    { icon: "⌂", title: "تعلّم بطريقتك", body: "ألعاب قصيرة، تحديات يومية، وإنجازات تكبر معك." },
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
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const enter = async (choice: "guest" | "login" | "register") => {
    setBusy(true);
    setMessage("");
    try {
      await authenticate(choice, email, password, name);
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
    <Tabs.Navigator screenOptions={{
      headerShown: false,
      tabBarStyle: styles.tabBar,
      tabBarActiveTintColor: colors.emerald,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: styles.tabLabel,
    }}>
      <Tabs.Screen name="Home" component={HomeScreen} options={{ title: "الرئيسية", tabBarIcon: () => <Label style={styles.tabIcon}>⌂</Label> }} />
      <Tabs.Screen name="Explore" component={ExploreScreen} options={{ title: "اكتشف", tabBarIcon: () => <Label style={styles.tabIcon}>✦</Label> }} />
      <Tabs.Screen name="Missions" component={MissionsScreen} options={{ title: "أثرنا", tabBarIcon: () => <Label style={styles.tabIcon}>♡</Label> }} />
      <Tabs.Screen name="Profile" component={ProfileScreen} options={{ title: "ملفي", tabBarIcon: () => <Label style={styles.tabIcon}>◉</Label> }} />
    </Tabs.Navigator>
  );
}

function HomeScreen() {
  const navigation = useRootNavigation();
  const { progress } = useProgress();
  return (
    <Page>
      <View style={styles.homeTop}><Label style={styles.eyebrow}>{dateLabel}</Label><Pressable onPress={() => navigation.navigate("Notifications")}><Label style={styles.bell}>♧</Label></Pressable></View>
      <Card style={styles.hero}>
        <Label style={styles.heroGreeting}>السلام عليك يا {progress.displayName || "صديقنا"} ✨</Label>
        <Label style={styles.heroTitle}>ما البصمة التي{`\n`}ستتركها اليوم؟</Label>
        <Label style={styles.heroCaption}>خطوة صغيرة تصنع فرقاً كبيراً.</Label>
        <ActionButton title="ابدأ تحدّي اليوم  ←" onPress={() => navigation.navigate("DailyChallenge")} />
      </Card>
      <View style={styles.statsRow}>
        <Stat value={`${progress.streak} 🔥`} label="أيام متتالية" />
        <Stat value={`${progress.xp} ✦`} label="نقطة خبرة" />
        <Stat value={`مستوى ${progress.level}`} label="مستواك" />
      </View>
      <Card style={styles.streakCard}>
        <View style={styles.row}><Label style={styles.streakCount}>🔥 {progress.streak} أيام</Label><Label style={styles.cardHeading}>مواظبتك تضيء الطريق</Label></View>
        <Label style={styles.muted}>عد غداً لتحافظ على سلسلة تعلّمك.</Label>
      </Card>
      <SectionTitle title="رحلتك اليوم" action="عرض الكل" onAction={() => navigation.navigate("GameLibrary")} />
      <Card style={styles.rowCard}>
        <View style={styles.gameBadge}><Label style={styles.gameIcon}>✦</Label></View>
        <View style={styles.flex}><Label style={styles.cardHeading}>لعبة اليوم بانتظارك</Label><Label style={styles.muted}>تعلّم شيئاً جديداً في دقائق</Label></View>
        <Pressable onPress={() => navigation.navigate("GameLibrary")}><Label style={styles.arrow}>‹</Label></Pressable>
      </Card>
      <SectionTitle title="مسارات التعلّم" action="كل المسارات" onAction={() => navigation.navigate("Categories")} />
      <View style={styles.categoryGrid}>{categories.slice(0, 4).map((item) => <CategoryTile key={item.title} item={item} onPress={() => navigation.navigate("Game", { gameId: item.gameId })} />)}</View>
      <Card style={styles.missionBanner}>
        <Label style={styles.missionIcon}>♡</Label><Label style={styles.cardHeading}>بصمتك تتجاوز الشاشة</Label>
        <Label style={styles.muted}>اكتشف مبادرات صغيرة لأثرٍ أجمل.</Label>
        <ActionButton title="اكتشف مبادراتنا" secondary onPress={() => navigation.navigate("Impact")} />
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
    <Page>
      <Label style={styles.eyebrow}>مكتبة مشكاة</Label><Label style={styles.pageTitle}>تعلّم باللعب</Label>
      <Label style={styles.muted}>اختر مسارك، واكتشف شيئاً جديداً كل يوم.</Label>
      <View style={styles.categoryGrid}>{categories.map((item) => <CategoryTile key={item.title} item={item} onPress={() => navigation.navigate("Game", { gameId: item.gameId })} />)}</View>
      <SectionTitle title="الألعاب" action="كل الألعاب" onAction={() => navigation.navigate("GameLibrary")} />
      {games.map((game) => <GameCard key={game.id} game={game} onPress={() => navigation.navigate("Game", { gameId: game.id })} />)}
      <ActionButton title="تحدّي اليوم" onPress={() => navigation.navigate("DailyChallenge")} />
    </Page>
  );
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
  return <Page><Label style={styles.eyebrow}>مكتبة مشكاة</Label><Label style={styles.pageTitle}>اختر لعبة</Label><Label style={styles.muted}>خمس طرق ممتعة للتعلّم، والإنجاز لك.</Label>{games.map((game) => <GameCard key={game.id} game={game} onPress={() => navigation.navigate("Game", { gameId: game.id })} />)}</Page>;
}

export function CategoriesScreen() {
  const navigation = useRootNavigation();
  return <Page><Label style={styles.eyebrow}>مساراتنا</Label><Label style={styles.pageTitle}>تعلّم ما تحب</Label>{categories.map((item) => <Pressable key={item.title} onPress={() => navigation.navigate("Game", { gameId: item.gameId })}><Card style={styles.rowCard}><Label style={styles.categoryIcon}>{item.icon}</Label><View style={styles.flex}><Label style={styles.cardHeading}>{item.title}</Label><Label style={styles.muted}>أنشطة وألعاب قصيرة بانتظارك</Label></View><Label style={styles.arrow}>‹</Label></Card></Pressable>)}</Page>;
}

export function DailyChallengeScreen() {
  const navigation = useRootNavigation();
  const { progress } = useProgress();
  return <Page><Label style={styles.eyebrow}>تحدّي اليوم</Label><Label style={styles.pageTitle}>بصمة صغيرة، أثر كبير</Label><Card style={styles.dailyCard}><Label style={styles.dailyIcon}>✦</Label><Label style={styles.cardHeading}>تحدّي القيم اليومية</Label><Label style={styles.muted}>أجب عن أسئلة اليوم، واجمع نقاط الخبرة وحافظ على مواظبتك.</Label>  <Label style={styles.pill}>{progress.dailyCompletedOn === today() ? "أنجزت تحدّي اليوم ✓" : "مكافأة الإنجاز: حتى ٣٥ نقطة"}</Label></Card>{progress.dailyCompletedOn !== today() && <ActionButton title="ابدأ التحدّي" onPress={() => navigation.navigate("Game", { gameId: "quiz", daily: true })} />}<Label style={styles.muted}>يتجدد التحدّي مع بداية كل يوم.</Label></Page>;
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

  if (!game || !question) return <Page><Label>اللعبة غير متاحة حالياً.</Label></Page>;

  const finish = async (allAnswers: Record<string, string>) => {
    setBusy(true);
    setError("");
    try {
      const receipt = await submitScore({ gameId: game.id, answers: allAnswers, durationSeconds: Math.max(1, Math.floor((Date.now() - startedAt) / 1000)), daily });
      navigation.replace("GameResult", { receipt, gameTitle: game.title, daily });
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
    <Card style={styles.questionCard}><Label style={styles.prompt}>{question.prompt}</Label></Card>
    {game.kind === "quiz" || game.kind === "trueFalse" ? (question.options ?? []).map((option) => (
      <Pressable key={option} onPress={() => next(question.id, option)}><Card style={styles.option}><Label style={styles.optionText}>{option}</Label><Label style={styles.optionArrow}>‹</Label></Card></Pressable>
    )) : null}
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
    {game.kind === "ordering" && <View style={styles.orderList}>{orderItems.map((item, index) => <Card key={`${item}-${index}`} style={styles.orderRow}><View style={styles.orderControls}><Pressable onPress={() => { const moved = [...orderItems]; if (index < moved.length - 1) [moved[index], moved[index + 1]] = [moved[index + 1], moved[index]]; setOrder(moved); }}><Label style={styles.orderControl}>↓</Label></Pressable><Pressable onPress={() => { const moved = [...orderItems]; if (index > 0) [moved[index], moved[index - 1]] = [moved[index - 1], moved[index]]; setOrder(moved); }}><Label style={styles.orderControl}>↑</Label></Pressable></View><Label style={styles.flex}>{item}</Label><Label style={styles.orderIndex}>{index + 1}</Label></Card>)}<ActionButton title="تأكيد الترتيب" onPress={() => next(question.id, orderItems.join("|"))} /></View>}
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
  const { receipt, gameTitle, daily } = route.params;
  const { progress } = useProgress();
  return <Page scroll={false}><View style={styles.resultWrap}><View style={styles.resultSeal}><Label style={styles.resultSealText}>{receipt.correctCount === receipt.totalCount ? "✦" : "✓"}</Label></View><Label style={styles.eyebrow}>أحسنت صنعاً!</Label><Label style={styles.pageTitle}>{receipt.correctCount === receipt.totalCount ? "إنجاز رائع" : "كل خطوة تعلّم"}</Label><Label style={styles.muted}>{gameTitle} • {receipt.correctCount} من {receipt.totalCount} إجابات صحيحة</Label><Card style={styles.resultCard}><Label style={styles.resultXp}>+{receipt.xpEarned} ✦</Label><Label style={styles.cardHeading}>نقطة خبرة جديدة</Label><ProgressBar value={progress.xp % 100} /><Label style={styles.muted}>المستوى {progress.level} · {progress.xp} نقطة إجمالاً</Label></Card>{daily && <Label style={styles.successText}>أنجزت تحدّي اليوم بنجاح ✓</Label>}<ActionButton title="العودة للرئيسية" onPress={() => navigation.popToTop()} /><ActionButton title="العب مرة أخرى" secondary onPress={() => navigation.replace("Game", { gameId: "quiz", daily })} /></View></Page>;
}

export function ProfileScreen() {
  const navigation = useRootNavigation();
  const { progress } = useProgress();
  return <Page><Label style={styles.eyebrow}>مساحتك</Label><Label style={styles.pageTitle}>ملفي الشخصي</Label><Card style={styles.profileHero}><View style={styles.avatar}><Label style={styles.avatarText}>م</Label></View><Label style={styles.profileName}>{progress.displayName}</Label><Label style={styles.muted}>{progress.email || "ضيف في رحلة مشكاة"}</Label><Label style={styles.pill}>المستوى {progress.level} • {progress.xp} نقطة خبرة</Label></Card><Card><View style={styles.row}><Label style={styles.statValue}>🔥 {progress.streak}</Label><Label style={styles.cardHeading}>سلسلة أيام التعلّم</Label></View><ProgressBar value={progress.xp % 100} /><Label style={styles.muted}>{100 - progress.xp % 100} نقطة للمستوى التالي</Label></Card><View style={styles.statsRow}><Stat value={`${progress.completedGames}`} label="لعبة مكتملة" /><Stat value={`${progress.badges.length}`} label="شارة مكتسبة" /></View><MenuRow label="إنجازاتي وشاراتي" icon="✧" onPress={() => navigation.navigate("Achievements")} /><MenuRow label="رسائل وإشعارات" icon="♧" onPress={() => navigation.navigate("Notifications")} /><MenuRow label="الإعدادات" icon="⚙" onPress={() => navigation.navigate("Settings")} /><MenuRow label="مساحة إدارة المحتوى" icon="▤" onPress={() => navigation.navigate("Admin")} /></Page>;
}

function MenuRow({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  return <Pressable onPress={onPress}><Card style={styles.rowCard}><Label style={styles.menuIcon}>{icon}</Label><Label style={styles.flex}>{label}</Label><Label style={styles.arrow}>‹</Label></Card></Pressable>;
}

export function AchievementsScreen() {
  const { progress } = useProgress();
  const badges = [
    { id: "first-game", title: "خطوتك الأولى", detail: "أكمل أول لعبة", icon: "✦" },
    { id: "three-day-streak", title: "مواظب مشكاة", detail: "تعلّم ثلاثة أيام متتالية", icon: "🔥" },
    { id: "century", title: "جامع المعرفة", detail: "اجمع ١٠٠ نقطة خبرة", icon: "🏅" },
  ];
  return <Page><Label style={styles.eyebrow}>إنجازاتك</Label><Label style={styles.pageTitle}>كل بصمة تستحق الاحتفاء</Label><Label style={styles.muted}>{progress.badges.length} من {badges.length} شارات مكتسبة</Label>{badges.map((badge) => {
    const earned = progress.badges.includes(badge.id);
    return <Card key={badge.id} style={[styles.rowCard, !earned && styles.lockedCard]}><Label style={styles.badgeIcon}>{earned ? badge.icon : "◇"}</Label><View style={styles.flex}><Label style={styles.cardHeading}>{badge.title}</Label><Label style={styles.muted}>{badge.detail}</Label></View><Label style={earned ? styles.successText : styles.muted}>{earned ? "مكتسبة" : "مستمرة"}</Label></Card>;
  })}</Page>;
}

export function MissionsScreen() {
  return <MissionList />;
}

function MissionList() {
  const { progress, completeMission } = useProgress();
  const [message, setMessage] = useState("");
  return <Page><Label style={styles.eyebrow}>أثرنا في الحياة</Label><Label style={styles.pageTitle}>مهمات تصنع فرقاً</Label><Label style={styles.muted}>أفكار بسيطة لتطبيق ما نتعلّمه في حياتنا اليومية.</Label>{missions.map((mission) => {
    const completed = progress.completedMissions.includes(mission.id);
    return <Card key={mission.id} style={styles.missionCard}><Label style={styles.missionIcon}>{mission.icon}</Label><Label style={styles.cardHeading}>{mission.title}</Label><Label style={styles.muted}>{mission.detail}</Label><ActionButton title={completed ? "تم الإنجاز ✓" : "أنجزت هذه المهمة"} secondary disabled={completed} onPress={async () => {
      try {
        await completeMission(mission.id);
        setMessage("رائع! حصلت على نقاط خبرة، شكراً لبصمتك الجميلة.");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "تعذّر حفظ الإنجاز.");
      }
    }} /></Card>;
  })}{message ? <Label style={styles.successText}>{message}</Label> : null}</Page>;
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
  return <Page><Label style={styles.eyebrow}>صندوق الوارد</Label><Label style={styles.pageTitle}>الإشعارات</Label>{notifications.map((item) => <Card key={item.title} style={styles.rowCard}><Label style={styles.menuIcon}>{item.icon}</Label><View style={styles.flex}><Label style={styles.cardHeading}>{item.title}</Label><Label style={styles.muted}>{item.detail}</Label><Label style={styles.notificationTime}>{item.time}</Label></View></Card>)}<Label style={styles.muted}>تفضيل الإشعارات: {progress.notificationsEnabled ? "مفعّلة" : "متوقفة"}</Label></Page>;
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
  tabLabel: { fontSize: 11, fontWeight: "600" },
  tabIcon: { color: colors.emerald, fontSize: 20, fontWeight: "600" },
  homeTop: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  bell: { color: colors.emerald, fontSize: 23, padding: 8 },
  hero: { backgroundColor: colors.emerald, borderColor: colors.emerald, padding: spacing.lg, gap: 13 },
  heroGreeting: { color: "#DFEDE5", fontSize: 14, fontWeight: "600" },
  heroTitle: { color: colors.paper, fontSize: 25, lineHeight: 35, fontWeight: "800", textAlign: "right", writingDirection: "rtl" },
  heroCaption: { color: "#D1E2D9", textAlign: "right", writingDirection: "rtl" },
  statsRow: { flexDirection: "row-reverse", gap: 8 },
  stat: { flex: 1, alignItems: "center", paddingHorizontal: 6, paddingVertical: 14, gap: 4 },
  statValue: { color: colors.emerald, fontWeight: "800", fontSize: 17, textAlign: "center" },
  statLabel: { color: colors.muted, fontSize: 10, textAlign: "center" },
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
  categoryName: { color: colors.ink, fontWeight: "700", textAlign: "right" },
  missionBanner: { backgroundColor: colors.paleEmerald, borderColor: "#D5E7DE", alignItems: "flex-end", padding: spacing.lg },
  missionIcon: { color: colors.emerald, fontSize: 28 },
  dailyCard: { backgroundColor: colors.paleGold, padding: spacing.lg, gap: 12 },
  dailyIcon: { color: colors.gold, fontSize: 38, textAlign: "right" },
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
  announcementInput: { minHeight: 100, textAlignVertical: "top", paddingTop: 13 },
  loading: { flex: 1, justifyContent: "center", alignItems: "center", gap: 18 },
});

export { GameResultScreen };
