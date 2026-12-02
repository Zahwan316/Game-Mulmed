import Phaser from "phaser";
import { bus } from "../lib/bus.js";
import { WIRE_COLORS } from "../data/wire.js";

const COLORS = {
  ink: "#1d2a26",
  paper: "#f4e9d6",
  cream: "#efe0c6",
  teal: "#164b44",
  tealDeep: "#0d332f",
  tealSoft: "#2d665e",
  orange: "#e0662d",
  orangeDeep: "#b84b1f",
  amber: "#f2b441",
  wood: "#9e6339",
  woodLight: "#bf7f4d",
  woodDark: "#714426",
  dark: "#0a2421",
  green: "#2f9e62",
  red: "#c44634",
  blue: "#2e6fb3",
  brown: "#7a4b2a",
};

const ART = {
  raka: {
    skin: 0xd4a171,
    skinShade: 0xb97e4d,
    hair: 0x241c17,
    shirt: 0xf0e1c5,
    vest: 0x246b5e,
    accent: 0xe0662d,
    glasses: false,
    hairStyle: "short",
    collar: "vest",
  },
  sari: {
    skin: 0xd9b087,
    skinShade: 0xba8b61,
    hair: 0x241f1b,
    shirt: 0xf4dcc0,
    vest: 0xa94d41,
    accent: 0xf2b441,
    glasses: true,
    hairStyle: "bun",
    collar: "blouse",
  },
  kevin: {
    skin: 0xe0b289,
    skinShade: 0xbe8d61,
    hair: 0x3a2418,
    shirt: 0x1f2a26,
    vest: 0xd77a2f,
    accent: 0xf2b441,
    glasses: false,
    hairStyle: "messy",
    collar: "hoodie",
  },
  hendra: {
    skin: 0x9c6b47,
    skinShade: 0x7a4d30,
    hair: 0x211c19,
    shirt: 0xa8b4ae,
    vest: 0x36534f,
    accent: 0xe0662d,
    glasses: true,
    hairStyle: "short",
    collar: "shirt",
  },
};

