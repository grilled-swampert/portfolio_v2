// Boots Phaser and resolves with the city API once the scene is up.
import { CONFIG } from "../config.js";
import { CityScene } from "./scenes/CityScene.js";

export function createGame(model, parent) {
  const Phaser = window.Phaser;
  if (!Phaser) return Promise.reject(new Error("Phaser failed to load"));
  return new Promise((resolve, reject) => {
    try {
      const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent,
        backgroundColor: CONFIG.COLORS.background,
        pixelArt: true,
        roundPixels: true,
        antialias: false,
        banner: false,
        disableContextMenu: true,
        scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth, height: parent.clientHeight },
        // the camera controller handles pointers itself; Phaser's input stays off
        input: { keyboard: false, mouse: false, touch: false, gamepad: false },
        render: { powerPreference: "high-performance" },
        fps: { min: 20, target: 60 },
      });
      game.scene.add("city", CityScene, true, { model, onReady: resolve });
      // Follow the container's size directly: more reliable than Phaser's own polling
      // (device rotation, fullscreen, the text view overlay). Never resize to zero.
      const fit = () => {
        const w = parent.clientWidth;
        const h = parent.clientHeight;
        if (w > 0 && h > 0 && (w !== game.scale.width || h !== game.scale.height)) game.scale.resize(w, h);
      };
      if (window.ResizeObserver) new ResizeObserver(fit).observe(parent);
      window.addEventListener("resize", fit);
    } catch (err) {
      reject(err);
    }
  });
}
