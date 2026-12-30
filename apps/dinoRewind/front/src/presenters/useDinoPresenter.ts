import { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { App as NativeApp } from "@capacitor/app";
import { createGameRuntime } from "../game/runtime";
import type { GameRuntime } from "../game/bridge";
import { completeMission, isUnlocked, mergeProgress, MISSIONS, missionById, progressForMission, worldById } from "../game/catalog";
import type { GameResult, GameSnapshot, Mission, Point, TemporalPower } from "../game/types";
import { type Account, type Preferences, type Screen, type Sheet, type SyncState } from "../models/profile";
import { hasHiddenIntroVideo, hasHiddenStory, hideIntroVideo as persistHiddenIntroVideo, hideStory as persistHiddenStory, loadProfile, saveProfile } from "../services/storage";
import { api } from "../services/api";
import { playSound, playVoice, setAudioPreferences, stopVoice, unlockAudio } from "../services/audio";
import i18n from "../i18n";
import { campaignMetrics } from "../models/campaignMetrics";
import { useGameInput } from "./useGameInput";
import { vibrateOnDamage } from "../services/haptics";
import { createTemporalCycle, rewindTemporalCycle, updateTemporalCycle } from "../models/temporalCycle";

export function useDinoPresenter() {
  const [profile, setProfile] = useState(loadProfile);
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const runtime = useRef<GameRuntime | null>(null);
  const [screen, setScreen] = useState<Screen>("boot");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [mission, setMission] = useState<Mission>(MISSIONS[0]);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [sync, setSync] = useState<SyncState>(profile.account ? "syncing" : "local");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [makerTest, setMakerTest] = useState(false);
  const [makerDraftMission, setMakerDraftMission] = useState<Mission | null>(null);
  const [story, setStory] = useState<{ id: string; worldId: number | null; targetMission: number | null; line: number } | null>(null);
  const shownStories = useRef(new Set<string>());
  const makerTestRef = useRef(false);
  makerTestRef.current = makerTest;
  const temporalCycleRef = useRef(profile.temporalCycle);
  const lastCycleCommit = useRef(0);
  const [syncRetry, setSyncRetry] = useState(0);
  const [loadedAccount, setLoadedAccount] = useState("");
  const latest = useRef({ screen, sheet });
  latest.current = { screen, sheet };
  const flushCycle = useCallback((persistImmediately = false) => {
    const temporalCycle = temporalCycleRef.current;
    profileRef.current = { ...profileRef.current, temporalCycle };
    setProfile((current) => current.temporalCycle.remaining === temporalCycle.remaining && current.temporalCycle.cycle === temporalCycle.cycle
      ? current : { ...current, temporalCycle });
    lastCycleCommit.current = performance.now();
    if (persistImmediately) setStorageError(!saveProfile(profileRef.current));
  }, []);
  const pause = useCallback(() => {
    if (latest.current.screen !== "playing" || latest.current.sheet) return;
    runtime.current?.pause(true);
    flushCycle(true);
    setSheet("pause");
  }, [flushCycle]);
  const input = useGameInput(runtime, screen === "playing" && sheet === null, pause);

  const attachRuntime = useCallback((host: HTMLElement) => {
    let lastSnapshot = 0;
    runtime.current = createGameRuntime(host, {
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onBootComplete() {
        queueMicrotask(() => runtime.current?.title());
        setScreen(hasHiddenIntroVideo() ? "title" : "introVideo");
      },
      onSnapshot(value) {
        const now = performance.now();
        if (!makerTestRef.current && value.globalRemaining !== null) {
          temporalCycleRef.current = updateTemporalCycle(temporalCycleRef.current, value.globalRemaining);
          if (now - lastCycleCommit.current >= 1000 || value.phase !== "playing") flushCycle();
        }
        if (now - lastSnapshot > 70 || value.phase !== "playing") {
          setSnapshot(value);
          lastSnapshot = now;
        }
      },
      onResult(value) {
        if (!makerTestRef.current) flushCycle(true);
        setResult(value);
        setSheet("result");
        if (value.won && !makerTestRef.current) setProfile((current) => ({ ...current, progress: completeMission(current.progress, value) }));
        if (profileRef.current.preferences.vibration && navigator.vibrate) navigator.vibrate(value.won ? [70, 60, 70] : 130);
      },
      onPlayerHurt() {
        if (profileRef.current.preferences.vibration) void vibrateOnDamage();
      },
      onBossEncounter(worldId) {
        const id = `boss-${worldId}`;
        if (makerTestRef.current || hasHiddenStory(id)) {
          runtime.current?.pause(false);
          return;
        }
        setStory({ id, worldId, targetMission: null, line: 0 });
        setSheet("story");
      }
    });
    return () => {
      if (!makerTestRef.current) flushCycle(true);
      runtime.current?.destroy();
      runtime.current = null;
    };
  }, [flushCycle]);

  useEffect(() => {
    setStorageError(!saveProfile(profile));
  }, [profile]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${profile.preferences.fontSize * 16}px`;
    document.documentElement.style.setProperty("--button-scale", String(profile.preferences.buttonScale));
    document.documentElement.lang = profile.preferences.language;
    void i18n.changeLanguage(profile.preferences.language);
    document.title = `${i18n.t("app.title")}: ${i18n.t("app.subtitle")}`;
    setAudioPreferences(profile.preferences);
  }, [profile.preferences]);

  useEffect(() => {
    if (story) playVoice();
    return stopVoice;
  }, [story?.id, story?.line]);

  useEffect(() => {
    const visibility = () => { if (document.hidden) pause(); };
    const blur = () => pause();
    const pageHide = () => flushCycle(true);
    const online = () => setSyncRetry((value) => value + 1);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", blur);
    window.addEventListener("online", online);
    window.addEventListener("pagehide", pageHide);
    let remove: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) void NativeApp.addListener("appStateChange", (state) => {
      if (!state.isActive) pause();
    }).then((listener) => { remove = () => { void listener.remove(); }; });
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", blur);
      window.removeEventListener("online", online);
      window.removeEventListener("pagehide", pageHide);
      remove?.();
    };
  }, [pause, flushCycle]);

  useEffect(() => {
    const account = profile.account;
    if (!account) { setSync("local"); setLoadedAccount(""); return; }
    let alive = true;
    setSync("syncing");
    void api.progress(account.token).then((remote) => {
      if (!alive || profileRef.current.account?.token !== account.token) return;
      setProfile((current) => ({ ...current, progress: mergeProgress(current.progress, remote) }));
      setLoadedAccount(account.token);
    }).catch(() => {
      if (alive && profileRef.current.account?.token === account.token) setSync("offline");
    });
    return () => { alive = false; };
  }, [profile.account?.token, syncRetry]);

  useEffect(() => {
    const account = profile.account;
    if (!account || loadedAccount !== account.token || busy) return;
    let alive = true;
    const timer = setTimeout(() => {
      setSync("syncing");
      void api.sync(account.token, profile.progress).then((remote) => {
        if (!alive || profileRef.current.account?.token !== account.token) return;
        setProfile((current) => {
          const progress = mergeProgress(current.progress, remote);
          return JSON.stringify(progress) === JSON.stringify(current.progress) ? current : { ...current, progress };
        });
        setSync("synced");
      }).catch(() => {
        if (alive && profileRef.current.account?.token === account.token) setSync("offline");
      });
    }, 900);
    return () => { alive = false; clearTimeout(timer); };
  }, [profile.progress, profile.account?.token, loadedAccount, syncRetry, busy]);

  const preferences = (change: Partial<Preferences>) => {
    setProfile((current) => ({ ...current, preferences: { ...current.preferences, ...change } }));
  };
  const launchMission = (id: number) => {
    if (!makerTestRef.current) flushCycle(true);
    if (temporalCycleRef.current.remaining <= 0) {
      setMessage("cycle.expired");
      return;
    }
    const next = missionById(id);
    const current = profileRef.current;
    if (!next || !isUnlocked(current.progress, id, current.preferences.difficulty)) return;
    input.release();
    setMission(next);
    setSnapshot(null);
    setSheet(null);
    setResult(null);
    setMakerTest(false);
    makerTestRef.current = false;
    setMakerDraftMission(null);
    setScreen("playing");
    void unlockAudio().catch(() => undefined);
    runtime.current?.start(next, current.preferences.difficulty, temporalCycleRef.current.remaining);
    (document.activeElement as HTMLElement | null)?.blur();
  };
  const start = (id: number) => {
    if (temporalCycleRef.current.remaining <= 0) {
      setMessage("cycle.expired");
      return;
    }
    const next = missionById(id);
    const current = profileRef.current;
    if (!next || !isUnlocked(current.progress, id, current.preferences.difficulty)) return;
    const storyId = `world-${next.world}`;
    if (!next.boss && !makerTestRef.current && !shownStories.current.has(storyId) && !hasHiddenStory(storyId)) {
      setStory({ id: storyId, worldId: next.world, targetMission: id, line: 0 });
      setSheet("story");
      void unlockAudio().catch(() => undefined);
      return;
    }
    launchMission(id);
  };
  const advanceStory = (neverAgain = false) => {
    if (!story) return;
    if (neverAgain) persistHiddenStory(story.id);
    const lineCount = story.worldId === null ? 7 : 3;
    if (story.line + 1 < lineCount) {
      setStory((current) => current ? { ...current, line: current.line + 1 } : null);
      return;
    }
    shownStories.current.add(story.id);
    setStory(null);
    if (story.worldId === null) {
      menu();
      return;
    }
    setSheet(null);
    if (story.targetMission !== null) launchMission(story.targetMission);
    else runtime.current?.pause(false);
  };
  const skipStory = () => {
    if (!story) return;
    shownStories.current.add(story.id);
    setStory(null);
    if (story.worldId === null) {
      menu();
      return;
    }
    setSheet(null);
    if (story.targetMission !== null) launchMission(story.targetMission);
    else runtime.current?.pause(false);
  };
  const testMakerMission = (draftMission: Mission, startAt?: Point) => {
    if (!makerTestRef.current) flushCycle(true);
    input.release();
    const testMission = startAt ? { ...draftMission, playerStart: { ...startAt } } : draftMission;
    setMission(testMission);
    setSnapshot(null);
    setResult(null);
    setMakerTest(true);
    makerTestRef.current = true;
    setMakerDraftMission(draftMission);
    setSheet(null);
    setScreen("playing");
    void unlockAudio().catch(() => undefined);
    runtime.current?.start(testMission, profileRef.current.preferences.difficulty);
    (document.activeElement as HTMLElement | null)?.blur();
  };
  const addMakerCheckpoint = () => runtime.current?.addCheckpointAtPlayer() ?? null;
  const jumpMakerCheckpoint = () => runtime.current?.jumpToNextCheckpoint() ?? false;
  const returnToMaker = () => {
    if (!makerTest) return;
    input.release();
    runtime.current?.menu(mission.world);
    setMakerTest(false);
    setScreen("menu");
    setResult(null);
    setSheet("maker");
  };
  const nextMission = MISSIONS.find((entry) => isUnlocked(profile.progress, entry.id, profile.preferences.difficulty) && !progressForMission(profile.progress, entry.id)?.[profile.preferences.difficulty]?.stars) || MISSIONS[MISSIONS.length - 1];
  const menu = () => {
    if (!makerTestRef.current) flushCycle(true);
    input.release();
    setMakerTest(false);
    makerTestRef.current = false;
    setMakerDraftMission(null);
    setScreen("menu");
    setSheet(null);
    runtime.current?.menu(worldById(nextMission.world)?.id || 1);
  };
  const rewindCycle = () => {
    if (temporalCycleRef.current.remaining > 0 || makerTestRef.current) return;
    input.release();
    runtime.current?.menu(worldById(nextMission.world)?.id || 1);
    temporalCycleRef.current = rewindTemporalCycle(temporalCycleRef.current);
    flushCycle(true);
    setSnapshot(null);
    setResult(null);
    setMessage("");
    setSheet(null);
    setScreen("menu");
  };
  const enter = () => {
    void unlockAudio().then(() => playSound("roar")).catch(() => undefined);
    if (hasHiddenStory("global") || shownStories.current.has("global")) {
      menu();
      return;
    }
    setStory({ id: "global", worldId: null, targetMission: null, line: 0 });
    setSheet("story");
  };
  const finishIntroVideo = () => setScreen((current) => current === "introVideo" ? "introVideoTransition" : current);
  const completeIntroTransition = () => setScreen((current) => current === "introVideoTransition" ? "title" : current);
  const hideIntroVideo = () => {
    persistHiddenIntroVideo();
    finishIntroVideo();
  };
  const openSheet = (value: Sheet) => { setMessage(""); setSheet(value); };
  const closeSheet = () => {
    if (sheet === "story") { advanceStory(); return; }
    if (busy || sheet === "delete") { if (!busy) setSheet("profile"); return; }
    if (screen === "playing" && sheet === "result") { menu(); return; }
    if (sheet === "maker") setMakerDraftMission(null);
    if (screen === "playing") runtime.current?.pause(false);
    setSheet(null);
  };
  const accountAction = async (action: () => Promise<Account>) => {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const account = await action();
      setProfile((current) => ({ ...current, account }));
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      setMessage(code === "ALIAS_ALREADY_EXISTS" ? "error.taken" : code === "TOKEN_INVALID" ? "error.token" : "error.generic");
    } finally { setBusy(false); }
  };
  const register = (alias: string) => {
    const clean = alias.trim();
    if (!/^[A-Za-z0-9_.-]{3,20}$/.test(clean)) { setMessage("error.alias"); return; }
    void accountAction(async () => {
      if (!await api.available(clean)) throw new Error("ALIAS_ALREADY_EXISTS");
      return api.register(clean);
    });
  };
  const restore = (token: string) => {
    if (!/^[a-f0-9]{64}$/.test(token.trim())) { setMessage("error.token"); return; }
    void accountAction(() => api.restore(token.trim()));
  };
  const backup = () => {
    if (!profile.account) return;
    const blob = new Blob([profile.account.token], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `dino-rewind-${profile.account.alias}.txt`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const checkpoint = () => {
    if (!runtime.current?.resumeCheckpoint()) return;
    setSheet(null);
    setResult(null);
  };
  const selectPower = (requested?: TemporalPower) => {
    const powers = mission.powers ?? [mission.power];
    const current = snapshot?.power ?? mission.power;
    const next = requested ?? powers[(powers.indexOf(current) + 1) % powers.length];
    if (!powers.includes(next)) return;
    runtime.current?.command({ type: "selectPower", value: next });
  };
  const deleteAccount = async () => {
    if (busy) return;
    setBusy(true);
    setMessage("");
    const account = profileRef.current.account;
    try {
      if (account) await api.delete(account.token);
      temporalCycleRef.current = createTemporalCycle();
      setProfile((current) => ({ ...current, account: null, progress: {}, temporalCycle: temporalCycleRef.current }));
      setSheet("profile");
      setMessage(account ? "profile.deleted" : "profile.cleared");
    } catch { setMessage("error.generic"); }
    finally { setBusy(false); }
  };

  return {
    profile, screen, sheet, mission, snapshot, result, sync, busy, message, storageError, nextMission, makerTest, makerDraftMission, story,
    temporalCycle: profile.temporalCycle,
    metrics: campaignMetrics(profile.progress, profile.preferences.difficulty),
    input, attachRuntime, preferences, start, menu, enter, finishIntroVideo, completeIntroTransition, hideIntroVideo, pause, openSheet, closeSheet,
    register, restore, backup, deleteAccount, checkpoint, selectPower, testMakerMission, addMakerCheckpoint, jumpMakerCheckpoint, returnToMaker, advanceStory, skipStory, rewindCycle,
    retrySync: () => setSyncRetry((value) => value + 1)
  };
}

export type DinoPresenter = ReturnType<typeof useDinoPresenter>;
