import { useCallback, useEffect, useRef, useState } from "react";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { App as NativeApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { BIRDS, SCENARIOS, createMatch, stepMatch, applyInput, snapshot as takeSnapshot, type MatchSnapshot, type MatchState, type PlayerInput, type UpgradeStat } from "../../../shared";
import type { GameRuntime } from "../game/bridge";
import { mountGame } from "../game/runtime";
import { type FoundMatch, type OfficialResult, type PlayerProfile, type Preferences, type Ranking, type RankingQuery, type Session, type Sheet } from "../models/domain";
import { api } from "../services/api";
import { anonymousUuid, clearSession, loadCredential, loadPreferences, loadSession, save, saveCredential, type RecoveryCredential } from "../services/storage";
import { birdSound, configureAudio, playSound, setAmbience, startAppAudio, unlockAudio } from "../services/audio";
import { MultiplayerService } from "../services/multiplayer";
import { campaignBirds, campaignLevel, campaignRewards, campaignWorlds, loadCampaign, saveCampaign } from "../services/campaign";
import { initializeNative, setGameMode } from "../services/native";
import { showVerifiedRewardedAd, supportsRewardedAds } from "../services/rewardedAds";
import i18n from "../i18n";

const DEFAULT_RANKING: RankingQuery = { kind: "rating", period: "all", scenarioId: "", birdId: "", page: 1 };

export function usePlopPresenter() {
  const [preferences, setPreferences] = useState(loadPreferences);
  const [session, setSession] = useState<Session | null>(loadSession);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [campaign, setCampaign] = useState(loadCampaign);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [screen, setScreen] = useState<"menu" | "game">("menu");
  const [mode, setMode] = useState<"practice" | "online">("practice");
  const [selectedBird, setSelectedBird] = useState(BIRDS[0].id);
  const [selectedWorld, setSelectedWorld] = useState(SCENARIOS[0].id);
  const [state, setState] = useState<MatchSnapshot | null>(null);
  const [result, setResult] = useState<OfficialResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [connection, setConnection] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [storageError, setStorageError] = useState(false);
  const [paused, setPaused] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [queueStatus, setQueueStatus] = useState("");
  const [aliasDraft, setAliasDraft] = useState("");
  const [aliasStatus, setAliasStatus] = useState<"idle" | "invalid" | "checking" | "available" | "taken" | "error">("idle");
  const [restoreToken, setRestoreToken] = useState("");
  const [rankingQuery, setRankingQuery] = useState<RankingQuery>(DEFAULT_RANKING);
  const [ranking, setRanking] = useState<Ranking | null>(null);
  const [rankingLoading, setRankingLoading] = useState(false);
  const [rankingError, setRankingError] = useState(false);
  const [rewardConfig, setRewardConfig] = useState<{ mode: "test" | "admob" | "unavailable"; available: boolean; adUnitId?: string }>({ mode: "unavailable", available: false });
  const [rewardStat, setRewardStat] = useState<UpgradeStat>("flap");
  const sessionRef = useRef(session);
  const preferencesRef = useRef(preferences);
  const stateRef = useRef(state);
  const modeRef = useRef(mode);
  const screenRef = useRef(screen);
  const sheetRef = useRef(sheet);
  const pausedRef = useRef(paused);
  const multiplayer = useRef(new MultiplayerService());
  const practice = useRef<MatchState | null>(null);
  const runtime = useRef<GameRuntime | null>(null);
  const sequence = useRef(0);
  const lastEvent = useRef(0);
  const campaignAwardedSeed = useRef<number | null>(null);
  const localId = useRef(session?.player.id || "practice");
  const busyRef = useRef(false);
  const previousSecond = useRef<number | null>(null);
  const lastMove = useRef({ value: 0, sentAt: 0 });
  const settingsLoaded = useRef<string | null>(null);
  sessionRef.current = session;
  preferencesRef.current = preferences;
  stateRef.current = state;
  modeRef.current = mode;
  screenRef.current = screen;
  sheetRef.current = sheet;
  pausedRef.current = paused;

  const fail = useCallback((cause: unknown) => {
    const code = cause instanceof Error ? cause.message : "REQUEST_FAILED";
    setMessage(`errors.${code}`);
  }, []);

  const run = useCallback(async <T,>(action: () => Promise<T>): Promise<T | null> => {
    if (busyRef.current) return null;
    busyRef.current = true;
    setBusy(true);
    setMessage("");
    try {
      return await action();
    } catch (cause) {
      fail(cause);
      return null;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [fail]);

  const acceptSession = useCallback((next: Session) => {
    setSession(next);
    setStorageError(!save("session", next));
  }, []);

  const refreshProfile = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return;
    let next: PlayerProfile;
    try {
      next = await api.profile(current.token);
    } catch (cause) {
      const credential = loadCredential();
      const alias = current.player.alias || current.player.username;
      if (!(cause instanceof Error) || cause.message !== "TOKEN_INVALID" || !credential || credential.alias.toLowerCase() !== alias?.toLowerCase()) throw cause;
      const renewed = await api.anonymous(credential.uuid, credential.alias, preferencesRef.current.language);
      if (sessionRef.current?.token !== current.token) return;
      acceptSession(renewed);
      setProfile(await api.profile(renewed.token));
      return;
    }
    if (sessionRef.current?.token !== current.token) return;
    setProfile(next);
    if (settingsLoaded.current !== next.id) {
      settingsLoaded.current = next.id;
      setPreferences((existing) => ({ ...existing, ...next.settings }));
    }
  }, [acceptSession]);

  const applySnapshot = useCallback((next: MatchSnapshot) => {
    setState(next);
    runtime.current?.setSnapshot(next, localId.current);
    for (const event of next.events) {
      if (event.id <= lastEvent.current) continue;
      if (event.playerId === localId.current) {
        const sound = { flap: "flap", eat: "food", ready: "full", plop: "plop", hit: "impact", miss: "npc", stun: "npc", start: "tick", finish: "unlock" }[event.type];
        playSound(sound);
        if (event.type === "hit" && preferencesRef.current.vibration) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
        if (event.type === "hit" && next.players.find((player) => player.id === localId.current)?.combo === 3) playSound("combo");
      }
      lastEvent.current = event.id;
    }
    const second = next.phase === "countdown" ? Math.ceil(-next.timeMs / 1000) : Math.ceil(next.remainingMs / 1000);
    if (previousSecond.current !== second && (second <= 5 || next.phase === "countdown")) playSound("tick");
    previousSecond.current = second;
  }, []);

  const begin = useCallback((next: MatchSnapshot, nextMode: "practice" | "online", playerId: string) => {
    localId.current = playerId;
    lastEvent.current = 0;
    lastMove.current = { value: 0, sentAt: 0 };
    sequence.current = next.players.find((player) => player.id === playerId)?.lastSeq || 0;
    previousSecond.current = null;
    setMode(nextMode);
    setResult(null);
    setPaused(false);
    setSheet(null);
    setScreen("game");
    setMessage("");
    applySnapshot(next);
    void setGameMode(true);
    (document.activeElement as HTMLElement | null)?.blur();
    void unlockAudio().then(() => birdSound(next.players.find((player) => player.id === playerId)?.birdId || "pigeon"));
    setAmbience(next.scenarioId);
  }, [applySnapshot]);

  useEffect(() => {
    void initializeNative();
    const online = () => setOffline(false);
    const offlineListener = () => setOffline(true);
    window.addEventListener("online", online);
    window.addEventListener("offline", offlineListener);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offlineListener);
      runtime.current?.destroy();
    };
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--font-scale", String(preferences.fontSize));
    document.documentElement.lang = preferences.language;
    document.title = i18n.t("app.title");
    void i18n.changeLanguage(preferences.language).then(() => { document.title = i18n.t("app.title"); });
    configureAudio(preferences);
    if (!save("preferences", preferences)) setStorageError(true);
  }, [preferences]);

  useEffect(() => {
    if (!session || settingsLoaded.current !== session.player.id) return;
    const timer = window.setTimeout(() => {
      void api.settings(session.token, preferences).catch(() => setMessage("errors.SETTINGS_SYNC_FAILED"));
    }, 700);
    return () => clearTimeout(timer);
  }, [preferences, session]);

  useEffect(() => {
    if (!session) return;
    let active = true;
    void refreshProfile().catch((cause) => { if (active) fail(cause); });
    void api.rewardConfig(session.token).then((config) => { if (active) setRewardConfig(config); }).catch(() => undefined);
    multiplayer.current.connect(session.token, {
      onConnection: setConnection,
      onFound: (found: FoundMatch) => {
        practice.current = null;
        begin(found.snapshot, "online", found.playerId);
      },
      onSnapshot: applySnapshot,
      onResult: (official) => {
        setResult(official);
        setSheet("results");
        void refreshProfile().catch(() => undefined);
        playSound("unlock");
      },
      onRoom: setRoomCode,
      onQueue: setQueueStatus,
      onError: (code) => fail(new Error(code))
    });
    return () => {
      active = false;
      multiplayer.current.disconnect();
      setConnection(false);
    };
  }, [session?.token, applySnapshot, begin, fail, refreshProfile]);

  useEffect(() => {
    const alias = aliasDraft.trim();
    if (!alias) { setAliasStatus("idle"); return; }
    if (!/^[A-Za-z0-9_.-]{3,20}$/.test(alias)) { setAliasStatus("invalid"); return; }
    setAliasStatus("checking");
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void api.available(alias, controller.signal).then((response) => setAliasStatus(!response.valid ? "invalid" : response.available ? "available" : "taken")).catch(() => {
        if (!controller.signal.aborted) setAliasStatus("error");
      });
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [aliasDraft]);

  useEffect(() => {
    if (sheet !== "ranking") return;
    let active = true;
    setRankingLoading(true);
    setRankingError(false);
    void api.ranking(rankingQuery, session?.token).then((response) => { if (active) setRanking(response); }).catch(() => { if (active) setRankingError(true); }).finally(() => { if (active) setRankingLoading(false); });
    return () => { active = false; };
  }, [rankingQuery, sheet, session?.token]);

  useEffect(() => {
    if (screen !== "game" || mode !== "practice") return;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - previous;
      previous = now;
      if (!practice.current || pausedRef.current) return;
      stepMatch(practice.current, Math.min(60000, elapsed));
      const next = takeSnapshot(practice.current);
      applySnapshot(next);
      if (next.phase === "finished") {
        if (campaignAwardedSeed.current !== next.seed) {
          campaignAwardedSeed.current = next.seed;
          const hits = next.players.find((player) => player.id === localId.current)?.hits ?? 0;
          const updated = campaignRewards(loadCampaign(), hits);
          setCampaign(updated);
          if (!saveCampaign(updated)) setStorageError(true);
        }
        setSheet("results");
        practice.current = null;
      }
    }, 20);
    return () => clearInterval(timer);
  }, [screen, mode, applySnapshot]);

  const input = useCallback((action: PlayerInput["action"], value?: number) => {
    if (screenRef.current !== "game" || stateRef.current?.phase !== "playing") return;
    if ((sheetRef.current || pausedRef.current) && !(action === "move" && value === 0)) return;
    if (action === "move") {
      const nextValue = Math.max(-1, Math.min(1, value || 0));
      const now = performance.now();
      if (nextValue === 0 && lastMove.current.value === 0) return;
      if (nextValue !== 0 && (now - lastMove.current.sentAt < 100 || Math.abs(nextValue - lastMove.current.value) < 0.08)) return;
      lastMove.current = { value: nextValue, sentAt: now };
      value = nextValue;
    }
    const seq = ++sequence.current;
    if (modeRef.current === "practice" && practice.current) applyInput(practice.current, localId.current, { seq, action, value });
    else multiplayer.current.input(seq, action, value);
  }, []);

  const vibrateControl = useCallback(() => {
    if (preferencesRef.current.vibration) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
  }, []);

  const activateAudio = useCallback(() => {
    void startAppAudio().catch(() => undefined);
  }, []);

  const pause = useCallback(() => {
    if (screenRef.current !== "game" || stateRef.current?.phase === "finished") return;
    input("move", 0);
    setSheet("pause");
    if (modeRef.current === "practice") setPaused(true);
  }, [input]);

  useEffect(() => {
    const directions = new Set<string>();
    const direction = () => Number(directions.has("ArrowRight") || directions.has("KeyD")) - Number(directions.has("ArrowLeft") || directions.has("KeyA"));
    const keydown = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).matches("input,textarea,select")) return;
      if (event.code === "Escape") { pause(); return; }
      if (["ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(event.code)) {
        if (screenRef.current !== "game") return;
        event.preventDefault();
        if (!event.repeat) { directions.add(event.code); input("move", direction()); }
        return;
      }
      if (!["Space", "KeyX", "KeyE"].includes(event.code)) return;
      if (screenRef.current !== "game") return;
      event.preventDefault();
      if (!event.repeat) input(event.code === "Space" ? "flap" : event.code === "KeyE" ? "eat" : "plop");
    };
    const keyup = (event: KeyboardEvent) => {
      if (!directions.delete(event.code)) return;
      input("move", direction());
    };
    const release = () => { directions.clear(); input("move", 0); };
    const appState = (event: Event) => {
      const active = (event as CustomEvent<{ isActive: boolean }>).detail?.isActive;
      if (!active) release();
      if (!active && modeRef.current === "practice") pause();
    };
    const visibility = () => { if (document.hidden) { release(); if (modeRef.current === "practice") pause(); } };
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", release);
    window.addEventListener("plop:app-state", appState);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", release);
      window.removeEventListener("plop:app-state", appState);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [input, pause]);

  const attachCanvas = useCallback((host: HTMLDivElement | null) => {
    if (!host) {
      runtime.current?.destroy();
      runtime.current = null;
      return;
    }
    runtime.current?.destroy();
    runtime.current = mountGame(host, { onError: (code) => fail(new Error(code)) });
    if (stateRef.current) runtime.current.setSnapshot(stateRef.current, localId.current);
  }, [fail]);

  const startPractice = () => {
    const playerId = session?.player.id || "practice";
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    practice.current = createMatch(seed, selectedWorld, [{ id: playerId, alias: profile?.alias || i18n.t("common.you"), birdId: selectedBird, upgrades: profile?.upgrades[selectedBird] || {} }]);
    begin(takeSnapshot(practice.current), "practice", playerId);
  };

  const openSheet = (next: Sheet) => {
    setMessage("");
    setSheet(next);
    void unlockAudio().then(() => playSound("menu"));
  };

  const closeSheet = () => {
    if (busy) return;
    if (sheet === "delete") { setSheet("profile"); return; }
    if (sheet === "reward") { setSheet("upgrades"); return; }
    if (sheet === "results") { menu(); return; }
    setPaused(false);
    setSheet(null);
  };

  const menu = () => {
    if (mode === "online" && state?.phase !== "finished" && screen === "game") void multiplayer.current.request("match:leave").catch(fail);
    practice.current = null;
    setScreen("menu");
    setPaused(false);
    setState(null);
    setResult(null);
    setSheet(null);
    setAmbience(null);
    void setGameMode(false);
  };

  const startOnline = async () => {
    if (!session) { openSheet("profile"); return; }
    if (sheet !== "online") { openSheet("online"); return; }
    setQueueStatus("searching");
    setSheet("queue");
    const accepted = await run(() => multiplayer.current.request("queue:join", { birdId: selectedBird, scenarioId: selectedWorld }));
    if (accepted === null && screenRef.current !== "game") setSheet(null);
  };

  const cancelQueue = async () => {
    const accepted = await run(() => multiplayer.current.request("queue:leave"));
    if (accepted !== null) { setSheet(null); setQueueStatus(""); }
  };

  const createRoom = async () => {
    if (!session) { openSheet("profile"); return; }
    const response = await run(() => multiplayer.current.request<{ code: string }>("room:create", { birdId: selectedBird, scenarioId: selectedWorld }));
    if (response?.code) setRoomCode(response.code);
  };

  const joinRoom = async () => {
    if (!session) { openSheet("profile"); return; }
    await run(() => multiplayer.current.request("room:join", { code: joinCode.trim().toUpperCase(), birdId: selectedBird }));
  };

  const register = async () => {
    if (aliasStatus !== "available") return;
    const uuid = anonymousUuid();
    const alias = aliasDraft.trim();
    const next = await run(() => api.anonymous(uuid, alias, preferences.language));
    if (next) {
      if (!saveCredential({ uuid, alias })) setStorageError(true);
      acceptSession(next);
      setMessage("profile.connected");
    }
  };

  const restore = async () => {
    const token = restoreToken.trim();
    if (token.startsWith("{")) {
      const restored = await run(async () => {
        let credential: RecoveryCredential;
        try { credential = JSON.parse(token) as RecoveryCredential; } catch { throw new Error("TOKEN_INVALID"); }
        if (!credential || !/^[a-f0-9-]{36}$/i.test(credential.uuid) || !/^[A-Za-z0-9_.-]{3,20}$/.test(credential.alias)) throw new Error("TOKEN_INVALID");
        const next = await api.anonymous(credential.uuid, credential.alias, preferences.language);
        if (!saveCredential(credential)) setStorageError(true);
        return next;
      });
      if (restored) { acceptSession(restored); setRestoreToken(""); setMessage("profile.connected"); }
      return;
    }
    if (!/^[A-Za-z0-9._-]{32,4096}$/.test(token)) { setMessage("errors.TOKEN_INVALID"); return; }
    const player = await run(() => api.me(token));
    if (player) { acceptSession({ player, token }); setRestoreToken(""); setMessage("profile.connected"); }
  };

  const backup = () => {
    if (!session) return;
    const credential = loadCredential();
    const alias = session.player.alias || session.player.username;
    const matched = credential?.alias.toLowerCase() === alias?.toLowerCase();
    const content = matched ? JSON.stringify(credential, null, 2) : session.token;
    if (Capacitor.isNativePlatform()) {
      if (!navigator.clipboard) { setMessage("errors.BACKUP_FAILED"); return; }
      void navigator.clipboard.writeText(content).then(() => setMessage("profile.backupCopied")).catch(() => setMessage("errors.BACKUP_FAILED"));
      return;
    }
    const url = URL.createObjectURL(new Blob([content], { type: matched ? "application/json" : "text/plain" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = matched ? "flappy-plop-account.json" : "flappy-plop-session.txt";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const deleteAccount = async () => {
    if (!session) return;
    const deleted = await run(() => api.remove(session.token));
    if (deleted?.deleted) {
      clearSession();
      setSession(null);
      setProfile(null);
      setSelectedBird(BIRDS[0].id);
      setSelectedWorld(SCENARIOS[0].id);
      settingsLoaded.current = null;
      setSheet("profile");
      setMessage("profile.deleted");
    }
  };

  const rematch = async () => {
    if (mode === "practice") { startPractice(); return; }
    const accepted = await run(() => multiplayer.current.request("match:rematch"));
    if (accepted !== null) setMessage("results.rematchWaiting");
  };

  const requestReward = (stat: UpgradeStat) => {
    setRewardStat(stat);
    openSheet("reward");
  };

  const completeTestReward = async () => {
    if (!session || rewardConfig.mode !== "test" || !rewardConfig.available) return;
    const next = await run(async () => {
      const intent = await api.rewardIntent(session.token, selectedBird, rewardStat);
      const id = intent.id || intent.intentId;
      if (!id) throw new Error("REWARD_UNAVAILABLE");
      return api.rewardTest(session.token, id);
    });
    if (next) {
      setProfile(next);
      setSheet("upgrades");
      setMessage("upgrades.completed");
      playSound("unlock");
    }
  };

  const watchReward = async () => {
    if (!session || screen === "game" || rewardConfig.mode !== "admob" || !supportsRewardedAds()) return;
    const next = await run(async () => {
      const birdId = selectedBird;
      const stat = rewardStat;
      const previousLevel = profile?.upgrades[birdId]?.[stat] || 0;
      const intent = await api.rewardIntent(session.token, birdId, stat);
      if (!intent.id || !intent.adUnitId) throw new Error("REWARD_UNAVAILABLE");
      await showVerifiedRewardedAd(intent.adUnitId, session.player.id, intent.id);
      setMessage("upgrades.verifying");
      for (let attempt = 0; attempt < 30; attempt += 1) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 1000));
        const updated = await api.profile(session.token);
        if ((updated.upgrades[birdId]?.[stat] || 0) > previousLevel) return updated;
      }
      setMessage("upgrades.pending");
      return null;
    });
    if (next) {
      setProfile(next);
      setSheet("upgrades");
      setMessage("upgrades.completed");
      playSound("unlock");
    }
  };

  const selectBird = (id: string) => {
    if (id !== BIRDS[0].id && !profile?.unlockedBirds.includes(id) && !campaignBirds(campaign).includes(id)) return;
    setSelectedBird(id);
    void unlockAudio().then(() => birdSound(id));
  };

  const selectWorld = (id: string) => {
    if (id !== SCENARIOS[0].id && !profile?.unlockedScenarios.includes(id) && !campaignWorlds(campaign).includes(id)) return;
    setSelectedWorld(id);
    playSound("menu");
  };

  useEffect(() => {
    const back = () => {
      if (busyRef.current) return;
      if (sheetRef.current === "queue") { void cancelQueue(); return; }
      if (sheetRef.current) { closeSheet(); return; }
      if (screenRef.current === "game") { pause(); return; }
      if (Capacitor.isNativePlatform()) void NativeApp.exitApp();
    };
    window.addEventListener("plop:back", back);
    return () => window.removeEventListener("plop:back", back);
  });

  return {
    preferences, session, profile, campaign, campaignLevel: campaignLevel(campaign), campaignBirds: campaignBirds(campaign), campaignWorlds: campaignWorlds(campaign), sheet, screen, mode, selectedBird, selectedWorld, state, result, busy, message, connection, offline, storageError, paused,
    roomCode, joinCode, queueStatus, aliasDraft, aliasStatus, restoreToken, rankingQuery, ranking, rankingLoading, rankingError, rewardConfig, rewardStat,
    localPlayer: state?.players.find((player) => player.id === localId.current),
    rivalPlayer: state?.players.find((player) => player.id !== localId.current),
    localPlayerId: localId.current,
    attachCanvas, input, vibrateControl, activateAudio, pause, startPractice, startOnline, openSheet, closeSheet, menu, cancelQueue, createRoom, joinRoom, register, restore, backup, deleteAccount,
    rematch, requestReward, completeTestReward, watchReward, selectBird, selectWorld,
    canWatchReward: supportsRewardedAds() && screen !== "game",
    nativePlatform: Capacitor.isNativePlatform(),
    setJoinCode, setAliasDraft, setRestoreToken,
    changePreferences: (change: Partial<Preferences>) => setPreferences((current) => ({ ...current, ...change })),
    changeRanking: (change: Partial<RankingQuery>) => setRankingQuery((current) => ({ ...current, ...change, page: change.page ?? 1 })),
    retryRanking: () => setRankingQuery((current) => ({ ...current })),
    retryProfile: () => void run(refreshProfile),
    copyRoom: () => void navigator.clipboard?.writeText(roomCode).catch(() => setMessage("errors.COPY_FAILED"))
  };
}

export type PlopPresenter = ReturnType<typeof usePlopPresenter>;
