import { Icon } from "common-lib";

export function GameIcon({ name }: { name: string }) {
  return <span className="game-icon" aria-hidden="true"><Icon name={name} type="outlined" /></span>;
}
