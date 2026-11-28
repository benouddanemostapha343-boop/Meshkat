import AsyncStorage from "@react-native-async-storage/async-storage";
import "react-native-url-polyfill/auto";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { badges as achievementBadges, dailyPractices, games, levels } from "../data/games";

const STORAGE_KEY = "basmat-mishkat.progress.v1";
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export type PlayerProgress = {
  displayName: string;
  email?: string;
  ageRange?: string;
  wilaya?: string;
  interests?: string[];
  xp: number;
  level: number;
  streak: number;
  lastActiveDate: string;
  completedGames: number;
  badges: string[];
  completedMissions: string[];
  dailyPractices: Record<string, { date: string; reflection: string }>;
  dailyCompletedOn: string;
  onboardingComplete: boolean;
  notificationsEnabled: boolean;
};

export type ScoreSubmission = {
  gameId: string;
  answers: Record<string, string>;
  durationSeconds: number;
  daily?: boolean;
};

export type ScoreReceipt = {
  correctCount: number;
  totalCount: number;
  xpEarned: number;
  progress: PlayerProgress;
};

export interface ProgressProvider {
  load(): Promise<PlayerProgress>;
  save(progress: PlayerProgress): Promise<PlayerProgress | void>;
  authenticate(mode: "guest" | "login" | "register", email?: string, password?: string, displayName?: string, profile?: Pick<PlayerProgress, "ageRange" | "wilaya" | "interests">): Promise<PlayerProgress>;
  submitScore(submission: ScoreSubmission, current: PlayerProgress): Promise<ScoreReceipt>;
  completeMission(missionId: string, current: PlayerProgress): Promise<PlayerProgress>;
  completeDailyPractice(taskId: string, reflection: string, current: PlayerProgress): Promise<PlayerProgress>;
}

export const initialProgress: PlayerProgress = {
  displayName: "صديق مشكاة",
  xp: 0,
  level: 1,
  streak: 0,
  lastActiveDate: "",
  completedGames: 0,
  badges: [],
  completedMissions: [],
  dailyPractices: {},
  dailyCompletedOn: "",
  onboardingComplete: false,
  notificationsEnabled: true,
};

const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10);

function updateActivity(current: PlayerProgress): PlayerProgress {
  const date = today();
  if (current.lastActiveDate === date) return current;
  return {
    ...current,
    lastActiveDate: date,
    streak: current.lastActiveDate === yesterday() ? current.streak + 1 : 1,
  };
}

function grantBadges(progress: PlayerProgress): string[] {
  const earnedBadges = new Set(progress.badges);
  for (const badge of achievementBadges) {
    if (progress.xp >= badge.points) earnedBadges.add(badge.id);
  }
  return [...earnedBadges];
}

function levelForXp(xp: number) {
  for (let index = levels.length - 1; index >= 0; index -= 1) {
    if (xp >= levels[index].min) return index + 1;
  }
  return 1;
}

export class LocalProgressProvider implements ProgressProvider {
  async load() {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (!stored) return initialProgress;
    try {
      return { ...initialProgress, ...JSON.parse(stored) } as PlayerProgress;
    } catch (error) {
      throw new Error(`تعذّر قراءة التقدّم المحفوظ: ${String(error)}`);
    }
  }

