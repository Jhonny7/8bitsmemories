import { useEffect, useState } from "react";
import { useGame } from "../context/GameContext";
import { enemySpeciesForWorld, MISSIONS, validateMissionCatalog } from "../game/catalog";
import { decorationKindsForWorld, surfacesForWorld, supportsClouds } from "../game/environment";
import type { Enemy, Mission, Platform, Point, Surface, Vine } from "../game/types";
import {
  builderBounds, builderPoint, canDeleteBuilderItem, createMissionDraft, deleteBuilderItem,
  loadMissionDrafts, minimumBuilderWidth, moveBuilderItem, placeBuilderItem, resizeBuilderItem,
  saveMissionDraft, snapBuilderPoint, snapBuilderTargetPoint, type BuilderBrush, type BuilderSelection, type MissionDraft,
} from "../models/missionMaker";

function initialBrush(world: number): BuilderBrush {
  return {
    tool: "select", platformKind: "oneWay", surface: world <= 5 ? "rock" : "wood", widthTiles: 4,
    enemySpecies: enemySpeciesForWorld(world)[0] ?? "", enemyKind: world <= 5 ? "swimmer" : "walker",
    chargeDirection: 1, projectile: "", decorationKind: decorationKindsForWorld(world)[0],
  };
}

export function useMakerPresenter() {
  const game = useGame();
  const [missionId, setMissionId] = useState(game.makerDraftMission?.id ?? game.nextMission.id);
  const [draft, setDraft] = useState<MissionDraft | null>(null);
  const [brush, setBrush] = useState(() => initialBrush(missionId));
  const [selected, setSelected] = useState<BuilderSelection | null>(null);
  const [cameraX, setCameraX] = useState(0);
  const [snap, setSnap] = useState(true);
  const [past, setPast] = useState<Mission[]>([]);
  const [future, setFuture] = useState<Mission[]>([]);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  const [placementError, setPlacementError] = useState(false);

  useEffect(() => {
    const live = game.makerDraftMission?.id === missionId ? { missionId, mission: structuredClone(game.makerDraftMission), updatedAt: Date.now() } : null;
    const stored = live ?? loadMissionDrafts().find((entry) => entry.missionId === missionId);
    setDraft(stored ?? createMissionDraft(missionId));
    setBrush(initialBrush(missionId));
    setSelected(null);
    setPast([]);
    setFuture([]);
    setCameraX(0);
    setSaved(Boolean(stored));
    setError(false);
    setPlacementError(false);
  }, [game.makerDraftMission, missionId]);

  useEffect(() => {
    if (!draft || saved) return;
    const timer = window.setTimeout(() => {
      const success = saveMissionDraft(draft);
      setSaved(success);
      setError(!success);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [draft, saved]);

  const mission = draft?.mission ?? null;
  const commit = (next: Mission) => {
    if (!draft || next === draft.mission) return;
    setPast((items) => [...items.slice(-29), draft.mission]);
    setFuture([]);
    setDraft({ ...draft, mission: next, updatedAt: Date.now() });
    setSaved(false);
    setError(false);
  };
  const update = (change: Partial<Mission>) => mission && commit({ ...mission, ...change });
  const place = (point: Point) => {
    if (!mission) return;
    const result = placeBuilderItem(mission, brush, snapBuilderPoint(point, snap));
    setPlacementError(result.mission === mission);
    commit(result.mission);
    setSelected(result.selected);
  };
  const move = (target: BuilderSelection, point: Point) => {
    if (mission) commit(moveBuilderItem(mission, target, snapBuilderTargetPoint(mission, target, point, snap)));
  };
  const moveExact = (target: BuilderSelection, point: Point) => {
    if (mission) commit(moveBuilderItem(mission, target, point));
  };
  const resize = (target: BuilderSelection, width: number, height: number) => {
    if (mission) commit(resizeBuilderItem(mission, target, Math.round(width), Math.round(height)));
  };
  const remove = () => {
    if (!mission || !selected || !canDeleteBuilderItem(mission, selected)) return;
    commit(deleteBuilderItem(mission, selected));
    setSelected(null);
  };
  const undo = () => {
    if (!draft || !past.length) return;
    setFuture((items) => [draft.mission, ...items]);
    setDraft({ ...draft, mission: past[past.length - 1], updatedAt: Date.now() });
    setPast((items) => items.slice(0, -1));
    setSelected(null);
    setSaved(false);
  };
  const redo = () => {
    if (!draft || !future.length) return;
    setPast((items) => [...items, draft.mission]);
    setDraft({ ...draft, mission: future[0], updatedAt: Date.now() });
    setFuture((items) => items.slice(1));
    setSelected(null);
    setSaved(false);
  };
  const save = () => {
    if (!draft) return;
    const success = saveMissionDraft(draft);
    setSaved(success);
    setError(!success);
  };
  const selectMission = (id: number) => {
    if (draft && !saved && !saveMissionDraft(draft)) {
      setError(true);
      return;
    }
    setMissionId(id);
  };
  const exportDraft = () => {
    if (!mission) return;
    const blob = new Blob([JSON.stringify(mission, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `dino-rewind-mission-${String(missionId).padStart(2, "0")}.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const test = (startAt?: Point) => {
    if (!mission) return;
    const candidates = [...MISSIONS];
    candidates[missionId - 1] = mission;
    if (validateMissionCatalog(candidates).length) {
      setError(true);
      return;
    }
    game.testMakerMission(mission, startAt);
  };
  const testFromSelectedCheckpoint = () => {
    if (!mission || selected?.type !== "checkpoint") return;
    test(mission.checkpoints[selected.index]);
  };
  const bounds = mission && selected ? builderBounds(mission, selected) : null;
  const selectedPoint = mission && selected ? builderPoint(mission, selected) : null;
  const setEnemyKind = (kind: Enemy["kind"]) => {
    if (!mission || selected?.type !== "enemy") return;
    update({ enemies: mission.enemies.map((enemy, index) => {
      if (index !== selected.index) return enemy;
      const { chargeDirection: _chargeDirection, ...plain } = enemy;
      return { ...plain, kind, ...(kind === "charger" ? { chargeDirection: enemy.chargeDirection ?? brush.chargeDirection } : {}) };
    }) });
  };
  const setEnemyChargeDirection = (chargeDirection: -1 | 1) => {
    if (!mission || selected?.type !== "enemy") return;
    update({ enemies: mission.enemies.map((enemy, index) => index === selected.index && enemy.kind === "charger" ? { ...enemy, chargeDirection } : enemy) });
  };
  const setEnemyProjectile = (projectile: BuilderBrush["projectile"]) => {
    if (!mission || selected?.type !== "enemy") return;
    update({ enemies: mission.enemies.map((enemy, index) => {
      if (index !== selected.index) return enemy;
      if (!projectile) {
        const { attack: _attack, ...withoutAttack } = enemy;
        return withoutAttack;
      }
      return { ...enemy, attack: { projectile, period: enemy.attack?.period ?? 4, speed: enemy.attack?.speed ?? 90 } };
    }) });
  };
  const setPlatformKind = (kind: Platform["kind"]) => {
    if (!mission || selected?.type !== "platform") return;
    if (kind === "cloud" && !supportsClouds(mission.world)) return;
    update({ platforms: mission.platforms.map((platform, index) => {
      if (index !== selected.index) return platform;
      const { motion: _motion, delay: _delay, ...plain } = platform;
      return { ...plain, kind, ...(kind === "moving" ? { motion: { axis: "x" as const, distance: 24, period: 4, phase: 0 } } : {}), ...(kind === "crumble" ? { delay: 1.1 } : {}) };
    }) });
  };
  const setPlatformSurface = (surface: Surface) => {
    if (!mission || selected?.type !== "platform") return;
    if (!surfacesForWorld(mission.world).includes(surface)) return;
    update({ platforms: mission.platforms.map((platform, index) => index === selected.index ? { ...platform, surface } : platform) });
  };
  const setVine = (change: Partial<Pick<Vine, "amplitude" | "period">>) => {
    if (!mission || selected?.type !== "vine") return;
    update({ vines: (mission.vines ?? []).map((vine, index) => {
      if (index !== selected.index) return vine;
      return {
        ...vine,
        amplitude: Math.max(0, Math.min(change.amplitude ?? vine.amplitude, 100, vine.length * 0.8, vine.x - 12, mission.width - vine.x - 12)),
        period: Math.max(1, Math.min(20, change.period ?? vine.period)),
      };
    }) });
  };
  return {
    mission, missionId, selectMission, brush, setBrush, selected, setSelected, cameraX,
    setCameraX: (x: number) => setCameraX(Math.max(0, Math.min((mission?.width ?? 480) - 480, x))),
    snap, setSnap, saved, error, placementError, place, move, moveExact, resize, remove, update, undo, redo,
    canUndo: past.length > 0, canRedo: future.length > 0, save, exportDraft, test, testFromSelectedCheckpoint,
    bounds, selectedPoint, canRemove: Boolean(mission && selected && canDeleteBuilderItem(mission, selected)),
    minimumWidth: mission ? minimumBuilderWidth(mission) : 1500,
    setEnemyKind, setEnemyChargeDirection, setEnemyProjectile, setPlatformKind, setPlatformSurface, setVine,
  };
}
