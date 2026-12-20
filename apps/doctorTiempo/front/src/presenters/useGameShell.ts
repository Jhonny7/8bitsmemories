import { useCallback, useEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import { createGame } from "../game/createGame";
import type { ClosureNotice, ErrandOffer } from "../models/game";
import { gameBridge } from "../services/gameBridge";

export function useGameShell() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [closure, setClosure] = useState<ClosureNotice | null>(null);
  const [errand, setErrand] = useState<ErrandOffer | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const game = createGame(containerRef.current);
    gameRef.current = game;

    return () => {
      gameRef.current = null;
      game.destroy(true);
    };
  }, []);

  useEffect(() => {
    const unsubscribers = [
      gameBridge.on("openSettings", () => setSettingsOpen(true)),
      gameBridge.on("openAlbum", () => setAlbumOpen(true)),
      gameBridge.on("openClosure", (notice) => setClosure(notice)),
      gameBridge.on("openErrand", (offer) => setErrand(offer)),
    ];

    return () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
    };
  }, []);

  const notifyOverlayClosed = useCallback(() => {
    gameBridge.emit("overlayClosed");
  }, []);

  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
    notifyOverlayClosed();
  }, [notifyOverlayClosed]);

  const closeAlbum = useCallback(() => {
    setAlbumOpen(false);
    notifyOverlayClosed();
  }, [notifyOverlayClosed]);

  const closeClosure = useCallback(() => {
    setClosure(null);
    notifyOverlayClosed();
  }, [notifyOverlayClosed]);

  const decideErrand = useCallback((accepted: boolean) => {
    if (!errand) return;
    const decision = errand.onDecision;
    setErrand(null);
    decision(accepted);
    notifyOverlayClosed();
  }, [errand, notifyOverlayClosed]);

  const closeErrand = useCallback(() => {
    if (errand) {
      const decision = errand.onDecision;
      setErrand(null);
      decision(false);
    }
    notifyOverlayClosed();
  }, [errand, notifyOverlayClosed]);

  return {
    containerRef,
    settingsOpen,
    albumOpen,
    closure,
    errand,
    closeSettings,
    closeAlbum,
    closeClosure,
    decideErrand,
    closeErrand,
  };
}