  async save(progress: PlayerProgress) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    return progress;
  }

  async authenticate(mode: "guest" | "login" | "register", email?: string, _password?: string, displayName?: string, profile?: Pick<PlayerProgress, "ageRange" | "wilaya" | "interests">) {
    if (mode === "login" || mode === "register") {
      if (!email?.trim()) throw new Error("يرجى إدخال البريد الإلكتروني.");
      if (mode === "register" && !_password) throw new Error("يرجى إدخال كلمة المرور.");
    }
    const next = {
      ...(await this.load()),
      ...(email ? { email: email.trim() } : {}),
      ...(displayName?.trim() ? { displayName: displayName.trim() } : {}),
      ...(profile ?? {}),
      onboardingComplete: true,
    };
    await this.save(next);
    return next;
  }

  async submitScore(submission: ScoreSubmission, current: PlayerProgress): Promise<ScoreReceipt> {
    const game = games.find((item) => item.id === submission.gameId);
    if (!game) throw new Error("اللعبة المطلوبة غير موجودة.");

    let correctCount = 0;
    let totalCount = 0;
    for (const question of game.questions) {
      if (game.kind === "matching" || game.kind === "memory") {
        const pairs = question.pairs ?? [];
        totalCount += pairs.length;
        correctCount += pairs.filter((pair, index) => submission.answers[`${question.id}:${index}`] === pair.right).length;
      } else if (game.kind === "ordering") {
        totalCount += 1;
        correctCount += submission.answers[question.id] === question.answer ? 1 : 0;
      } else {
        totalCount += 1;
        correctCount += submission.answers[question.id] === question.answer ? 1 : 0;
      }
    }
    const alreadyCompletedDaily = Boolean(submission.daily && current.dailyCompletedOn === today());
    const xpEarned = alreadyCompletedDaily ? 0 : Math.round((correctCount / Math.max(1, totalCount)) * 30) + (correctCount === totalCount ? 5 : 0);
    const active = updateActivity(current);
    const xp = active.xp + xpEarned;
    const progress: PlayerProgress = {
      ...active,
      xp,
      level: levelForXp(xp),
      completedGames: active.completedGames + 1,
      ...(submission.daily ? { dailyCompletedOn: today() } : {}),
      badges: grantBadges({ ...active, xp, completedGames: active.completedGames + 1 }),
    };
    await this.save(progress);
    return { correctCount, totalCount, xpEarned, progress };
  }

  async completeMission(missionId: string, current: PlayerProgress) {
    const rewards: Record<string, number> = { water: 15, kindness: 15, reading: 20 };
    const reward = rewards[missionId];
    if (!reward) throw new Error("المهمة المطلوبة غير موجودة.");
    if (current.completedMissions.includes(missionId)) return current;
    const active = updateActivity(current);
    const xp = active.xp + reward;
    const progress: PlayerProgress = {
      ...active,
      xp,
      level: levelForXp(xp),
      completedMissions: [...active.completedMissions, missionId],
    };
    progress.badges = grantBadges(progress);
    await this.save(progress);
    return progress;
  }

  async completeDailyPractice(taskId: string, reflection: string, current: PlayerProgress) {
    const task = dailyPractices.find((item) => item.id === taskId);
    if (!task) throw new Error("الممارسة اليومية المطلوبة غير موجودة.");
    const cleanReflection = reflection.trim();
    if (task.reflection && cleanReflection.length < 3) throw new Error("أضف فائدة قصيرة تعلمتها من هذه الممارسة.");
    if (cleanReflection.length > 280) throw new Error("يجب ألا يتجاوز التأمل ٢٨٠ حرفاً.");
    const date = today();
    if (current.dailyPractices[taskId]?.date === date) return current;
    const active = updateActivity(current);
    const xp = active.xp + task.points;
    const progress: PlayerProgress = {
      ...active,
      xp,
      level: levelForXp(xp),
      dailyPractices: {
        ...active.dailyPractices,
        [taskId]: { date, reflection: cleanReflection },
      },
    };
    progress.badges = grantBadges(progress);
    await this.save(progress);
    return progress;
  }
}

class SupabaseProgressProvider implements ProgressProvider {
  constructor(private client: SupabaseClient) {}

  private async userId() {
    const { data: { user }, error } = await this.client.auth.getUser();
    if (error) throw error;
    if (!user) throw new Error("يرجى تسجيل الدخول لمزامنة التقدّم.");
    return user.id;
  }

