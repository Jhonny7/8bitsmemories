import { createContext, useContext, type ReactNode } from "react";
import { useDinoPresenter, type DinoPresenter } from "../presenters/useDinoPresenter";

const GameContext = createContext<DinoPresenter | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const presenter = useDinoPresenter();
  return <GameContext.Provider value={presenter}>{children}</GameContext.Provider>;
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) throw new Error("GAME_CONTEXT_MISSING");
  return context;
}
