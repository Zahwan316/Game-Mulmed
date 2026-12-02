import { CHAPTERS, CHARACTERS, getChapter, getNextChapter } from "./data/chapters.js";
import { CABLE_TYPES, STANDARDS, WIRE_COLORS } from "./data/wire.js";
import { expectedMapping, pinMapping, randomWorkOrder, standardFor, validateCable } from "./lib/cable.js";
import { SoundLab } from "./lib/audio.js";
import { bus } from "./lib/bus.js";
import {
  bestStars,
  completedCount,
  isChapterUnlocked,
  loadProgress,
  loadSettings,
  recordCompletion,
  resetProgress,
  saveProgress,
  saveSettings,
  totalStars,
} from "./lib/storage.js";
import { createStage } from "./game/createStage.js";

const EMOTION_LABELS = {
  neutral: "Netral",
  worried: "Bingung",
  happy: "Puas",
  serious: "Serius",
  smile: "Ramah",
};

const STAGE_LABELS = {
  select: "PILIH TIPE",
  strip: "KUPAS KABEL",
  sortA: "URUT UJUNG A",
  crimpA: "CRIMP UJUNG A",
  sortB: "URUT UJUNG B",
  crimpB: "CRIMP UJUNG B",
  test: "UJI KONEKSI",
};

const WIRE_NAMES = Object.fromEntries(
  Object.values(WIRE_COLORS).map((item) => [item.id, item.name]),
);

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[character];
  });
}

function wireStyle(wireId) {
  const color = WIRE_COLORS[wireId];
  if (!color) return "";
  return `--wire-primary:${color.primary};--wire-stripe:${color.stripe ?? color.primary}`;
}

function wireSwatch(wireId, extraClass = "") {
  const color = WIRE_COLORS[wireId];
  if (!color) return "";
  return `<span class="wire-swatch ${extraClass}" style="${wireStyle(wireId)}" aria-hidden="true"></span>`;
}

function pinChip(wireId, index, showName = true) {
  const color = WIRE_COLORS[wireId];
  return `
    <li class="pin-chip">
      <span class="pin-chip__number">${index + 1}</span>
      ${wireSwatch(wireId)}
      <span class="pin-chip__text">
        <span class="pin-chip__code">${esc(color.code)}</span>
        ${showName ? `<span class="pin-chip__name">${esc(color.name)}</span>` : ""}
      </span>
    </li>
  `;
}

function standardCard(name, options = {}) {
  const order = STANDARDS[name];
  return `
    <section class="standard-card ${options.compact ? "standard-card--compact" : ""}">
      <div class="standard-card__head">
        <h3>${name}</h3>
        <span>Pin 1 sampai 8</span>
      </div>
      <ol class="pin-strip" aria-label="Urutan warna ${name}">
        ${order.map((wireId, index) => pinChip(wireId, index, !options.compact)).join("")}
      </ol>
    </section>
  `;
}

function starMarkup(value) {
  const safe = Math.max(0, Math.min(3, value));
  const filled = "★".repeat(safe);
  const empty = "☆".repeat(3 - safe);
  return `
    <span class="star-row" aria-hidden="true">${filled}${empty}</span>
    <span class="sr-only">${safe} dari 3 bintang</span>
  `;
}

function typeLabel(type) {
  return CABLE_TYPES[type]?.label ?? type;
}

function createSession(chapter) {
  return {
    stage: "select",
    typeChoice: null,
    endA: randomWorkOrder(),
    endB: randomWorkOrder(),
    activeEnd: "A",
    stripped: false,
    stripProgress: 0,
    stripSoundPlayed: false,
    crimpedA: false,
    crimpedB: false,
    typeMistakes: 0,
    testFailures: 0,
    hintsUsed: 0,
    lastTest: null,
    testRunning: false,
    quizAnswer: null,
    quizCorrect: false,
    stars: 0,
    saved: false,
  };
}

export class NetCrimpApp {
  constructor() {
    this.bootScreen = document.getElementById("boot-screen");
    this.appShell = document.getElementById("app-shell");
    this.panel = document.getElementById("panel");
    this.stageRoot = document.getElementById("game-stage");
    this.stageFail = document.getElementById("stage-fail");
    this.contextTag = document.getElementById("context-tag");
    this.audioToggle = document.getElementById("audio-toggle");
    this.audioLabel = document.getElementById("audio-label");
    this.homeButton = document.getElementById("home-button");
    this.storageBanner = document.getElementById("storage-banner");
    this.toast = document.getElementById("toast");
    this.dialog = document.getElementById("game-dialog");
    this.dialogKicker = document.getElementById("dialog-kicker");
    this.dialogTitle = document.getElementById("dialog-title");
    this.dialogBody = document.getElementById("dialog-body");

    this.progress = { chapters: {} };
    this.settings = { muted: false };
    this.screen = "menu";
    this.chapter = null;
    this.session = null;
    this.storyMode = "intro";
    this.lineIndex = 0;
    this.typeTimer = null;
    this.testTimers = [];
    this.testToken = 0;
    this.crimpTimer = null;
    this.typing = false;
    this.typingFull = "";
    this.typingIndex = 0;
    this.wireSelection = null;
    this.dragIndex = null;
    this.crimping = false;
    this.testerVisual = null;
    this.stageReady = false;
    this.game = null;
    this.bootHidden = false;
    this.toastTimer = null;
    this.confirmCallback = null;
    this.lastFocused = null;
    this.storageErrorShown = false;
    this.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.audio = new SoundLab(false);
  }

  async boot() {
    const progressResult = loadProgress();
    this.progress = progressResult.progress;
    this.settings = loadSettings();
    this.audio.setMuted(this.settings.muted);

    if (progressResult.error) this.showStorageError();

    this.bindGlobalEvents();
    this.updateChrome();
    this.renderScreen({ focusHeading: false });
    this.initStage();
    this.exposeDevApi();
    this.hideBoot();
  }

  initStage() {
    try {
      bus.on("stage:ready", () => {
        this.stageReady = true;
        this.updateStageForScreen();
      });
      this.game = createStage(this.stageRoot);
      window.setTimeout(() => {
        if (!this.stageReady) {
          this.stageFail.hidden = false;
        }
      }, 4200);
    } catch (error) {
      console.error("Stage Phaser gagal dimuat.", error);
      this.stageFail.hidden = false;
    }
  }

  hideBoot() {
    if (this.bootHidden) return;
    this.bootHidden = true;
    this.appShell.removeAttribute("aria-hidden");
    this.bootScreen.classList.add("is-hidden");
    window.setTimeout(() => this.bootScreen.remove(), 450);
  }

