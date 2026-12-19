import { Icon } from "common-lib";

export function GameIcon({ name }: { name: string }) {
  return <span aria-hidden="true" className="game-icon"><Icon name={name} type="outlined" /></span>;
}
