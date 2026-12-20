import { AlbumDrawer } from "./AlbumDrawer";
import { ClosureDrawer } from "./ClosureDrawer";
import { ErrandDrawer } from "./ErrandDrawer";
import { SettingsDrawer } from "./SettingsDrawer";
import { useGameShell } from "../presenters/useGameShell";

export function GameShellView() {
  const shell = useGameShell();

  return (
    <div className="game-shell">
      <div ref={shell.containerRef} className="game-canvas" />
      <SettingsDrawer open={shell.settingsOpen} onClose={shell.closeSettings} />
      <AlbumDrawer open={shell.albumOpen} onClose={shell.closeAlbum} />
      <ClosureDrawer worldId={shell.closure?.worldId ?? null} onClose={shell.closeClosure} />
      <ErrandDrawer
        offer={shell.errand}
        onAccept={() => shell.decideErrand(true)}
        onDecline={() => shell.decideErrand(false)}
        onClose={shell.closeErrand}
      />
    </div>
  );
}