  bindGlobalEvents() {
    this.audioToggle.addEventListener("click", () => this.toggleAudio());
    this.homeButton.addEventListener("click", () => this.requestMap());

    this.dialog.addEventListener("click", (event) => {
      if (event.target === this.dialog) {
        this.closeDialog();
        return;
      }
      if (event.target.closest("[data-close-dialog]") || event.target.closest("[data-dialog-cancel]")) {
        this.closeDialog();
        return;
      }
      const confirmButton = event.target.closest("[data-dialog-confirm]");
      if (confirmButton) {
        const callback = this.confirmCallback;
        this.confirmCallback = null;
        this.closeDialog();
        callback?.();
      }
    });

    this.dialog.addEventListener("close", () => {
      this.confirmCallback = null;
      if (this.lastFocused instanceof HTMLElement) {
        this.lastFocused.focus();
      }
    });

    this.panel.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-action]");
      if (!trigger || trigger.disabled) return;
      this.audio.ensure();
      this.audio.click();
      this.handleAction(trigger.dataset.action, trigger);
    });

    this.panel.addEventListener("submit", (event) => {
      const form = event.target.closest("form[data-form]");
      if (!form) return;
      event.preventDefault();
      if (form.dataset.form === "cable-type") this.confirmCableType(form);
      if (form.dataset.form === "quiz") this.submitQuiz(form);
    });

    this.panel.addEventListener("input", (event) => {
      if (event.target.id === "strip-range") this.handleStripInput(event.target);
    });

    this.panel.addEventListener("dragstart", (event) => {
      const slot = event.target.closest(".wire-slot");
      if (!slot) return;
      this.dragIndex = Number(slot.dataset.index);
      slot.classList.add("is-dragging");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", slot.dataset.index);
    });

    this.panel.addEventListener("dragover", (event) => {
      const slot = event.target.closest(".wire-slot");
      if (!slot) return;
      event.preventDefault();
      slot.classList.add("is-dragover");
    });

    this.panel.addEventListener("dragleave", (event) => {
      event.target.closest(".wire-slot")?.classList.remove("is-dragover");
    });

    this.panel.addEventListener("drop", (event) => {
      const slot = event.target.closest(".wire-slot");
      if (!slot) return;
      event.preventDefault();
      slot.classList.remove("is-dragover");
      const from = this.dragIndex ?? Number(event.dataTransfer.getData("text/plain"));
      const to = Number(slot.dataset.index);
      this.dragIndex = null;
      if (Number.isFinite(from) && Number.isFinite(to) && from !== to) {
        this.swapWires(from, to);
      }
    });

    this.panel.addEventListener("dragend", () => {
      this.panel.querySelectorAll(".wire-slot").forEach((slot) => {
        slot.classList.remove("is-dragging", "is-dragover");
      });
      this.dragIndex = null;
    });

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    motionQuery.addEventListener?.("change", (event) => {
      this.reduceMotion = event.matches;
      this.updateStage({ reducedMotion: this.reduceMotion });
    });
  }

  toggleAudio() {
    this.settings.muted = !this.settings.muted;
    this.audio.setMuted(this.settings.muted);
    const result = saveSettings(this.settings);
    if (!result.ok) this.showStorageError();
    if (!this.settings.muted) {
      this.audio.select();
      this.showToast("Suara aktif.");
    } else {
      this.showToast("Suara dimatikan.");
    }
    this.updateChrome();
  }

  updateChrome() {
    const contexts = {
      menu: "Ruang magang",
      map: "Papan order",
      story: this.chapter ? `${this.chapter.code} · Percakapan` : "Percakapan",
      workbench: this.session ? `${this.chapter?.code ?? ""} · ${STAGE_LABELS[this.session.stage] ?? "Meja kerja"}` : "Meja kerja",
      quiz: "Kuis refleksi",
      result: "Hasil chapter",
    };
    this.contextTag.textContent = contexts[this.screen] ?? "Ruang magang";
    this.homeButton.hidden = this.screen === "menu" || this.screen === "map";
    this.audioToggle.setAttribute("aria-pressed", String(this.settings.muted));
    this.audioToggle.classList.toggle("is-muted", this.settings.muted);
    this.audioLabel.textContent = this.settings.muted ? "Suara mati" : "Suara aktif";
    this.audioToggle.setAttribute(
      "aria-label",
      this.settings.muted ? "Suara mati, aktifkan suara" : "Suara aktif, matikan suara",
    );
  }

  showStorageError() {
    this.storageBanner.hidden = false;
    this.storageErrorShown = true;
  }

  showToast(message, tone = "info") {
    window.clearTimeout(this.toastTimer);
    this.toast.textContent = message;
    this.toast.className = `toast is-visible toast--${tone}`;
    this.toastTimer = window.setTimeout(() => {
      this.toast.className = "toast";
    }, 3200);
  }

  handleAction(action, trigger) {
    switch (action) {
      case "start-continue":
        this.startContinue();
        break;
      case "open-map":
        this.showScreen("map");
        break;
      case "show-help":
        this.openHelp();
        break;
      case "reset-progress":
        this.confirmResetProgress();
        break;
      case "open-chapter":
        this.startChapter(trigger.dataset.id);
        break;
      case "back-to-map":
        this.requestMap();
        break;
      case "next-line":
        this.nextStoryLine();
        break;
      case "replay-story":
        this.replayStory();
        break;
      case "skip-line":
        this.completeTyping();
        break;
      case "skip-conversation":
        this.skipConversation();
        break;
      case "open-memo":
        this.openMemo();
        break;
      case "open-guide":
        this.openGuide();
        break;
      case "open-hint":
        this.openHint();
        break;
      case "start-sort-a":
        this.startSorting("A");
        break;
      case "strip-done":
        this.finishStripping();
        break;
      case "select-wire":
        this.selectWire(Number(trigger.dataset.index));
        break;
      case "crimp":
        this.beginCrimp();
        break;
      case "begin-test":
        this.runTest();
        break;
      case "fix-cable":
        this.fixCable();
        break;
      case "meet-client":
        this.showOutro();
        break;
      case "show-result":
        this.showResult();
        break;
      case "repeat-chapter":
        this.startChapter(this.chapter.id);
        break;
      case "next-chapter": {
        const next = getNextChapter(this.chapter.id);
        if (next) this.startChapter(next.id);
        break;
      }
      case "go-menu":
        this.showScreen("menu");
        break;
      default:
        break;
    }
  }

  clearTransient() {
    window.clearInterval(this.typeTimer);
    this.typeTimer = null;
    this.typing = false;
    this.clearTestTimers();
    window.clearTimeout(this.crimpTimer);
    this.crimpTimer = null;
    this.crimping = false;
    this.wireSelection = null;
    this.dragIndex = null;
    this.testerVisual = null;
  }

  clearTestTimers() {
    this.testTimers.forEach((timer) => window.clearTimeout(timer));
    this.testTimers = [];
    this.testToken += 1;
  }

  showScreen(screen, options = {}) {
    this.clearTransient();
    this.screen = screen;
    if (screen === "menu" || screen === "map") {
      this.chapter = null;
      this.session = null;
    }
    this.renderScreen({ focusHeading: options.focusHeading ?? true });
  }

  renderScreen(options = {}) {
    let html = "";
    if (this.screen === "menu") html = this.menuView();
    if (this.screen === "map") html = this.mapView();
    if (this.screen === "story") html = this.storyView();
    if (this.screen === "workbench") html = this.workbenchView();
    if (this.screen === "quiz") html = this.quizView();
    if (this.screen === "result") html = this.resultView();

    this.panel.setAttribute("aria-busy", "false");
    this.panel.innerHTML = html;
    this.updateChrome();
    this.updateStageForScreen();

    if (options.focusHeading) {
      const heading = this.panel.querySelector("[data-screen-title]");
      heading?.focus({ preventScroll: true });
    }

    if (this.screen === "story") {
      this.startTyping();
    }
  }

  updateStageForScreen() {
    if (!this.stageReady) return;
    const patch = {
      mode: this.screen,
      workbench: null,
      tester: null,
      reducedMotion: this.reduceMotion,
    };

    if (this.screen === "story" || this.screen === "quiz" || this.screen === "result") {
      const dialogue = this.screen === "story" ? this.currentDialogue() : null;
      if (dialogue) {
        patch.speaker = dialogue.speakerId;
        patch.emotion = dialogue.emotion;
      } else if (this.screen === "quiz") {
        patch.speaker = "raka";
        patch.emotion = "neutral";
      } else if (this.screen === "result") {
        patch.speaker = this.chapter?.clientId ?? "raka";
        patch.emotion = "happy";
      }
    }

    if (this.screen === "workbench" && this.session) {
      patch.workbench = {
        stage: this.session.stage,
        label: `${this.chapter?.code ?? "ORDER"} · ${STAGE_LABELS[this.session.stage] ?? "MEJA KERJA"}`,
        endA: this.session.endA,
        endB: this.session.endB,
        stripProgress: this.session.stripProgress,
        lastTest: this.session.lastTest,
      };
      patch.stripProgress = this.session.stripProgress;
      patch.tester = this.testerVisual;
    }

    this.updateStage(patch);
  }

  updateStage(patch) {
    if (!this.stageReady) return;
    bus.emit("stage:set", patch);
  }

  currentDialogues() {
    if (!this.chapter) return [];
    return this.storyMode === "intro" ? this.chapter.introDialogues : this.chapter.outroDialogues;
  }

  currentDialogue() {
    return this.currentDialogues()[this.lineIndex] ?? null;
  }

  menuView() {
    const done = completedCount(this.progress);
    const stars = totalStars(this.progress);
    const next = this.continueChapter();
    const allDone = done === CHAPTERS.length;
    const primaryLabel = allDone ? "Lihat peta chapter" : done > 0 ? "Lanjutkan magang" : "Mulai dari prolog";
    const primaryAction = allDone ? "open-map" : "start-continue";

    return `
      <div class="menu-view">
        <p class="eyebrow">Simulasi pengkabelan UTP</p>
        <h2 class="view-title" data-screen-title tabindex="-1">Meja kerja pertama menanti.</h2>
        <p class="lead">
          Dengarkan cerita klien, tentukan jenis kabel dari perangkat yang mereka sebutkan,
          lalu rakit dan uji kabel UTP di meja kerja.
        </p>

        <div class="pin-rule" aria-hidden="true">
          <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
        </div>

        <div class="menu-actions">
          <button class="btn btn-primary" type="button" data-action="${primaryAction}">
            ${esc(primaryLabel)}
          </button>
          <button class="btn btn-secondary" type="button" data-action="open-map">Buka peta chapter</button>
          <button class="btn btn-ghost" type="button" data-action="show-help">Cara bermain</button>
        </div>

        <section class="progress-summary" aria-label="Ringkasan progres">
          <div class="progress-stat">
            <strong>${done}</strong>
            <span>dari ${CHAPTERS.length} chapter selesai</span>
          </div>
          <div class="progress-stat">
            <strong>${stars}</strong>
            <span>dari ${CHAPTERS.length * 3} bintang terkumpul</span>
          </div>
          <p class="progress-copy">
            ${
              done === 0
                ? "Belum ada chapter selesai. Mulai dari Prolog untuk mengenal alat dan urutan T568B."
                : allDone
                  ? "Semua order sudah selesai. Ulangi chapter untuk mengejar bintang ketiga."
                  : `Order berikutnya: ${esc(next?.title ?? "peta chapter")}.`
            }
          </p>
        </section>

        ${
          done > 0
            ? `<button class="text-button text-button--danger" type="button" data-action="reset-progress">Atur ulang progres</button>`
            : ""
        }
      </div>
    `;
  }

  mapView() {
    const done = completedCount(this.progress);
    const stars = totalStars(this.progress);
    return `
      <div class="map-view">
        <div class="view-heading">
          <p class="eyebrow">Papan order</p>
          <h2 class="view-title" data-screen-title tabindex="-1">Peta chapter</h2>
          <p class="lead">Setiap order membuka kasus baru. Selesaikan satu chapter untuk membuka chapter berikutnya.</p>
        </div>

        <div class="order-list" aria-label="Daftar chapter">
          ${CHAPTERS.map((chapter) => {
            const unlocked = isChapterUnlocked(this.progress, chapter);
            const completed = Boolean(this.progress.chapters[chapter.id]);
            const starsEarned = bestStars(this.progress, chapter.id);
            const status = !unlocked
              ? `<span class="status-tag status-tag--locked">Terkunci</span>`
              : completed
                ? `<span class="status-tag status-tag--done">Selesai · ${starsEarned} bintang</span>`
                : `<span class="status-tag">Terbuka</span>`;
            return `
              <article class="order-card ${unlocked ? "" : "is-locked"} ${completed ? "is-complete" : ""}">
                <div class="order-tab">${esc(chapter.code)}</div>
                <div class="order-main">
                  <div class="order-top">
                    <h3>${esc(chapter.title)}</h3>
                    ${status}
                  </div>
                  <p class="order-relation">${esc(chapter.relation)}</p>
                  <p class="order-meta">Klien: ${esc(CHARACTERS[chapter.clientId]?.name ?? chapter.clientId)}</p>
                </div>
                <div class="order-action">
                  <button
                    class="btn ${completed ? "btn-secondary" : "btn-primary"} btn-small"
                    type="button"
                    data-action="open-chapter"
                    data-id="${esc(chapter.id)}"
                    ${unlocked ? "" : "disabled"}
                  >
                    ${!unlocked ? "Selesaikan chapter sebelumnya" : completed ? "Main lagi" : "Buka order"}
                  </button>
                </div>
              </article>
            `;
          }).join("")}
        </div>

        <section class="progress-summary" aria-label="Progres chapter">
          <div class="progress-stat">
            <strong>${done}</strong>
            <span>dari ${CHAPTERS.length} chapter selesai</span>
          </div>
          <div class="progress-stat">
            <strong>${stars}</strong>
            <span>dari ${CHAPTERS.length * 3} bintang terkumpul</span>
          </div>
          <p class="progress-copy">
            ${
              done === 0
                ? "Belum ada chapter selesai. Pilih Prolog untuk mulai dari dasar."
                : "Progres tersimpan otomatis setelah chapter selesai."
            }
          </p>
        </section>
      </div>
    `;
  }

  storyView() {
    const dialogue = this.currentDialogue();
    if (!dialogue) return "";
    const speaker = CHARACTERS[dialogue.speakerId] ?? CHARACTERS.raka;
    const dialogues = this.currentDialogues();
    const isLast = this.lineIndex === dialogues.length - 1;
    const nextLabel = isLast
      ? this.storyMode === "intro"
        ? "Ke meja kerja"
        : "Lanjut ke kuis"
      : "Lanjut";

    return `
      <div class="story-view">
        <div class="story-toolbar">
          <button class="chip-button" type="button" data-action="open-memo">Catatan klien</button>
          <button class="chip-button" type="button" data-action="open-guide">Buku saku</button>
          <button class="chip-button" type="button" data-action="replay-story">Ulangi dialog</button>
          <button class="chip-button" type="button" data-action="skip-conversation">Lewati percakapan</button>
        </div>

        <div class="story-heading">
          <p class="eyebrow">${esc(this.chapter.code)} · ${esc(this.chapter.title)}</p>
          <h2 class="view-title view-title--story" data-screen-title tabindex="-1">
            ${this.storyMode === "intro" ? "Dengar masalah klien" : "Tanggapan setelah perbaikan"}
          </h2>
        </div>

        <div class="dialogue-box">
          <div class="speaker-row">
            <span class="speaker-name">${esc(speaker.name)}</span>
            <span class="emotion-tag">${esc(EMOTION_LABELS[dialogue.emotion] ?? "Netral")}</span>
            <span class="dialogue-count">Dialog ${this.lineIndex + 1} dari ${dialogues.length}</span>
          </div>
          <p class="dialogue-text" id="dialogue-text" aria-hidden="true"></p>
          <p class="sr-only" id="dialogue-live"></p>
          <div class="story-actions">
            <button class="btn btn-primary" type="button" data-action="next-line">${esc(nextLabel)}</button>
            <button class="btn btn-ghost" type="button" data-action="skip-line" id="skip-line-button">
              Tampilkan semua
            </button>
          </div>
          <p class="microcopy">Klik Lanjut untuk menyelesaikan teks, lalu klik lagi untuk pindah dialog.</p>
        </div>
      </div>
    `;
  }

  workbenchView() {
    if (!this.session || !this.chapter) return "";
    return `
      <div class="workbench-view">
        <div class="view-heading workbench-heading">
          <div>
            <p class="eyebrow">${esc(this.chapter.code)} · ${esc(this.chapter.title)}</p>
            <h2 class="view-title view-title--compact" data-screen-title tabindex="-1">Meja kerja</h2>
          </div>
          <div class="workbench-actions">
            <button class="chip-button" type="button" data-action="open-memo">Catatan klien</button>
            <button class="chip-button" type="button" data-action="open-guide">Buku saku</button>
            ${
              this.session.stage === "select" || this.chapter.showReferenceCard
                ? ""
                : `<button class="chip-button chip-button--accent" type="button" data-action="open-hint">Hint</button>`
            }
          </div>
        </div>

        ${this.stepRail()}
        ${this.workbenchNotice()}
        ${this.workbenchStageView()}
      </div>
    `;
  }

  stepRail() {
    const session = this.session;
    const steps = [
      {
        number: 1,
        label: "Kupas",
        done: session.stripped,
        active: session.stage === "strip",
      },
      {
        number: 2,
        label: "Ujung A",
        done: session.crimpedA,
        active: session.stage === "sortA" || session.stage === "crimpA",
      },
      {
        number: 3,
        label: "Ujung B",
        done: session.crimpedB,
        active: session.stage === "sortB" || session.stage === "crimpB",
      },
      {
        number: 4,
        label: "Uji",
        done: Boolean(session.lastTest?.ok),
        active: session.stage === "test",
      },
    ];

    return `
      <ol class="step-rail" aria-label="Tahap perakitan">
        ${steps
          .map(
            (step) => `
            <li class="step ${step.done ? "is-done" : ""} ${step.active ? "is-active" : ""}">
              <span class="step__number">${step.done ? "✓" : step.number}</span>
              <span class="step__label">${step.label}</span>
            </li>
          `,
          )
          .join("")}
      </ol>
    `;
  }

  workbenchNotice() {
    if (!this.session.lastTest || this.session.lastTest.ok) return "";
    if (this.session.stage !== "sortA" && this.session.stage !== "sortB") return "";
    return `
      <div class="inline-alert inline-alert--warning" role="status">
        <strong>Uji terakhir belum lulus.</strong>
        <span>Pin yang ditandai masih perlu diperiksa. Setelah diubah, crimp ulang dan uji lagi.</span>
      </div>
    `;
  }

  workbenchStageView() {
    if (this.session.stage === "select") return this.selectTypeView();
    if (this.session.stage === "strip") return this.stripView();
    if (this.session.stage === "sortA" || this.session.stage === "sortB") return this.sortView();
    if (this.session.stage === "crimpA" || this.session.stage === "crimpB") return this.crimpView();
    return this.testView();
  }

  selectTypeView() {
    return `
      <section class="workbench-section">
        <p class="section-label">Analisis kasus</p>
        <h3>Jenis kabel apa yang dibutuhkan?</h3>
        <p class="section-copy">
          Klien menyebut perangkat berikut: <strong>${esc(this.chapter.relation)}</strong>.
          Tentukan jenis kabel dari hubungan perangkat itu, bukan dari nama kabel yang disebut klien.
        </p>
        <form data-form="cable-type">
          <fieldset class="type-fieldset">
            <legend class="sr-only">Pilih jenis kabel</legend>
            ${["STRAIGHT", "CROSSOVER"]
              .map((type) => {
                const info = CABLE_TYPES[type];
                return `
                  <label class="type-option">
                    <input type="radio" name="cableType" value="${type}" required />
                    <span class="type-option__body">
                      <span class="type-option__title">${esc(info.label)}</span>
                      <span class="type-option__copy">${esc(info.deviceNote)}</span>
                      <span class="type-option__pins" aria-hidden="true">
                        <span></span><span></span><span></span><span></span>
                      </span>
                    </span>
                  </label>
                `;
              })
              .join("")}
          </fieldset>
          <button class="btn btn-primary" type="submit">Kunci pilihan</button>
        </form>
        <p class="microcopy">Jika ragu, buka Catatan klien atau Buku saku. Pilihan yang salah akan diberi petunjuk oleh Bang Raka.</p>
      </section>
    `;
  }

  stripView() {
    const value = Math.round(this.session.stripProgress * 100);
    return `
      <section class="workbench-section">
        <p class="section-label">Langkah 1 · Kupas</p>
        <h3>Kupas jaket luar kabel UTP</h3>
        <p class="section-copy">
          Geser pengupas dari pangkal ke ujung kabel. Di keyboard, fokuskan slider lalu tekan tombol panah atau End.
        </p>

        <div class="strip-control">
          <label for="strip-range">Posisi pengupas</label>
          <input
            id="strip-range"
            type="range"
            min="0"
            max="100"
            step="1"
            value="${value}"
            aria-describedby="strip-help"
          />
          <div class="strip-meter">
            <span id="strip-value">${value}%</span>
            <span id="strip-help">Tarik sampai 100 persen agar delapan inti kabel muncul.</span>
          </div>
        </div>

        <div class="inline-status" id="strip-ready" role="status">
          ${value >= 100 ? "Jaket sudah terkelupas. Delapan inti kabel siap diurutkan." : "Jaket belum terkelupas penuh."}
        </div>

        <button class="btn btn-primary" type="button" data-action="strip-done" id="strip-next" ${value >= 100 ? "" : "disabled"}>
          Lanjut urutkan ujung A
        </button>
      </section>
    `;
  }

  referenceBlock() {
    if (this.chapter.showReferenceCard) {
      return `
        <div class="reference-card">
          <div class="reference-card__head">
            <span>Kartu referensi T568B</span>
            <strong>Ujung A dan B</strong>
          </div>
          ${standardCard("T568B", { compact: true }).replace(/<section class="standard-card[^"]*">|<\/section>/g, "")}
          <p class="reference-card__note">Pin 1 berada paling kiri. Pasang urutan yang sama di kedua ujung.</p>
        </div>
      `;
    }
    return `
      <div class="hint-note">
        Kartu referensi disembunyikan untuk chapter ini. Gunakan tombol Hint jika perlu bantuan.
      </div>
    `;
  }

  sortView() {
    const isA = this.session.stage === "sortA";
    const order = isA ? this.session.endA : this.session.endB;
    const wrongPins = new Set(
      (this.session.lastTest?.errors ?? [])
        .filter((error) => error.end === (isA ? "A" : "B"))
        .map((error) => error.pin - 1),
    );

    return `
      <section class="workbench-section">
        <p class="section-label">Langkah ${isA ? 2 : 3} · Urutkan ujung ${isA ? "A" : "B"}</p>
        <h3>Susun delapan kabel pada pin 1 sampai 8</h3>
        <p class="section-copy">
          Ketuk satu kabel lalu ketuk kabel lain untuk menukar posisi. Di desktop, kabel juga bisa diseret ke slot lain.
        </p>

        ${this.referenceBlock()}

        <div class="wire-grid" role="group" aria-label="Slot pin ujung ${isA ? "A" : "B"}">
          ${order
            .map((wireId, index) => {
              const color = WIRE_COLORS[wireId];
              const selected = this.wireSelection === index;
              const wrong = wrongPins.has(index);
              return `
                <button
                  class="wire-slot ${selected ? "is-selected" : ""} ${wrong ? "is-wrong" : ""}"
                  type="button"
                  data-action="select-wire"
                  data-index="${index}"
                  draggable="true"
                  aria-pressed="${selected}"
                  aria-label="Pin ${index + 1}, ${esc(color.name)}, kode ${esc(color.code)}${selected ? ", dipilih" : ""}${wrong ? ", perlu diperiksa" : ""}"
                >
                  <span class="wire-slot__pin">${index + 1}</span>
                  ${wireSwatch(wireId)}
                  <span class="wire-slot__text">
                    <span class="wire-slot__code">${esc(color.code)}</span>
                    <span class="wire-slot__name">${esc(color.name)}</span>
                  </span>
                  ${selected ? `<span class="wire-slot__flag">Dipilih</span>` : ""}
                  ${wrong ? `<span class="wire-slot__flag wire-slot__flag--wrong">Periksa</span>` : ""}
                </button>
              `;
            })
            .join("")}
        </div>

        <div class="workbench-footer">
          <p class="microcopy">Periksa urutan sebelum mengunci ujung ini. Kabel yang salah tetap bisa diuji, tetapi akan gagal.</p>
          <button class="btn btn-primary" type="button" data-action="crimp">
            Pasang RJ45 dan crimp ujung ${isA ? "A" : "B"}
          </button>
        </div>
      </section>
    `;
  }

  crimpView() {
    const isA = this.session.stage === "crimpA";
    const order = isA ? this.session.endA : this.session.endB;
    return `
      <section class="workbench-section">
        <p class="section-label">Langkah ${isA ? 2 : 3} · Crimping</p>
        <h3>Kunci konektor RJ45 di ujung ${isA ? "A" : "B"}</h3>
        <p class="section-copy">
          Konektor sudah menunggu di depan inti kabel. Tekan tang crimping sekali untuk mengunci jalur tembaga.
        </p>

        <ol class="pin-strip pin-strip--compact" aria-label="Urutan ujung ${isA ? "A" : "B"}">
          ${order.map((wireId, index) => pinChip(wireId, index, false)).join("")}
        </ol>

        <button class="btn btn-primary" type="button" data-action="crimp" ${this.crimping ? "disabled" : ""}>
          ${this.crimping ? "Menekan tang crimping..." : `Tekan tang crimping ujung ${isA ? "A" : "B"}`}
        </button>
        ${this.crimping ? `<div class="inline-status" role="status">Tang sedang ditekan. Tunggu sebentar.</div>` : ""}
      </section>
    `;
  }

  testView() {
    if (this.session.testRunning) {
      const pin = this.testPin ?? 0;
      return `
        <section class="workbench-section">
          <p class="section-label">Langkah 4 · Uji</p>
          <h3>Menguji jalur pin 1 sampai 8</h3>
          <div class="loading-state" role="status">
            <div class="led-track" aria-hidden="true">
              ${Array.from({ length: 8 }, (_, index) => `<span class="${index <= pin ? "is-on" : ""}"></span>`).join("")}
            </div>
            <p>Master dan remote sedang membaca pin ${pin + 1} dari 8.</p>
            <p class="microcopy">Tunggu sampai seluruh lampu selesai diperiksa.</p>
          </div>
        </section>
      `;
    }

    if (this.session.lastTest) {
      const result = this.session.lastTest;
      const errorItems = (result.errors ?? [])
        .filter((error) => error.end !== "mission")
        .slice(0, 4)
        .map(
          (error) =>
            `<li>Ujung ${esc(error.end)} pin ${error.pin}: seharusnya ${esc(WIRE_NAMES[error.expected])}, sekarang ${esc(WIRE_NAMES[error.actual])}.</li>`,
        )
        .join("");
      return `
        <section class="workbench-section">
          <p class="section-label">Langkah 4 · Uji</p>
          <h3>Hasil LAN tester</h3>
          <div class="feedback ${result.ok ? "feedback--success" : "feedback--error"}" role="status">
            <strong>${result.ok ? "Kabel lulus uji." : "Kabel belum lulus."}</strong>
            <p>${esc(result.message)}</p>
            ${result.ok ? "" : `<ul class="error-list">${errorItems || "<li>Periksa kembali urutan warna di kedua ujung.</li>"}</ul>`}
          </div>
          <dl class="test-summary">
            <div><dt>Ujung A</dt><dd>${esc(result.standardA ?? "Belum standar")}</dd></div>
            <div><dt>Ujung B</dt><dd>${esc(result.standardB ?? "Belum standar")}</dd></div>
            <div><dt>Percobaan uji</dt><dd>${this.session.testFailures + (result.ok ? 0 : 1)} kali</dd></div>
          </dl>
          ${
            result.ok
              ? `<button class="btn btn-primary" type="button" data-action="meet-client">Temui klien dan selesaikan order</button>`
              : `<button class="btn btn-primary" type="button" data-action="fix-cable">Perbaiki susunan kabel</button>`
          }
        </section>
      `;
    }

    return `
      <section class="workbench-section">
        <p class="section-label">Langkah 4 · Uji</p>
        <h3>Uji kabel dengan LAN tester</h3>
        <p class="section-copy">
          Kedua ujung sudah di-crimp. Pasang kabel ke unit master dan remote, lalu mulai pengujian.
          Lampu yang tidak mengikuti urutan menunjukkan pin yang bermasalah.
        </p>
        <button class="btn btn-primary" type="button" data-action="begin-test">Mulai uji koneksi</button>
      </section>
    `;
  }

  quizView() {
    const quiz = this.chapter.reflectionQuiz;
    const answered = this.session.quizAnswer !== null;
    return `
      <div class="quiz-view">
        <p class="eyebrow">Refleksi</p>
        <h2 class="view-title view-title--compact" data-screen-title tabindex="-1">${esc(quiz.question)}</h2>
        <p class="lead">Jawab satu pertanyaan ini sebelum skor chapter ditampilkan.</p>

        ${
          answered
            ? `
              <div class="feedback ${this.session.quizCorrect ? "feedback--success" : "feedback--error"}" role="status">
                <strong>${this.session.quizCorrect ? "Jawaban tepat." : "Jawaban belum tepat."}</strong>
                <p>${esc(quiz.explanation)}</p>
              </div>
              <button class="btn btn-primary" type="button" data-action="show-result">Lihat hasil chapter</button>
            `
            : `
              <form data-form="quiz">
                <fieldset class="quiz-fieldset">
                  <legend class="sr-only">Pilihan jawaban</legend>
                  ${quiz.options
                    .map(
                      (option, index) => `
                        <label class="quiz-option">
                          <input type="radio" name="quizAnswer" value="${index}" required />
                          <span>${esc(option)}</span>
                        </label>
                      `,
                    )
                    .join("")}
                </fieldset>
                <button class="btn btn-primary" type="submit">Kirim jawaban</button>
              </form>
            `
        }
      </div>
    `;
  }

  resultView() {
    const stars = this.session.stars;
    const best = bestStars(this.progress, this.chapter.id);
    const next = getNextChapter(this.chapter.id);
    const message =
      stars === 3
        ? "Pemasangan bersih. Tipe kabel tepat, uji lulus tanpa kesalahan susunan, dan kuis dijawab benar."
        : stars === 2
          ? "Kabel sudah lulus uji. Masih ada ruang untuk memperbaiki ketelitian atau penggunaan hint."
          : "Chapter selesai. Ulangi untuk memperbaiki susunan kabel dan menjawab kuis dengan tepat.";

    return `
      <div class="result-view">
        <p class="eyebrow">Hasil chapter</p>
        <h2 class="view-title" data-screen-title tabindex="-1">${esc(this.chapter.title)}</h2>
        <div class="result-stars">${starMarkup(stars)}</div>
        <p class="lead">${esc(message)}</p>

        <dl class="summary-list">
          <div><dt>Tipe kabel</dt><dd>${esc(typeLabel(this.session.typeChoice))}</dd></div>
          <div><dt>Kesalahan uji</dt><dd>${this.session.testFailures} kali</dd></div>
          <div><dt>Hint dipakai</dt><dd>${this.session.hintsUsed} kali</dd></div>
          <div><dt>Kuis refleksi</dt><dd>${this.session.quizCorrect ? "Benar" : "Belum tepat"}</dd></div>
          <div><dt>Bintang terbaik</dt><dd>${best} dari 3</dd></div>
        </dl>

        <div class="result-actions">
          ${
            next
              ? `<button class="btn btn-primary" type="button" data-action="next-chapter">Chapter berikutnya: ${esc(next.title)}</button>`
              : `<button class="btn btn-primary" type="button" data-action="back-to-map">Kembali ke peta chapter</button>`
          }
          <button class="btn btn-secondary" type="button" data-action="repeat-chapter">Ulangi chapter</button>
          ${next ? `<button class="btn btn-ghost" type="button" data-action="back-to-map">Kembali ke peta</button>` : ""}
        </div>
      </div>
    `;
  }

  continueChapter() {
    const unlocked = CHAPTERS.filter((chapter) => isChapterUnlocked(this.progress, chapter));
    const incomplete = unlocked.find((chapter) => !this.progress.chapters[chapter.id]);
    return incomplete ?? unlocked[unlocked.length - 1] ?? CHAPTERS[0];
  }

  startContinue() {
    const chapter = this.continueChapter();
    if (chapter) this.startChapter(chapter.id);
  }

  startChapter(chapterId) {
    const chapter = getChapter(chapterId);
    if (!chapter) return;
    if (!isChapterUnlocked(this.progress, chapter)) {
      this.showToast("Selesaikan chapter sebelumnya terlebih dahulu.", "warning");
      return;
    }
    this.chapter = chapter;
    this.session = createSession(chapter);
    this.storyMode = "intro";
    this.lineIndex = 0;
    this.testerVisual = null;
    this.crimping = false;
    this.wireSelection = null;
    this.showScreen("story");
  }

  startTyping() {
    window.clearInterval(this.typeTimer);
    const dialogue = this.currentDialogue();
    const textElement = document.getElementById("dialogue-text");
    const liveElement = document.getElementById("dialogue-live");
    const skipButton = document.getElementById("skip-line-button");
    if (!dialogue || !textElement) return;

    const speaker = CHARACTERS[dialogue.speakerId] ?? CHARACTERS.raka;
    if (liveElement) liveElement.textContent = `${speaker.name}: ${dialogue.text}`;
    this.typingFull = dialogue.text;
    this.typingIndex = 0;
    this.typing = true;

    if (this.reduceMotion) {
      textElement.textContent = dialogue.text;
      textElement.classList.remove("is-typing");
      this.typing = false;
      if (skipButton) {
        skipButton.disabled = true;
        skipButton.textContent = "Teks lengkap";
      }
      return;
    }

    textElement.classList.add("is-typing");
    textElement.textContent = "";
    if (skipButton) {
      skipButton.disabled = false;
      skipButton.textContent = "Tampilkan semua";
    }
    this.audio.type();

    this.typeTimer = window.setInterval(() => {
      this.typingIndex += 2;
      if (this.typingIndex >= this.typingFull.length) {
        this.completeTyping();
        return;
      }
      textElement.textContent = this.typingFull.slice(0, this.typingIndex);
    }, 22);
  }

  completeTyping() {
    window.clearInterval(this.typeTimer);
    this.typeTimer = null;
    const textElement = document.getElementById("dialogue-text");
    const skipButton = document.getElementById("skip-line-button");
    if (textElement) {
      textElement.textContent = this.typingFull;
      textElement.classList.remove("is-typing");
    }
    if (skipButton) {
      skipButton.disabled = true;
      skipButton.textContent = "Teks lengkap";
    }
    this.typing = false;
  }

  nextStoryLine() {
    if (this.typing) {
      this.completeTyping();
      return;
    }
    const dialogues = this.currentDialogues();
    if (this.lineIndex < dialogues.length - 1) {
      this.lineIndex += 1;
      this.renderScreen();
      return;
    }
    this.finishConversation();
  }

  replayStory() {
    this.lineIndex = 0;
    this.renderScreen();
  }

  skipConversation() {
    window.clearInterval(this.typeTimer);
    this.typing = false;
    this.lineIndex = Math.max(0, this.currentDialogues().length - 1);
    this.finishConversation();
  }

  finishConversation() {
    if (this.storyMode === "intro") {
      this.session.stage = "select";
      this.showScreen("workbench");
      return;
    }
    this.showScreen("quiz");
  }

  confirmCableType(form) {
    const formData = new FormData(form);
    const selected = formData.get("cableType");
    if (!selected) return;
    if (selected !== this.chapter.expectedCableType) {
      this.session.typeMistakes += 1;
      this.openMentorHint(
        "Pilihan belum tepat. Cek lagi perangkat yang disebut klien, lalu sesuaikan jenis kabelnya.",
      );
      return;
    }
    this.session.typeChoice = selected;
    this.session.stage = "strip";
    this.audio.unlock();
    this.showToast(`Tipe ${typeLabel(selected)} dipilih. Mulai kupas jaket kabel.`, "success");
    this.renderScreen();
  }

  handleStripInput(input) {
    const value = Number(input.value);
    this.session.stripProgress = value / 100;
    this.updateStage({ stripProgress: this.session.stripProgress });
    const meter = document.getElementById("strip-value");
    const next = document.getElementById("strip-next");
    const ready = document.getElementById("strip-ready");
    if (meter) meter.textContent = `${value}%`;
    if (value >= 100) {
      if (!this.session.stripSoundPlayed) {
        this.session.stripSoundPlayed = true;
        this.audio.strip();
      }
      this.session.stripped = true;
      if (next) next.disabled = false;
      if (ready) ready.textContent = "Jaket sudah terkelupas. Delapan inti kabel siap diurutkan.";
    } else {
      this.session.stripped = false;
      if (next) next.disabled = true;
      if (ready) ready.textContent = "Jaket belum terkelupas penuh.";
    }
  }

  finishStripping() {
    if (!this.session.stripped) return;
    this.audio.select();
    this.session.stage = "sortA";
    this.showToast("Jaket terkelupas. Urutkan ujung A dari pin 1 sampai 8.", "success");
    this.renderScreen();
  }

  selectWire(index) {
    if (!Number.isFinite(index)) return;
    if (this.wireSelection === null) {
      this.wireSelection = index;
      this.audio.select();
      this.renderScreen({ focusHeading: false });
      this.panel.querySelector(`.wire-slot[data-index="${index}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (this.wireSelection === index) {
      this.wireSelection = null;
      this.audio.click();
      this.renderScreen({ focusHeading: false });
      this.panel.querySelector(`.wire-slot[data-index="${index}"]`)?.focus({ preventScroll: true });
      return;
    }
    const from = this.wireSelection;
    this.wireSelection = null;
    this.swapWires(from, index);
  }

  swapWires(from, to) {
    const isA = this.session.stage === "sortA";
    const key = isA ? "endA" : "endB";
    const order = [...this.session[key]];
    [order[from], order[to]] = [order[to], order[from]];
    this.session[key] = order;
    this.session.lastTest = null;
    this.audio.select();
    this.renderScreen({ focusHeading: false });
    this.panel.querySelector(`.wire-slot[data-index="${to}"]`)?.focus({ preventScroll: true });
    this.showToast(`Pin ${from + 1} ditukar dengan pin ${to + 1}.`, "info");
  }

  beginCrimp() {
    if (this.crimping) return;
    const isA = this.session.stage === "sortA";
    this.crimping = true;
    this.session.stage = isA ? "crimpA" : "crimpB";
    this.audio.crimp();
    bus.emit("stage:effect", { type: "crimp" });
    this.renderScreen({ focusHeading: false });
    window.clearTimeout(this.crimpTimer);
    this.crimpTimer = window.setTimeout(
      () => {
        this.crimping = false;
        if (isA) {
          this.session.crimpedA = true;
          this.session.stage = "sortB";
          this.showToast("Ujung A terkunci. Lanjut urutkan ujung B.", "success");
        } else {
          this.session.crimpedB = true;
          this.session.stage = "test";
          this.showToast("Kedua ujung terkunci. Sekarang uji kabelnya.", "success");
        }
        this.renderScreen({ focusHeading: false });
      },
      this.reduceMotion ? 90 : 720,
    );
  }

  runTest() {
    if (this.session.testRunning) return;
    const result = validateCable(
      this.session.endA,
      this.session.endB,
      this.session.typeChoice,
      this.chapter.expectedCableType,
    );
    const mapping = pinMapping(this.session.endA, this.session.endB);
    const expected = expectedMapping(this.chapter.expectedCableType);
    const mismatch = mapping.some((target, index) => target !== expected[index]);
    const token = ++this.testToken;
    this.clearTestTimers();
    this.testToken = token;
    this.session.testRunning = true;
    this.session.lastTest = null;
    this.testPin = 0;
    this.testerVisual = {
      master: Array(8).fill(false),
      remote: Array(8).fill(false),
      caption: "Menguji pin 1",
      error: false,
    };
    this.renderScreen({ focusHeading: false });

    const delay = this.reduceMotion ? 70 : 210;
    const step = (pin) => {
      if (token !== this.testToken) return;
      this.testPin = pin;
      this.testerVisual = {
        master: Array.from({ length: 8 }, (_, index) => index <= pin),
        remote: Array.from({ length: 8 }, (_, index) => index <= pin),
        caption: `Menguji pin ${pin + 1} dari 8`,
        error: false,
      };
      this.audio.beep(pin, "good");
      this.session.lastTest = null;
      this.renderScreen({ focusHeading: false });
      if (pin < 7) {
        const timer = window.setTimeout(() => step(pin + 1), delay);
        this.testTimers.push(timer);
      } else {
        const finish = window.setTimeout(() => {
          if (token !== this.testToken) return;
          this.session.testRunning = false;
          this.session.lastTest = result;
          if (!result.ok) this.session.testFailures += 1;
          this.testerVisual = {
            master: Array(8).fill(true),
            remote: Array(8).fill(true),
            caption: result.ok
              ? "Semua jalur tersambung sesuai pola."
              : mismatch
                ? "Pola lampu remote tidak sesuai urutan."
                : "Ada pin yang belum sesuai standar.",
            error: !result.ok,
          };
          if (result.ok) {
            this.audio.success();
            bus.emit("stage:effect", { type: "flash" });
          } else {
            this.audio.error();
          }
          this.renderScreen({ focusHeading: false });
        }, this.reduceMotion ? 90 : 430);
        this.testTimers.push(finish);
      }
    };

    const start = window.setTimeout(() => step(0), this.reduceMotion ? 30 : 260);
    this.testTimers.push(start);
  }

  fixCable() {
    this.session.stage = "sortA";
    this.session.crimpedA = false;
    this.session.crimpedB = false;
    this.session.testRunning = false;
    this.wireSelection = null;
    this.showToast("Periksa pin yang ditandai, lalu crimp ulang kedua ujung.", "warning");
    this.renderScreen();
  }

  showOutro() {
    this.storyMode = "outro";
    this.lineIndex = 0;
    this.showScreen("story");
  }

  submitQuiz(form) {
    const formData = new FormData(form);
    const value = formData.get("quizAnswer");
    if (value === null) return;
    const answer = Number(value);
    this.session.quizAnswer = answer;
    this.session.quizCorrect = answer === this.chapter.reflectionQuiz.correctIndex;
    this.audio.click();
    this.renderScreen();
  }

  showResult() {
    this.session.stars = this.calculateStars(this.session);
    if (!this.session.saved) {
      this.progress = recordCompletion(this.progress, this.chapter.id, this.session.stars);
      const result = saveProgress(this.progress);
      if (!result.ok) this.showStorageError();
      this.session.saved = true;
      this.audio.unlock();
    }
    this.showScreen("result");
  }

  calculateStars(session) {
    let stars = 1;
    if (session.quizCorrect) {
      if (session.typeMistakes === 0 && session.testFailures === 0 && session.hintsUsed <= 1) {
        stars = 3;
      } else if (session.testFailures <= 1) {
        stars = 2;
      }
    }
    return stars;
  }

  requestMap() {
    if (this.screen === "workbench" || this.screen === "quiz") {
      this.openConfirm({
        kicker: "Keluar dari meja kerja",
        title: "Kembali ke peta chapter?",
        message: "Progres chapter yang sedang berjalan belum disimpan. Kamu harus mengulang dari awal jika keluar sekarang.",
        confirmLabel: "Kembali ke peta",
        danger: true,
        onConfirm: () => this.showScreen("map"),
      });
      return;
    }
    this.showScreen("map");
  }

  openMentorHint(message) {
    this.openDialog({
      kicker: "Bang Raka",
      title: "Cek lagi catatan klien",
      body: `
        <p>${esc(message)}</p>
        <p class="dialog-note">${esc(this.chapter.hint)}</p>
        <div class="dialog-actions">
          <button class="btn btn-primary" type="button" data-close-dialog>Mengerti</button>
        </div>
      `,
    });
  }

  openMemo() {
    if (!this.chapter) return;
    this.openDialog({
      kicker: "Catatan klien",
      title: this.chapter.title,
      body: `
        <p class="dialog-relation">${esc(this.chapter.relation)}</p>
        <p>${esc(this.chapter.clientMemo)}</p>
        <dl class="memo-list">
          <div><dt>Klien</dt><dd>${esc(CHARACTERS[this.chapter.clientId]?.name ?? this.chapter.clientId)}</dd></div>
          <div><dt>Peran</dt><dd>${esc(CHARACTERS[this.chapter.clientId]?.role ?? "")}</dd></div>
          <div><dt>Kebutuhan</dt><dd>Hubungkan perangkat yang disebutkan di catatan ini.</dd></div>
        </dl>
        <div class="dialog-actions">
          <button class="btn btn-primary" type="button" data-close-dialog>Tutup catatan</button>
        </div>
      `,
    });
  }

  openGuide() {
    this.openDialog({
      kicker: "Buku saku",
      title: "Standar warna dan aturan sambungan",
      wide: true,
      body: `
        <div class="guide-grid">
          ${standardCard("T568A")}
          ${standardCard("T568B")}
        </div>
        <section class="rule-block">
          <h3>Aturan memilih kabel</h3>
          <ul>
            <li><strong>Perangkat berbeda jenis:</strong> Straight-through, misalnya PC ke switch.</li>
            <li><strong>Perangkat sejenis:</strong> Crossover, misalnya PC ke PC atau switch ke switch.</li>
            <li><strong>Straight-through:</strong> T568B ke T568B atau T568A ke T568A.</li>
            <li><strong>Crossover:</strong> T568A ke T568B.</li>
          </ul>
        </section>
        <div class="dialog-actions">
          <button class="btn btn-primary" type="button" data-close-dialog>Tutup buku saku</button>
        </div>
      `,
    });
  }

  openHint() {
    if (!this.chapter) return;
    if (this.screen === "workbench") {
      this.session.hintsUsed += 1;
    }
    this.openDialog({
      kicker: "Hint dari Bang Raka",
      title: "Petunjuk susunan",
      wide: true,
      body: `
        <p>${esc(this.chapter.hint)}</p>
        ${
          this.chapter.expectedCableType === "CROSSOVER"
            ? `<div class="guide-grid">${standardCard("T568A", { compact: true })}${standardCard("T568B", { compact: true })}</div>`
            : standardCard("T568B", { compact: true })
        }
        <p class="dialog-note">Hint yang dibuka tercatat untuk perhitungan bintang.</p>
        <div class="dialog-actions">
          <button class="btn btn-primary" type="button" data-close-dialog>Kembali ke meja</button>
        </div>
      `,
    });
  }

  openHelp() {
    this.openDialog({
      kicker: "Cara bermain",
      title: "Alur singkat",
      wide: true,
      body: `
        <ol class="help-list">
          <li>Dengarkan dialog klien. Catat perangkat yang ingin dihubungkan, bukan nama kabelnya.</li>
          <li>Pilih Straight-through untuk perangkat berbeda jenis, atau Crossover untuk perangkat sejenis.</li>
          <li>Kupas jaket kabel, urutkan pin 1 sampai 8, lalu crimp ujung A dan ujung B.</li>
          <li>Uji dengan LAN tester. Jika gagal, perbaiki pin yang ditandai dan uji ulang.</li>
          <li>Jawab kuis refleksi untuk menentukan bintang chapter.</li>
        </ol>
        <section class="rule-block">
          <h3>Kontrol</h3>
          <ul>
            <li>Klik atau ketuk dua kabel untuk menukar posisi. Di desktop, kabel juga bisa diseret.</li>
            <li>Semua tombol bisa dicapai dengan Tab, lalu diaktifkan dengan Enter atau Spasi.</li>
            <li>Dialog bisa ditutup dengan Escape.</li>
          </ul>
        </section>
        <div class="dialog-actions">
          <button class="btn btn-primary" type="button" data-close-dialog>Mulai paham</button>
        </div>
      `,
    });
  }

  confirmResetProgress() {
    this.openConfirm({
      kicker: "Atur ulang",
      title: "Hapus semua progres?",
      message: "Bintang, chapter yang terbuka, dan riwayat penyelesaian akan dihapus dari browser ini.",
      confirmLabel: "Hapus progres",
      danger: true,
      onConfirm: () => {
        const result = resetProgress();
        if (!result.ok) {
          this.showStorageError();
          this.showToast("Progres gagal dihapus.", "error");
          return;
        }
        this.progress = { chapters: {} };
        this.showToast("Progres dihapus. Kamu bisa mulai dari Prolog lagi.", "success");
        this.renderScreen();
      },
    });
  }

  openConfirm({ kicker, title, message, confirmLabel, danger = false, onConfirm }) {
    this.confirmCallback = onConfirm;
    this.openDialog({
      kicker,
      title,
      body: `
        <p>${esc(message)}</p>
        <div class="dialog-actions">
          <button class="btn btn-ghost" type="button" data-dialog-cancel>Batal</button>
          <button class="btn ${danger ? "btn-danger" : "btn-primary"}" type="button" data-dialog-confirm>
            ${esc(confirmLabel)}
          </button>
        </div>
      `,
    });
  }

  openDialog({ kicker, title, body, wide = false }) {
    this.lastFocused = document.activeElement;
    this.dialogKicker.textContent = kicker;
    this.dialogTitle.textContent = title;
    this.dialogBody.innerHTML = body;
    this.dialog.classList.toggle("dialog--wide", wide);
    if (!this.dialog.open) {
      this.dialog.showModal();
    }
  }

  closeDialog() {
    if (this.dialog.open) this.dialog.close();
  }

  exposeDevApi() {
    if (!import.meta.env.DEV) return;
    window.__netcrimp = {
      getState: () => ({
        screen: this.screen,
        chapter: this.chapter?.id ?? null,
        session: this.session ? { ...this.session } : null,
        progress: this.progress,
      }),
      solveCurrentEnd: () => {
        if (!this.session) return null;
        const isA = this.session.stage === "sortA";
        const key = isA ? "endA" : "endB";
        if (this.chapter.expectedCableType === "STRAIGHT") {
          this.session[key] = [...STANDARDS.T568B];
        } else {
          this.session[key] = isA ? [...STANDARDS.T568A] : [...STANDARDS.T568B];
        }
        this.session.lastTest = null;
        this.renderScreen();
        return this.session[key];
      },
      standardFor: (order) => standardFor(order),
    };
  }
}
