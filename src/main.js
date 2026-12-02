import "@fontsource-variable/fraunces";
import "@fontsource-variable/source-sans-3";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./styles.css";
import { NetCrimpApp } from "./app.js";

function waitForFonts() {
  if (!document.fonts?.load) return Promise.resolve();
  const loads = [
    document.fonts.load('600 48px "Fraunces Variable"'),
    document.fonts.load('700 48px "Fraunces Variable"'),
    document.fonts.load('400 16px "Source Sans 3 Variable"'),
    document.fonts.load('600 16px "IBM Plex Mono"'),
  ];
  return Promise.race([
    Promise.allSettled(loads),
    new Promise((resolve) => window.setTimeout(resolve, 1400)),
  ]);
}

async function start() {
  await waitForFonts();
  const app = new NetCrimpApp();
  await app.boot();
}

start().catch((error) => {
  console.error("NetCrimp gagal dimulai.", error);
  const bootTitle = document.querySelector(".boot-title");
  const bootCopy = document.querySelector(".boot-copy");
  if (bootTitle) bootTitle.textContent = "Aplikasi gagal dimuat";
  if (bootCopy) bootCopy.textContent = "Muat ulang halaman untuk mencoba lagi.";
  const stageFail = document.getElementById("stage-fail");
  if (stageFail) stageFail.hidden = false;
});
