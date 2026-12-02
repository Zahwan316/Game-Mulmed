export const WIRE_COLORS = {
  WG: { id: "WG", name: "Putih-Hijau", code: "PH", primary: "#f7f1e3", stripe: "#2f9e62" },
  G: { id: "G", name: "Hijau", code: "H", primary: "#2f9e62", stripe: null },
  WO: { id: "WO", name: "Putih-Oranye", code: "PO", primary: "#f7f1e3", stripe: "#df6b2c" },
  B: { id: "B", name: "Biru", code: "B", primary: "#2e6fb3", stripe: null },
  WB: { id: "WB", name: "Putih-Biru", code: "PB", primary: "#f7f1e3", stripe: "#2e6fb3" },
  O: { id: "O", name: "Oranye", code: "O", primary: "#df6b2c", stripe: null },
  WC: { id: "WC", name: "Putih-Cokelat", code: "PC", primary: "#f7f1e3", stripe: "#7a4b2a" },
  C: { id: "C", name: "Cokelat", code: "C", primary: "#7a4b2a", stripe: null },
};

export const WIRE_IDS = Object.keys(WIRE_COLORS);

export const STANDARDS = {
  T568A: ["WG", "G", "WO", "B", "WB", "O", "WC", "C"],
  T568B: ["WO", "O", "WG", "B", "WB", "G", "WC", "C"],
};

export const CABLE_TYPES = {
  STRAIGHT: {
    id: "STRAIGHT",
    label: "Straight-through",
    shortLabel: "Straight",
    deviceNote: "Perangkat berbeda jenis, seperti PC ke switch.",
  },
  CROSSOVER: {
    id: "CROSSOVER",
    label: "Crossover",
    shortLabel: "Crossover",
    deviceNote: "Perangkat sejenis, seperti PC ke PC atau switch ke switch.",
  },
};

export function wire(id) {
  return WIRE_COLORS[id];
}
