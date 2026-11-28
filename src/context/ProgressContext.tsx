import React, { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { initialProgress, PlayerProgress, progressProvider, ScoreReceipt, ScoreSubmission } from "../services/progress";

type ProgressContextValue = {
  progress: PlayerProgress;
  ready: boolean;
  error: string | null;
  update: (patch: Partial<PlayerProgress>) => Promise<void>;
  authenticate: (mode: "guest" | "login" | "register", email?: string, password?: string, displayName?: string, profile?: Pick<PlayerProgress, "ageRange" | "wilaya" | "interests">) => Promise<void>;
  submitScore: (submission: ScoreSubmission) => Promise<ScoreReceipt>;
  completeMission: (missionId: string) => Promise<void>;
  completeDailyPractice: (taskId: string, reflection: string) => Promise<void>;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const [progress, setProgress] = useState(initialProgress);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    progressProvider.load()
      .then(setProgress)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "تعذّر تحميل التقدّم."))
      .finally(() => setReady(true));
  }, []);

  const update = useCallback(async (patch: Partial<PlayerProgress>) => {
    const next = { ...progress, ...patch };
    const saved = await progressProvider.save(next);
    setProgress(saved || next);
    setError(null);
  }, [progress]);

  const authenticate = useCallback(async (mode: "guest" | "login" | "register", email?: string, password?: string, displayName?: string, profile?: Pick<PlayerProgress, "ageRange" | "wilaya" | "interests">) => {
    const next = await progressProvider.authenticate(mode, email, password, displayName, profile);
    setProgress(next);
    setError(null);
  }, []);

  const submitScore = useCallback(async (submission: ScoreSubmission) => {
    const receipt = await progressProvider.submitScore(submission, progress);
    setProgress(receipt.progress);
    setError(null);
    return receipt;
  }, [progress]);

  const completeMission = useCallback(async (missionId: string) => {
    const next = await progressProvider.completeMission(missionId, progress);
    setProgress(next);
    setError(null);
  }, [progress]);

  const completeDailyPractice = useCallback(async (taskId: string, reflection: string) => {
    const next = await progressProvider.completeDailyPractice(taskId, reflection, progress);
    setProgress(next);
    setError(null);
  }, [progress]);

  const value = useMemo(() => ({ progress, ready, error, update, authenticate, submitScore, completeMission, completeDailyPractice }), [progress, ready, error, update, authenticate, submitScore, completeMission, completeDailyPractice]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error("useProgress must be used within ProgressProvider");
  return context;
}