const hex = (value) =>
  typeof value === "number" ? value : Phaser.Display.Color.HexStringToColor(value).color;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export class StageScene extends Phaser.Scene {
  constructor() {
    super("Stage");
    this.state = {
      mode: "menu",
      speaker: null,
      emotion: "neutral",
      chapterTitle: "",
      workbench: null,
      tester: null,
      reducedMotion: false,
      stripProgress: 0,
    };
    this.crimpPulse = 0;
    this.effectTween = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(COLORS.dark);
    this.scale.on("resize", this.render, this);
    this.unsubSet = bus.on("stage:set", (patch) => {
      this.state = { ...this.state, ...patch };
      if (typeof this.state.stripProgress !== "number") this.state.stripProgress = 0;
      this.render();
    });
    this.unsubEffect = bus.on("stage:effect", (effect) => this.playEffect(effect));
    this.events.once("shutdown", () => {
      this.scale.off("resize", this.render, this);
      this.unsubSet?.();
      this.unsubEffect?.();
    });
    this.render();
    bus.emit("stage:ready");
  }

  playEffect(effect) {
    if (!effect || this.state.reducedMotion) {
      this.render();
      return;
    }

    if (effect.type === "strip") {
      this.effectTween?.stop();
      const start = this.state.stripProgress ?? 0;
      const target = { value: start };
      this.effectTween = this.tweens.add({
        targets: target,
        value: 1,
        duration: 650,
        ease: "Sine.easeInOut",
        onUpdate: () => {
          this.state.stripProgress = target.value;
          this.render();
        },
      });
      return;
    }

    if (effect.type === "crimp") {
      this.effectTween?.stop();
      const target = { value: 0 };
      this.effectTween = this.tweens.add({
        targets: target,
        value: 1,
        duration: 520,
        ease: "Quad.easeOut",
        yoyo: true,
        onUpdate: () => {
          this.crimpPulse = target.value;
          this.render();
        },
        onComplete: () => {
          this.crimpPulse = 0;
          this.render();
        },
      });
      return;
    }

    if (effect.type === "flash") {
      this.cameras.main.flash(160, 242, 180, 65, false);
    }
  }

  render() {
    if (!this.sys?.isActive()) return;
    this.children.removeAll(true);
    const width = Math.max(320, this.scale.width);
    const height = Math.max(240, this.scale.height);
    this.drawBackground(width, height);

    if (this.state.mode === "story" || this.state.mode === "quiz" || this.state.mode === "result") {
      this.drawPortrait(width, height, this.state.speaker ?? "raka", this.state.emotion ?? "neutral");
    } else if (this.state.mode === "workbench") {
      this.drawWorkbench(width, height);
    } else if (this.state.mode === "map") {
      this.drawWorkOrders(width, height);
    } else {
      this.drawMenuStill(width, height);
    }
  }

  drawBackground(width, height) {
    const g = this.add.graphics();
    const benchY = height * 0.66;

    g.fillStyle(hex(COLORS.tealDeep), 1);
    g.fillRect(0, 0, width, height);

    g.fillStyle(hex(COLORS.teal), 1);
    g.fillRect(0, 0, width, benchY);

    g.fillStyle(hex("#103a35"), 1);
    g.fillRect(0, height * 0.1, width, height * 0.04);
    g.fillRect(0, height * 0.5, width, height * 0.03);

    g.fillStyle(hex(COLORS.dark), 0.22);
    g.fillRect(0, 0, width * 0.035, benchY);
    g.fillRect(width * 0.965, 0, width * 0.035, benchY);

    g.fillStyle(hex(COLORS.wood), 1);
    g.fillRect(0, benchY, width, height - benchY);
    g.fillStyle(hex(COLORS.woodLight), 1);
    g.fillRect(0, benchY, width, Math.max(8, height * 0.02));
    g.fillStyle(hex(COLORS.woodDark), 0.4);
    g.fillRect(0, height - height * 0.05, width, height * 0.05);

    g.lineStyle(2, hex(COLORS.woodDark), 0.28);
    const grainY = [0.72, 0.78, 0.85, 0.92];
    grainY.forEach((ratio, index) => {
      const y = height * ratio;
      g.beginPath();
      g.moveTo(width * 0.04, y);
      g.lineTo(width * (0.25 + index * 0.03), y - 4);
      g.lineTo(width * 0.52, y + 3);
      g.lineTo(width * 0.76, y - 2);
      g.lineTo(width * 0.96, y + 5);
      g.strokePath();
    });

    g.fillStyle(hex(COLORS.cream), 0.06);
    g.fillCircle(width * 0.84, height * 0.1, width * 0.22);

    this.drawShelf(g, width, height);
    this.drawWallPoster(g, width, height);
    this.drawWallSign(width, height);

    if (this.state.mode === "menu" || this.state.mode === "map") {
      this.drawBenchProps(g, width, height);
    }
  }

  drawShelf(g, width, height) {
    const x = width * 0.035;
    const y = height * 0.18;
    const shelfWidth = width * 0.22;
    const shelfHeight = height * 0.045;

    g.fillStyle(hex(COLORS.dark), 0.5);
    g.fillRoundedRect(x, y, shelfWidth, shelfHeight, 4);
    g.fillStyle(hex(COLORS.orangeDeep), 0.9);
    g.fillRect(x + 6, y + shelfHeight + 4, shelfWidth - 12, 3);

    const spoolColors = [COLORS.orange, COLORS.blue, COLORS.green, COLORS.amber];
    spoolColors.forEach((color, index) => {
      const cx = x + 18 + index * 26;
      const cy = y + shelfHeight + 16;
      g.fillStyle(hex(COLORS.dark), 0.55);
      g.fillCircle(cx + 2, cy + 3, 10);
      g.fillStyle(hex(color), 1);
      g.fillCircle(cx, cy, 9);
      g.fillStyle(hex(COLORS.dark), 0.55);
      g.fillCircle(cx, cy, 3);
    });

    g.fillStyle(hex(COLORS.cream), 0.8);
    g.fillRoundedRect(x + shelfWidth - 38, y - 14, 24, 17, 3);
    g.lineStyle(1, hex(COLORS.dark), 0.35);
    g.strokeRoundedRect(x + shelfWidth - 38, y - 14, 24, 17, 3);
    g.lineBetween(x + shelfWidth - 34, y - 9, x + shelfWidth - 18, y - 9);
  }

  drawWallPoster(g, width, height) {
    const x = width * 0.755;
    const y = height * 0.08;
    const w = width * 0.19;
    const h = height * 0.28;

    g.fillStyle(hex(COLORS.dark), 0.35);
    g.fillRoundedRect(x + 4, y + 5, w, h, 4);
    g.fillStyle(hex(COLORS.paper), 0.93);
    g.fillRoundedRect(x, y, w, h, 4);
    g.lineStyle(2, hex(COLORS.dark), 0.22);
    g.strokeRoundedRect(x, y, w, h, 4);

    const colors = [COLORS.orange, COLORS.orange, COLORS.green, COLORS.blue, COLORS.blue, COLORS.green, COLORS.brown, COLORS.brown];
    colors.forEach((color, index) => {
      const px = x + 12 + (index % 4) * 18;
      const py = y + 18 + Math.floor(index / 4) * 16;
      g.fillStyle(hex(color), 0.9);
      g.fillCircle(px, py, 4);
    });

    this.add
      .text(x + 12, y + h - 25, "T568B", {
        fontFamily: "IBM Plex Mono, monospace",
        fontSize: `${clamp(width * 0.016, 10, 16)}px`,
        color: COLORS.ink,
      })
      .setAlpha(0.8);
  }

  drawWallSign(width, height) {
    const g = this.add.graphics();
    const x = width * 0.37;
    const y = height * 0.055;
    const w = width * 0.26;
    const h = height * 0.075;
    g.fillStyle(hex(COLORS.dark), 0.42);
    g.fillRoundedRect(x, y, w, h, 4);
    g.lineStyle(2, hex(COLORS.amber), 0.7);
    g.strokeRoundedRect(x, y, w, h, 4);
    this.add
      .text(x + w / 2, y + h / 2, "NETCRIMP WORKSHOP", {
        fontFamily: "Fraunces Variable, Fraunces, Georgia, serif",
        fontSize: `${clamp(width * 0.018, 10, 20)}px`,
        color: COLORS.cream,
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setAlpha(0.9);
  }

  drawBenchProps(g, width, height) {
    const baseY = height * 0.83;

    g.fillStyle(hex(COLORS.orangeDeep), 1);
    g.fillRoundedRect(width * 0.08, baseY, width * 0.22, height * 0.075, 12);
    g.fillStyle(hex(COLORS.dark), 0.9);
    g.fillCircle(width * 0.3, baseY + height * 0.038, width * 0.055);
    g.fillStyle(hex(COLORS.orange), 1);
    g.fillCircle(width * 0.3, baseY + height * 0.038, width * 0.045);
    g.fillStyle(hex(COLORS.dark), 0.8);
    g.fillCircle(width * 0.3, baseY + height * 0.038, width * 0.012);

    g.fillStyle(hex(COLORS.dark), 0.55);
    g.fillRoundedRect(width * 0.4, baseY + height * 0.012, width * 0.11, height * 0.055, 4);
    g.fillStyle(hex(COLORS.paper), 1);
    g.fillRoundedRect(width * 0.405, baseY + height * 0.017, width * 0.1, height * 0.043, 3);
    g.lineStyle(2, hex(COLORS.dark), 0.2);
    for (let index = 0; index < 4; index += 1) {
      g.lineBetween(
        width * 0.42,
        baseY + height * (0.026 + index * 0.007),
        width * 0.49,
        baseY + height * (0.026 + index * 0.007),
      );
    }

    g.fillStyle(hex(COLORS.cream), 1);
    g.fillRoundedRect(width * 0.62, baseY + height * 0.004, width * 0.2, height * 0.074, 8);
    g.lineStyle(2, hex(COLORS.dark), 0.28);
    g.strokeRoundedRect(width * 0.62, baseY + height * 0.004, width * 0.2, height * 0.074, 8);
    g.fillStyle(hex(COLORS.orange), 1);
    g.fillCircle(width * 0.65, baseY + height * 0.04, width * 0.012);
    g.fillStyle(hex(COLORS.green), 1);
    g.fillCircle(width * 0.69, baseY + height * 0.04, width * 0.012);
    g.fillStyle(hex(COLORS.blue), 1);
    g.fillCircle(width * 0.73, baseY + height * 0.04, width * 0.012);
    this.add
      .text(width * 0.78, baseY + height * 0.042, "UTP", {
        fontFamily: "IBM Plex Mono, monospace",
        fontSize: `${clamp(width * 0.015, 9, 14)}px`,
        color: COLORS.ink,
      })
      .setOrigin(0.5)
      .setAlpha(0.7);
  }

  drawMenuStill(width, height) {
    const g = this.add.graphics();
    const cx = width * 0.54;
    const cy = height * 0.54;

    g.fillStyle(hex(COLORS.dark), 0.35);
    g.fillEllipse(cx, cy + height * 0.08, width * 0.34, height * 0.08);
    g.fillStyle(hex(COLORS.orangeDeep), 1);
    g.fillRoundedRect(cx - width * 0.16, cy - height * 0.18, width * 0.32, height * 0.36, height * 0.05);
    g.fillStyle(hex(COLORS.dark), 1);
    g.fillCircle(cx, cy, height * 0.13);
    g.fillStyle(hex(COLORS.orange), 1);
    g.fillCircle(cx, cy, height * 0.105);
    g.fillStyle(hex(COLORS.dark), 0.8);
    g.fillCircle(cx, cy, height * 0.033);
    g.lineStyle(4, hex(COLORS.cream), 0.75);
    g.beginPath();
    g.arc(cx, cy, height * 0.16, -0.6, 1.5, false);
    g.strokePath();

    this.add
      .text(cx, cy + height * 0.25, "UTP · RJ45", {
        fontFamily: "IBM Plex Mono, monospace",
        fontSize: `${clamp(width * 0.018, 10, 18)}px`,
        color: COLORS.cream,
      })
      .setOrigin(0.5)
      .setAlpha(0.72);
  }

  drawWorkOrders(width, height) {
    const g = this.add.graphics();
    const x = width * 0.51;
    const y = height * 0.18;
    const w = width * 0.37;
    const h = height * 0.5;

    g.fillStyle(hex(COLORS.dark), 0.28);
    g.fillRoundedRect(x + 6, y + 8, w, h, 6);
    g.fillStyle(hex(COLORS.cream), 1);
    g.fillRoundedRect(x, y, w, h, 6);
    g.lineStyle(2, hex(COLORS.dark), 0.25);
    g.strokeRoundedRect(x, y, w, h, 6);

    g.fillStyle(hex(COLORS.orange), 0.9);
    g.fillRect(x + w * 0.18, y - 6, w * 0.28, 14);
    g.fillStyle(hex(COLORS.amber), 0.85);
    g.fillRect(x + w * 0.55, y - 5, w * 0.19, 12);

    this.add
      .text(x + 18, y + 24, "ORDER HARI INI", {
        fontFamily: "IBM Plex Mono, monospace",
        fontSize: `${clamp(width * 0.017, 10, 16)}px`,
        color: COLORS.ink,
      })
      .setAlpha(0.75);

    [0, 1, 2].forEach((index) => {
      const rowY = y + 58 + index * 42;
      g.fillStyle(hex(COLORS.teal), index === 0 ? 0.9 : 0.18);
      g.fillRoundedRect(x + 18, rowY, w - 36, 28, 3);
      g.fillStyle(hex(index === 0 ? COLORS.orange : COLORS.dark), index === 0 ? 1 : 0.3);
      g.fillCircle(x + 34, rowY + 14, 5);
      g.lineStyle(2, hex(index === 0 ? COLORS.cream : COLORS.dark), index === 0 ? 0.8 : 0.25);
      g.lineBetween(x + 50, rowY + 11, x + w * 0.6, rowY + 11);
      g.lineBetween(x + 50, rowY + 18, x + w * 0.45, rowY + 18);
    });

    g.fillStyle(hex(COLORS.orange), 1);
    g.fillCircle(x + w - 30, y + h - 28, 10);
    g.lineStyle(2, hex(COLORS.cream), 0.9);
    g.lineBetween(x + w - 35, y + h - 28, x + w - 25, y + h - 28);
    g.lineBetween(x + w - 30, y + h - 33, x + w - 30, y + h - 23);
  }

  drawPortrait(width, height, id, emotion) {
    const art = ART[id] ?? ART.raka;
    const g = this.add.graphics();
    const cx = width * 0.52;
    const baseY = height * 0.98;
    const ph = height * 0.8;
    const headX = cx;
    const headY = baseY - ph * 0.58;
    const headRx = ph * 0.155;
    const headRy = ph * 0.195;

    g.fillStyle(hex(COLORS.cream), 0.08);
    g.fillEllipse(cx, height * 0.55, width * 0.42, height * 0.72);

    g.fillStyle(hex(COLORS.dark), 0.28);
    g.fillEllipse(cx, baseY - ph * 0.01, ph * 0.62, ph * 0.09);

    g.fillStyle(art.vest, 1);
    g.fillRoundedRect(cx - ph * 0.29, baseY - ph * 0.35, ph * 0.58, ph * 0.38, ph * 0.08);
    g.fillStyle(art.shirt, 1);
    g.fillRoundedRect(cx - ph * 0.17, baseY - ph * 0.37, ph * 0.34, ph * 0.2, ph * 0.04);
    g.fillStyle(art.accent, 1);
    g.fillRect(cx - ph * 0.02, baseY - ph * 0.37, ph * 0.04, ph * 0.3);

    g.fillStyle(art.skin, 1);
    g.fillRoundedRect(cx - ph * 0.055, baseY - ph * 0.52, ph * 0.11, ph * 0.17, ph * 0.035);

    g.fillStyle(art.skinShade, 0.55);
    g.fillEllipse(cx - ph * 0.015, baseY - ph * 0.39, ph * 0.22, ph * 0.07);

    this.drawHairBack(g, art, headX, headY, headRx, headRy, ph);
    g.fillStyle(art.skin, 1);
    g.fillEllipse(headX, headY, headRx * 2, headRy * 2);
    g.fillStyle(art.skin, 1);
    g.fillCircle(headX - headRx * 0.98, headY + headRy * 0.05, headRx * 0.19);
    g.fillCircle(headX + headRx * 0.98, headY + headRy * 0.05, headRx * 0.19);

    g.fillStyle(art.skinShade, 0.28);
    g.fillEllipse(headX, headY + headRy * 0.82, headRx * 1.1, headRy * 0.18);

    this.drawHairFront(g, art, headX, headY, headRx, headRy, ph);
    this.drawFace(g, art, headX, headY, headRx, headRy, emotion);

    if (id === "raka") {
      g.fillStyle(hex(COLORS.amber), 1);
      g.fillRect(cx + ph * 0.19, baseY - ph * 0.33, ph * 0.035, ph * 0.26);
    }
    if (id === "hendra") {
      g.fillStyle(hex(COLORS.cream), 1);
      g.fillRoundedRect(cx - ph * 0.12, baseY - ph * 0.31, ph * 0.24, ph * 0.09, 3);
      g.fillStyle(hex(COLORS.teal), 1);
      g.fillRect(cx - ph * 0.105, baseY - ph * 0.29, ph * 0.21, ph * 0.012);
    }
  }

  drawHairBack(g, art, x, y, rx, ry, ph) {
    g.fillStyle(art.hair, 1);
    if (art.hairStyle === "bun") {
      g.fillCircle(x + rx * 0.42, y - ry * 1.15, rx * 0.52);
      g.fillEllipse(x, y - ry * 0.15, rx * 2.25, ry * 1.6);
    } else if (art.hairStyle === "messy") {
      g.fillEllipse(x, y - ry * 0.28, rx * 2.2, ry * 1.55);
      g.fillTriangle(
        x - rx * 1.1,
        y - ry * 0.55,
        x - rx * 0.65,
        y - ry * 1.55,
        x - rx * 0.2,
        y - ry * 0.65,
      );
      g.fillTriangle(
        x + rx * 0.15,
        y - ry * 0.7,
        x + rx * 0.65,
        y - ry * 1.62,
        x + rx * 1.05,
        y - ry * 0.45,
      );
    } else {
      g.fillEllipse(x, y - ry * 0.2, rx * 2.18, ry * 1.55);
    }
  }

  drawHairFront(g, art, x, y, rx, ry, ph) {
    g.fillStyle(art.hair, 1);
    if (art.hairStyle === "messy") {
      g.fillTriangle(x - rx, y - ry * 0.55, x, y - ry * 1.05, x + rx * 0.1, y - ry * 0.35);
      g.fillTriangle(x - rx * 0.2, y - ry * 0.75, x + rx * 0.6, y - ry * 1.1, x + rx * 0.85, y - ry * 0.28);
    } else if (art.hairStyle === "bun") {
      g.fillEllipse(x - rx * 0.2, y - ry * 0.7, rx * 1.55, ry * 0.62);
    } else {
      g.fillEllipse(x - rx * 0.15, y - ry * 0.72, rx * 1.7, ry * 0.58);
    }
    g.fillStyle(art.skin, 1);
    g.fillEllipse(x + rx * 0.04, y - ry * 0.1, rx * 1.12, ry * 1.22);
  }

  drawFace(g, art, x, y, rx, ry, emotion) {
    const eyeY = y + ry * 0.06;
    const eyeOffset = rx * 0.42;
    const eyeRadius = rx * 0.115;
    const pupilRadius = eyeRadius * 0.48;
    const worried = emotion === "worried";
    const happy = emotion === "happy" || emotion === "smile";
    const serious = emotion === "serious";

    g.fillStyle(hex(COLORS.paper), 1);
    g.fillCircle(x - eyeOffset, eyeY, eyeRadius);
    g.fillCircle(x + eyeOffset, eyeY, eyeRadius);
    g.fillStyle(hex(COLORS.ink), 1);
    const pupilShift = worried ? -eyeRadius * 0.12 : 0;
    g.fillCircle(x - eyeOffset + pupilShift, eyeY + eyeRadius * 0.12, pupilRadius);
    g.fillCircle(x + eyeOffset + pupilShift, eyeY + eyeRadius * 0.12, pupilRadius);
    g.fillStyle(hex(COLORS.paper), 1);
    g.fillCircle(x - eyeOffset - pupilRadius * 0.3, eyeY + eyeRadius * 0.02, pupilRadius * 0.3);
    g.fillCircle(x + eyeOffset - pupilRadius * 0.3, eyeY + eyeRadius * 0.02, pupilRadius * 0.3);

    g.lineStyle(Math.max(2, rx * 0.04), hex(art.hair), 1);
    if (worried) {
      g.lineBetween(x - eyeOffset - eyeRadius * 0.8, eyeY - eyeRadius * 1.1, x - eyeOffset + eyeRadius * 0.8, eyeY - eyeRadius * 1.5);
      g.lineBetween(x + eyeOffset - eyeRadius * 0.8, eyeY - eyeRadius * 1.5, x + eyeOffset + eyeRadius * 0.8, eyeY - eyeRadius * 1.1);
    } else if (serious) {
      g.lineBetween(x - eyeOffset - eyeRadius * 0.8, eyeY - eyeRadius * 1.2, x - eyeOffset + eyeRadius * 0.8, eyeY - eyeRadius * 1.2);
      g.lineBetween(x + eyeOffset - eyeRadius * 0.8, eyeY - eyeRadius * 1.2, x + eyeOffset + eyeRadius * 0.8, eyeY - eyeRadius * 1.2);
    } else if (happy) {
      g.lineBetween(x - eyeOffset - eyeRadius * 0.8, eyeY - eyeRadius * 1.35, x - eyeOffset + eyeRadius * 0.8, eyeY - eyeRadius * 1.15);
      g.lineBetween(x + eyeOffset - eyeRadius * 0.8, eyeY - eyeRadius * 1.15, x + eyeOffset + eyeRadius * 0.8, eyeY - eyeRadius * 1.35);
    } else {
      g.lineBetween(x - eyeOffset - eyeRadius * 0.8, eyeY - eyeRadius * 1.25, x - eyeOffset + eyeRadius * 0.8, eyeY - eyeRadius * 1.25);
      g.lineBetween(x + eyeOffset - eyeRadius * 0.8, eyeY - eyeRadius * 1.25, x + eyeOffset + eyeRadius * 0.8, eyeY - eyeRadius * 1.25);
    }

    g.lineStyle(Math.max(2, rx * 0.04), hex(art.hair), 0.75);
    g.lineBetween(x, eyeY + eyeRadius * 0.25, x - rx * 0.08, eyeY + ry * 0.24);
    g.lineBetween(x - rx * 0.08, eyeY + ry * 0.24, x + rx * 0.03, eyeY + ry * 0.25);

    g.lineStyle(Math.max(2, rx * 0.05), hex(COLORS.ink), 1);
    const mouthY = y + ry * 0.52;
    const mouthR = rx * 0.38;
    if (happy) {
      g.beginPath();
      g.arc(x, mouthY - mouthR * 0.2, mouthR, 0.12, Math.PI - 0.12, false);
      g.strokePath();
    } else if (worried) {
      g.beginPath();
      g.arc(x, mouthY + mouthR * 0.7, mouthR, Math.PI + 0.2, Math.PI * 2 - 0.2, false);
      g.strokePath();
    } else if (serious) {
      g.lineBetween(x - mouthR * 0.55, mouthY, x + mouthR * 0.55, mouthY);
    } else {
      g.lineBetween(x - mouthR * 0.45, mouthY, x + mouthR * 0.45, mouthY);
    }

    if (art.glasses) {
      g.lineStyle(Math.max(2, rx * 0.035), hex(COLORS.dark), 0.9);
      g.strokeCircle(x - eyeOffset, eyeY, eyeRadius * 1.5);
      g.strokeCircle(x + eyeOffset, eyeY, eyeRadius * 1.5);
      g.lineBetween(x - eyeOffset + eyeRadius * 1.5, eyeY, x + eyeOffset - eyeRadius * 1.5, eyeY);
      g.lineBetween(x - eyeOffset - eyeRadius * 1.5, eyeY, x - eyeOffset - eyeRadius * 2.1, eyeY + eyeRadius * 0.25);
      g.lineBetween(x + eyeOffset + eyeRadius * 1.5, eyeY, x + eyeOffset + eyeRadius * 2.1, eyeY + eyeRadius * 0.25);
    }

    if (happy) {
      g.fillStyle(hex(COLORS.orange), 0.22);
      g.fillCircle(x - rx * 0.66, y + ry * 0.33, rx * 0.16);
      g.fillCircle(x + rx * 0.66, y + ry * 0.33, rx * 0.16);
    }

    if (worried) {
      g.fillStyle(hex(COLORS.blue), 0.8);
      g.fillEllipse(x + rx * 0.86, y - ry * 0.02, rx * 0.08, rx * 0.13);
    }
  }

  drawWorkbench(width, height) {
    const g = this.add.graphics();
    const wb = this.state.workbench;
    if (!wb) return;
    const stage = wb.stage ?? "select";
    const compact = width < 620;
    const pad = width * 0.055;
    const matX = pad;
    const matY = height * 0.16;
    const matW = width - pad * 2;
    const matH = height * 0.66;

    g.fillStyle(hex(COLORS.dark), 0.32);
    g.fillRoundedRect(matX + 6, matY + 8, matW, matH, 14);
    g.fillStyle(hex(COLORS.cream), 1);
    g.fillRoundedRect(matX, matY, matW, matH, 14);
    g.lineStyle(3, hex(COLORS.orange), 0.5);
    g.strokeRoundedRect(matX, matY, matW, matH, 14);
    g.lineStyle(1, hex(COLORS.dark), 0.14);
    for (let index = 1; index < 6; index += 1) {
      const y = matY + (matH / 6) * index;
      g.lineBetween(matX + 18, y, matX + matW - 18, y);
    }

    this.add
      .text(matX + 20, matY + 18, wb.label ?? "MEJA KERJA", {
        fontFamily: "IBM Plex Mono, monospace",
        fontSize: `${clamp(width * 0.017, 10, 16)}px`,
        color: COLORS.ink,
      })
      .setAlpha(0.7);

    if (stage === "select") {
      this.drawSelectStage(g, width, height, matX, matY, matW, matH, wb);
    } else if (stage === "strip") {
      this.drawStripStage(g, width, height, matX, matY, matW, matH, wb);
    } else if (stage === "test") {
      this.drawTestStage(g, width, height, matX, matY, matW, matH, wb);
    } else {
      this.drawCableStage(g, width, height, matX, matY, matW, matH, wb, stage);
    }

    this.drawStageTools(g, width, height, stage, compact);
  }

  drawSelectStage(g, width, height, x, y, w, h, wb) {
    const cx = x + w * 0.34;
    const cy = y + h * 0.55;
    const size = Math.min(w, h) * 0.25;

    g.fillStyle(hex(COLORS.tealDeep), 1);
    g.fillCircle(cx, cy, size);
    g.fillStyle(hex(COLORS.orange), 1);
    g.fillCircle(cx, cy, size * 0.72);
    g.fillStyle(hex(COLORS.tealDeep), 0.88);
    g.fillCircle(cx, cy, size * 0.2);
    g.lineStyle(3, hex(COLORS.cream), 0.6);
    g.beginPath();
    g.arc(cx, cy, size * 1.18, -0.65, 1.5, false);
    g.strokePath();

    const connectorX = x + w * 0.55;
    const connectorY = y + h * 0.43;
    const cw = w * 0.2;
    const ch = h * 0.16;
    g.fillStyle(hex(COLORS.paper), 1);
    g.fillRoundedRect(connectorX, connectorY, cw, ch, 5);
    g.lineStyle(3, hex(COLORS.ink), 0.5);
    g.strokeRoundedRect(connectorX, connectorY, cw, ch, 5);
    for (let index = 0; index < 8; index += 1) {
      g.fillStyle(hex(COLORS.amber), 0.85);
      g.fillRect(connectorX + 8 + index * ((cw - 16) / 8), connectorY - 5, (cw - 20) / 8, 5);
    }

    this.add
      .text(x + w * 0.72, y + h * 0.3, "Pilih tipe kabel dari panel", {
        fontFamily: "Fraunces Variable, Fraunces, Georgia, serif",
        fontSize: `${clamp(width * 0.024, 13, 26)}px`,
        color: COLORS.ink,
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setAlpha(0.72);

    this.add
      .text(cx, cy + size * 1.35, "UTP", {
        fontFamily: "IBM Plex Mono, monospace",
        fontSize: `${clamp(width * 0.02, 11, 18)}px`,
        color: COLORS.cream,
      })
      .setOrigin(0.5);
  }

  drawStripStage(g, width, height, x, y, w, h, wb) {
    const progress = clamp(wb.stripProgress ?? this.state.stripProgress ?? 0, 0, 1);
    const startX = x + w * 0.12;
    const endX = x + w * 0.88;
    const cableY = y + h * 0.5;
    const jacketHeight = h * 0.14;
    const jacketLength = endX - startX;

    g.fillStyle(hex(COLORS.dark), 0.25);
    g.fillRoundedRect(startX, cableY + jacketHeight * 0.65, jacketLength, jacketHeight * 0.5, 12);
    g.fillStyle(hex(COLORS.tealSoft), 1);
    g.fillRoundedRect(startX, cableY - jacketHeight / 2, jacketLength, jacketHeight, jacketHeight * 0.4);

    const exposed = progress * jacketLength * 0.92;
    if (progress > 0) {
      const wireX = startX + exposed;
      const wireWidth = endX - wireX;
      const wireHeight = jacketHeight * 0.62;
      const ids = wb.endA;
      ids.forEach((id, index) => {
        const gap = 2;
        const slotHeight = wireHeight / 8;
        const wireY = cableY - wireHeight / 2 + index * slotHeight;
        this.drawWireStrip(g, wireX, wireY + gap / 2, wireWidth, slotHeight - gap, id, 2);
      });
    }

    g.fillStyle(hex(COLORS.orange), 1);
    g.fillRoundedRect(startX - 5, cableY - jacketHeight * 0.65, 10, jacketHeight * 1.3, 4);
    g.fillStyle(hex(COLORS.dark), 0.7);
    g.fillRoundedRect(startX + jacketLength * progress - 10, cableY - jacketHeight * 0.95, 18, jacketHeight * 1.9, 5);

    this.add
      .text(x + w / 2, y + h * 0.22, "Kupas jaket kabel UTP", {
        fontFamily: "Fraunces Variable, Fraunces, Georgia, serif",
        fontSize: `${clamp(width * 0.026, 14, 28)}px`,
        color: COLORS.ink,
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(x + w / 2, y + h * 0.82, `${Math.round(progress * 100)}%`, {
        fontFamily: "IBM Plex Mono, monospace",
        fontSize: `${clamp(width * 0.024, 13, 24)}px`,
        color: progress >= 1 ? COLORS.green : COLORS.ink,
      })
      .setOrigin(0.5);
  }

  drawCableStage(g, width, height, x, y, w, h, wb, stage) {
    const isB = stage.endsWith("B");
    const order = isB ? wb.endB : wb.endA;
    const label = isB ? "UJUNG B" : "UJUNG A";
    const crimp = stage.startsWith("crimp");

    this.add
      .text(x + w / 2, y + h * 0.17, label, {
        fontFamily: "IBM Plex Mono, monospace",
        fontSize: `${clamp(width * 0.022, 12, 22)}px`,
        color: COLORS.ink,
      })
      .setOrigin(0.5)
      .setAlpha(0.7);

    const wireX = x + w * 0.17;
    const wireY = y + h * 0.3;
    const wireW = w * 0.63;
    const wireH = h * 0.43;
    const slotH = wireH / 8;

    g.fillStyle(hex(COLORS.dark), 0.14);
    g.fillRoundedRect(wireX - 10, wireY - 10, wireW + 20, wireH + 20, 8);

    order.forEach((id, index) => {
      const py = wireY + index * slotH;
      this.drawWireStrip(g, wireX, py + 2, wireW, slotH - 4, id, 2);
      this.add
        .text(wireX - 16, py + slotH / 2, String(index + 1), {
          fontFamily: "IBM Plex Mono, monospace",
          fontSize: `${clamp(width * 0.014, 8, 13)}px`,
          color: COLORS.ink,
        })
        .setOrigin(1, 0.5)
        .setAlpha(0.62);
    });

    const connectorX = wireX + wireW + 14;
    const connectorW = w * 0.14;
    const connectorY = wireY + h * 0.02;
    const connectorH = wireH - h * 0.04;
    const pressOffset = crimp ? Math.sin(this.crimpPulse * Math.PI) * -8 : 0;

    g.fillStyle(hex(COLORS.paper), 0.92);
    g.fillRoundedRect(connectorX + pressOffset, connectorY, connectorW, connectorH, 5);
    g.lineStyle(3, hex(COLORS.ink), 0.55);
    g.strokeRoundedRect(connectorX + pressOffset, connectorY, connectorW, connectorH, 5);
    for (let index = 0; index < 8; index += 1) {
      const lineY = connectorY + 8 + index * ((connectorH - 16) / 8);
      g.lineStyle(1, hex(COLORS.amber), 0.8);
      g.lineBetween(connectorX + 5 + pressOffset, lineY, connectorX + connectorW - 5 + pressOffset, lineY);
    }

    if (crimp) {
      const toolX = connectorX + connectorW * 0.55;
      const toolY = connectorY - 12;
      g.fillStyle(hex(COLORS.orangeDeep), 1);
      g.fillRoundedRect(toolX - 10, toolY - 24 * this.crimpPulse, 18, 30, 4);
      g.fillStyle(hex(COLORS.dark), 0.85);
      g.fillRoundedRect(toolX - 4, toolY - 20 * this.crimpPulse, 8, 24, 2);
    }

    const caption = crimp ? "Pasang RJ45, lalu tekan tang crimping" : "Ketuk dua kabel untuk menukar posisi";
    this.add
      .text(x + w / 2, y + h * 0.84, caption, {
        fontFamily: "Source Sans 3 Variable, Source Sans 3, sans-serif",
        fontSize: `${clamp(width * 0.016, 10, 16)}px`,
        color: COLORS.ink,
      })
      .setOrigin(0.5)
      .setAlpha(0.64);
  }

  drawTestStage(g, width, height, x, y, w, h, wb) {
    const tester = this.state.tester ?? { master: [], remote: [], caption: "Siap menguji" };
    const fullLeds = (leds) => Array.from({ length: 8 }, (_, index) => Boolean(leds?.[index]));
    const boxW = w * 0.28;
    const boxH = h * 0.44;
    const gap = w * 0.07;
    const startX = x + w / 2 - boxW - gap / 2;
    const boxY = y + h * 0.25;

    this.drawTesterUnit(g, startX, boxY, boxW, boxH, "MASTER", fullLeds(tester.master), tester.error);
    this.drawTesterUnit(g, startX + boxW + gap, boxY, boxW, boxH, "REMOTE", fullLeds(tester.remote), tester.error);

    this.add
      .text(x + w / 2, y + h * 0.17, "Uji koneksi dengan LAN tester", {
        fontFamily: "Fraunces Variable, Fraunces, Georgia, serif",
        fontSize: `${clamp(width * 0.026, 14, 28)}px`,
        color: COLORS.ink,
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(x + w / 2, y + h * 0.79, tester.caption ?? "Siap menguji", {
        fontFamily: "Source Sans 3 Variable, Source Sans 3, sans-serif",
        fontSize: `${clamp(width * 0.018, 10, 18)}px`,
        color: COLORS.ink,
      })
      .setOrigin(0.5)
      .setAlpha(0.75);

    const result = wb.lastTest;
    if (result) {
      this.add
        .text(x + w / 2, y + h * 0.88, result.ok ? "LULUS" : "PERIKSA ULANG", {
          fontFamily: "IBM Plex Mono, monospace",
          fontSize: `${clamp(width * 0.024, 12, 24)}px`,
          color: result.ok ? COLORS.green : COLORS.red,
        })
        .setOrigin(0.5);
    }
  }

  drawTesterUnit(g, x, y, w, h, label, leds, error) {
    g.fillStyle(hex(COLORS.dark), 1);
    g.fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(2, hex(COLORS.cream), 0.22);
    g.strokeRoundedRect(x, y, w, h, 8);
    g.fillStyle(hex(COLORS.tealSoft), 1);
    g.fillRoundedRect(x + 10, y + 10, w - 20, h * 0.17, 3);

    this.add
      .text(x + w / 2, y + h * 0.185, label, {
        fontFamily: "IBM Plex Mono, monospace",
        fontSize: `${clamp(w * 0.07, 8, 14)}px`,
        color: COLORS.cream,
      })
      .setOrigin(0.5)
      .setAlpha(0.85);

    const ledY = y + h * 0.46;
    const spacing = (w - 28) / 8;
    leds.forEach((state, index) => {
      const lx = x + 14 + spacing * index + spacing / 2;
      const on = Boolean(state);
      g.fillStyle(hex(on ? (error ? COLORS.red : COLORS.green) : "#233e39"), 1);
      g.fillCircle(lx, ledY, Math.max(3, spacing * 0.28));
      if (on) {
        g.fillStyle(hex(error ? COLORS.red : COLORS.green), 0.18);
        g.fillCircle(lx, ledY, Math.max(5, spacing * 0.48));
      }
      this.add
        .text(lx, ledY + h * 0.18, String(index + 1), {
          fontFamily: "IBM Plex Mono, monospace",
          fontSize: `${clamp(w * 0.05, 7, 12)}px`,
          color: COLORS.cream,
        })
        .setOrigin(0.5)
        .setAlpha(0.55);
    });
  }

  drawStageTools(g, width, height, stage, compact) {
    const y = height * 0.89;
    const toolData = [
      { id: "strip", label: "Stripper", x: 0.18 },
      { id: "sortA", label: "Urut A", x: 0.39 },
      { id: "sortB", label: "Urut B", x: 0.6 },
      { id: "test", label: "Tester", x: 0.81 },
    ];
    const active = stage === "crimpA" || stage === "sortA" ? "sortA" : stage === "crimpB" || stage === "sortB" ? "sortB" : stage;

    toolData.forEach((tool) => {
      const x = width * tool.x;
      const isActive = tool.id === active;
      g.fillStyle(hex(isActive ? COLORS.orange : COLORS.dark), isActive ? 1 : 0.35);
      g.fillCircle(x, y, compact ? 10 : 14);
      if (!compact) {
        this.add
          .text(x, y + 22, tool.label, {
            fontFamily: "Source Sans 3 Variable, Source Sans 3, sans-serif",
            fontSize: `${clamp(width * 0.012, 8, 12)}px`,
            color: COLORS.cream,
          })
          .setOrigin(0.5)
          .setAlpha(isActive ? 0.9 : 0.42);
      }
    });
  }

  drawWireStrip(g, x, y, w, h, wireId, border = 0) {
    const color = WIRE_COLORS[wireId];
    if (!color) return;
    const height = Math.max(3, h);
    g.fillStyle(hex(color.primary), 1);
    g.fillRect(x, y, w, height);
    if (color.stripe) {
      g.fillStyle(hex(color.stripe), 1);
      const stripeHeight = Math.max(2, height * 0.28);
      g.fillRect(x, y + height * 0.34, w, stripeHeight);
    }
    if (border > 0) {
      g.lineStyle(border, hex(COLORS.dark), 0.18);
      g.strokeRect(x, y, w, height);
    }
  }
}
