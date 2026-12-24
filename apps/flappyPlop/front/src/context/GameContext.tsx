import { createContext, useContext } from "react";
import type { PlopPresenter } from "../presenters/usePlopPresenter";

export const GameContext = createContext<PlopPresenter | null>(null);

export function useGame(): PlopPresenter {
  const game = useContext(GameContext);
  if (!game) throw new Error("GAME_CONTEXT_MISSING");
  return game;
}
