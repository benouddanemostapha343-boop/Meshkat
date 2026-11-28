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

  it("calculates a perfect quiz score and persists level progress", async () => {
    const receipt = await provider.submitScore({
      gameId: "quiz",
      answers: { q1: "الرباط", q2: "الصدق", q3: "مراكش" },
      durationSeconds: 30,
    }, initialProgress);

    expect(receipt.correctCount).toBe(3);
    expect(receipt.totalCount).toBe(3);
    expect(receipt.xpEarned).toBe(35);
    expect((await provider.load()).xp).toBe(35);
  });

  it("does not award correct answers when the submitted answers are wrong", async () => {
    const receipt = await provider.submitScore({
      gameId: "quiz",
      answers: { q1: "فاس", q2: "الكرم", q3: "طنجة" },
      durationSeconds: 30,
    }, initialProgress);

    expect(receipt.correctCount).toBe(0);
    expect(receipt.xpEarned).toBe(0);
  });

  it("validates ordered events and every matching pair", async () => {
    const ordered = await provider.submitScore({
      gameId: "ordering",
      answers: { o1: "نضع البذرة|نسقي التربة|تظهر النبتة|تنمو الأوراق" },
      durationSeconds: 30,
    }, initialProgress);
    const matched = await provider.submitScore({
      gameId: "matching",
      answers: { "m1:0": "العمل معاً", "m1:1": "العطاء بسخاء", "m1:2": "الثبات عند الشدائد" },
      durationSeconds: 30,
    }, initialProgress);

    expect(ordered.correctCount).toBe(1);
    expect(matched.correctCount).toBe(3);
  });

  it("supports true/false and memory answers", async () => {
    const trueFalse = await provider.submitScore({
      gameId: "true-false",
      answers: { tf1: "صح", tf2: "خطأ", tf3: "صح" },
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
});
