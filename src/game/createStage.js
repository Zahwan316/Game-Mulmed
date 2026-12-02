import Phaser from "phaser";
import { StageScene } from "./StageScene.js";

export function createStage(parent) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth || 960,
    height: parent.clientHeight || 600,
    backgroundColor: "#0a2421",
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      roundPixels: true,
    },
    audio: {
      noAudio: true,
    },
    scene: [StageScene],
  });
}