  async load() {
    const { data: { session }, error: sessionError } = await this.client.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session) return initialProgress;
    const { data, error } = await this.client.from("player_progress").select("progress").eq("user_id", session.user.id).maybeSingle();
    if (error) throw error;
    return data?.progress ? { ...initialProgress, ...data.progress } as PlayerProgress : initialProgress;
  }

  async save(progress: PlayerProgress) {
    await this.userId();
    const { data, error } = await this.client.rpc("save_player_preferences", {
      p_display_name: progress.displayName,
      p_notifications_enabled: progress.notificationsEnabled,
      p_profile: {
        ageRange: progress.ageRange ?? null,
        wilaya: progress.wilaya ?? null,
        interests: progress.interests ?? [],
      },
    });
    if (error) throw error;
    return data?.progress ? { ...initialProgress, ...data.progress } as PlayerProgress : progress;
  }

  async authenticate(mode: "guest" | "login" | "register", email?: string, password?: string, displayName?: string, profile?: Pick<PlayerProgress, "ageRange" | "wilaya" | "interests">) {
    if (mode === "guest") {
      const { error } = await this.client.auth.signInAnonymously();
      if (error) throw error;
      const next = { ...(await this.load()), onboardingComplete: true };
      await this.save(next);
      return next;
    }
    if (!email || !password) throw new Error("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
    const result = mode === "register"
      ? await this.client.auth.signUp({ email, password, options: { data: { display_name: displayName ?? "", ...profile } } })
      : await this.client.auth.signInWithPassword({ email, password });
    if (result.error) throw result.error;
    if (mode === "register" && !result.data.session) {
      throw new Error("تم إنشاء الحساب. أكّد بريدك الإلكتروني ثم سجّل الدخول.");
    }
    const current = await this.load();
    const next = {
      ...current,
      displayName: displayName?.trim() || result.data.user?.user_metadata.display_name || email.split("@")[0],
      email,
      ageRange: profile?.ageRange || current.ageRange || result.data.user?.user_metadata.ageRange,
      wilaya: profile?.wilaya || current.wilaya || result.data.user?.user_metadata.wilaya,
      interests: profile?.interests || current.interests || result.data.user?.user_metadata.interests || [],
      onboardingComplete: true,
    };
    if (result.data.session) await this.save(next);
    return next;
  }

  async submitScore(submission: ScoreSubmission, _current: PlayerProgress): Promise<ScoreReceipt> {
    await this.userId();
    const { data, error } = await this.client.rpc("submit_game_score", {
      p_game_id: submission.gameId,
      p_answers: submission.answers,
      p_duration_seconds: submission.durationSeconds,
      p_is_daily: submission.daily ?? false,
    });
    if (error) throw error;
    if (!data || typeof data.correct_count !== "number" || typeof data.total_count !== "number" || typeof data.xp_earned !== "number" || !data.progress) {
      throw new Error("استجابة التحقّق من النتيجة غير صالحة.");
    }
    const progress = { ...initialProgress, ...data.progress } as PlayerProgress;
    return { correctCount: data.correct_count, totalCount: data.total_count, xpEarned: data.xp_earned, progress };
  }

  async completeMission(missionId: string, _current: PlayerProgress) {
    await this.userId();
    const { data, error } = await this.client.rpc("complete_mission", { p_mission_id: missionId });
    if (error) throw error;
    if (!data || !data.progress) throw new Error("استجابة إنجاز المهمة غير صالحة.");
    return { ...initialProgress, ...data.progress } as PlayerProgress;
  }

  async completeDailyPractice(taskId: string, reflection: string, _current: PlayerProgress) {
    await this.userId();
    const { data, error } = await this.client.rpc("complete_daily_practice", {
      p_task_id: taskId,
      p_reflection: reflection.trim(),
    });
    if (error) throw error;
    if (!data || !data.progress) throw new Error("استجابة الممارسة اليومية غير صالحة.");
    return { ...initialProgress, ...data.progress } as PlayerProgress;
  }
}

const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : undefined;

export const progressProvider: ProgressProvider = supabase
  ? new SupabaseProgressProvider(supabase)
  : new LocalProgressProvider();

export const isSupabaseConfigured = Boolean(supabase);
