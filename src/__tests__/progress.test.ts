import AsyncStorage from "@react-native-async-storage/async-storage";
import { LocalProgressProvider, initialProgress } from "../services/progress";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

describe("LocalProgressProvider score submissions", () => {
  const provider = new LocalProgressProvider();

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("calculates an initiative-focused quiz score and persists impact points", async () => {
    const receipt = await provider.submitScore({
      gameId: "quiz",
      answers: {
        q1: "من المعرفة إلى الممارسة",
        q2: "فعل خير نافع كل يوم",
        q3: "1931م",
        q4: "أغلقه وأبلّغ المسؤول إن كان معطلاً.",
        q5: "التحقق من مصدره",
      },
      durationSeconds: 30,
    }, initialProgress);

    expect(receipt.correctCount).toBe(5);
    expect(receipt.totalCount).toBe(5);
    expect(receipt.xpEarned).toBe(35);
    expect((await provider.load()).xp).toBe(35);
  });

  it("awards the daily challenge only once per day", async () => {
    const submission = {
      gameId: "quiz",
      answers: {
        q1: "من المعرفة إلى الممارسة",
        q2: "فعل خير نافع كل يوم",
        q3: "1931م",
        q4: "أغلقه وأبلّغ المسؤول إن كان معطلاً.",
        q5: "التحقق من مصدره",
      },
      durationSeconds: 30,
      daily: true,
    };
    const first = await provider.submitScore(submission, initialProgress);
    const repeated = await provider.submitScore(submission, first.progress);

    expect(first.xpEarned).toBe(35);
    expect(repeated.xpEarned).toBe(0);
    expect(repeated.progress.xp).toBe(35);
  });

  it("does not award correct answers when the submitted answers are wrong", async () => {
    const receipt = await provider.submitScore({
      gameId: "quiz",
      answers: { q1: "القراءة حياة", q2: "تجنب العمل الجماعي", q3: "1962م", q4: "أتجاهله لأنه ليس في بيتي.", q5: "إرساله إلى الجميع" },
      durationSeconds: 30,
    }, initialProgress);

    expect(receipt.correctCount).toBe(0);
    expect(receipt.xpEarned).toBe(0);
  });

  it("validates ordered events and every matching pair", async () => {
    const ordered = await provider.submitScore({
      gameId: "ordering",
      answers: { o1: "تحديد الحاجة|التخطيط وتنسيق الفريق|غرس الأشجار|تنظيم الرعاية المستمرة" },
      durationSeconds: 30,
    }, initialProgress);
    const matched = await provider.submitScore({
      gameId: "matching",
      answers: { "m1:0": "العمل معاً لتحقيق هدف", "m1:1": "حفظ الحقوق وأداء المسؤولية", "m1:2": "التعامل بلطف ورحمة" },
      durationSeconds: 30,
    }, initialProgress);

    expect(ordered.correctCount).toBe(1);
    expect(matched.correctCount).toBe(3);
  });

  it("supports true/false and memory answers", async () => {
    const trueFalse = await provider.submitScore({
      gameId: "true-false",
      answers: { tf1: "صح", tf2: "صح", tf3: "خطأ" },
      durationSeconds: 30,
    }, initialProgress);
    const memory = await provider.submitScore({
      gameId: "memory",
      answers: { "mem1:0": "صدق", "mem1:1": "عطاء", "mem1:2": "تعاون" },
      durationSeconds: 30,
    }, initialProgress);

    expect(trueFalse.correctCount).toBe(3);
    expect(memory.correctCount).toBe(3);
  });

  it("rejects unknown games and does not award a mission twice", async () => {
    await expect(provider.submitScore({ gameId: "missing", answers: {}, durationSeconds: 1 }, initialProgress))
      .rejects.toThrow("اللعبة المطلوبة غير موجودة.");

    const first = await provider.completeMission("water", initialProgress);
    const second = await provider.completeMission("water", first);
    expect(first.xp).toBe(15);
    expect(second.xp).toBe(15);
  });

  it("requires reflections for selected daily practices and awards each practice once per day", async () => {
    await expect(provider.completeDailyPractice("path", "", initialProgress))
      .rejects.toThrow("أضف فائدة قصيرة تعلمتها من هذه الممارسة.");

    const first = await provider.completeDailyPractice("path", "تعلمت أن أبادر.", initialProgress);
    const repeated = await provider.completeDailyPractice("path", "تعلمت أن أبادر.", first);

    expect(first.xp).toBe(30);
    expect(repeated.xp).toBe(30);
    expect(repeated.dailyPractices.path?.reflection).toBe("تعلمت أن أبادر.");
  });
});
