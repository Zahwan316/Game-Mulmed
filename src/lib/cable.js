import { STANDARDS, WIRE_COLORS, WIRE_IDS } from "../data/wire.js";

const CROSSOVER_MAP = [2, 5, 0, 3, 4, 1, 6, 7];

export function sameOrder(a, b) {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

export function standardFor(order) {
  if (sameOrder(order, STANDARDS.T568A)) return "T568A";
  if (sameOrder(order, STANDARDS.T568B)) return "T568B";
  return null;
}

export function cableTypeFor(endA, endB) {
  const standardA = standardFor(endA);
  const standardB = standardFor(endB);
  if (!standardA || !standardB) return "INVALID";
  if (standardA === standardB) return "STRAIGHT";
  return CROSSOVER_MAP.every((targetIndex, sourceIndex) => endB[targetIndex] === endA[sourceIndex])
    ? "CROSSOVER"
    : "INVALID";
}

export function shuffleWires(random = Math.random) {
  const order = [...WIRE_IDS];
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [order[index], order[swapIndex]] = [order[swapIndex], order[index]];
  }
  return order;
}

export function randomWorkOrder(avoidStandards = true, random = Math.random) {
  let order = shuffleWires(random);
  let guard = 0;
  while (avoidStandards && standardFor(order) && guard < 20) {
    order = shuffleWires(random);
    guard += 1;
  }
  return order;
}

export function pinMapping(endA, endB) {
  return endA.map((wireId) => endB.indexOf(wireId));
}

export function expectedMapping(type) {
  if (type === "STRAIGHT") return [0, 1, 2, 3, 4, 5, 6, 7];
  return [...CROSSOVER_MAP];
}

function targetFor(type) {
  if (type === "STRAIGHT") {
    return { A: [...STANDARDS.T568B], B: [...STANDARDS.T568B] };
  }
  return { A: [...STANDARDS.T568A], B: [...STANDARDS.T568B] };
}

function validateStandardPairs(endA, endB, type) {
  if (type !== "STRAIGHT") return false;
  return (
    (sameOrder(endA, STANDARDS.T568A) && sameOrder(endB, STANDARDS.T568A)) ||
    (sameOrder(endA, STANDARDS.T568B) && sameOrder(endB, STANDARDS.T568B))
  );
}

function validateCrossoverPairs(endA, endB, type) {
  if (type !== "CROSSOVER") return false;
  return (
    (sameOrder(endA, STANDARDS.T568A) && sameOrder(endB, STANDARDS.T568B)) ||
    (sameOrder(endA, STANDARDS.T568B) && sameOrder(endB, STANDARDS.T568A))
  );
}

export function validateCable(endA, endB, type, missionType = type) {
  const mapping = pinMapping(endA, endB);
  const actualType = cableTypeFor(endA, endB);
  const standardA = standardFor(endA);
  const standardB = standardFor(endB);
  const meetsPattern =
    validateStandardPairs(endA, endB, type) || validateCrossoverPairs(endA, endB, type);
  const matchesMission = type === missionType;
  const okay = meetsPattern && matchesMission;

  if (okay) {
    return {
      ok: true,
      mapping,
      actualType,
      standardA,
      standardB,
      errors: [],
      message:
        type === "STRAIGHT"
          ? "Semua pin tersambung lurus. Kabel Straight-through siap dipakai."
          : "Pasangan pin kirim dan terima tersilang dengan benar. Kabel Crossover siap dipakai.",
    };
  }

  const target = targetFor(type);
  const errors = [];

  endA.forEach((wireId, index) => {
    if (wireId !== target.A[index]) {
      errors.push({
        end: "A",
        pin: index + 1,
        expected: target.A[index],
        actual: wireId,
      });
    }
  });

  endB.forEach((wireId, index) => {
    if (wireId !== target.B[index]) {
      errors.push({
        end: "B",
        pin: index + 1,
        expected: target.B[index],
        actual: wireId,
      });
    }
  });

  if (!matchesMission) {
    errors.unshift({
      end: "mission",
      pin: 0,
      expected: missionType,
      actual: type,
    });
  }

  const errorText = errors
    .filter((error) => error.end !== "mission")
    .slice(0, 4)
    .map(
      (error) =>
        `Ujung ${error.end} pin ${error.pin} seharusnya ${WIRE_COLORS[error.expected].name}, sekarang ${WIRE_COLORS[error.actual].name}.`,
    );

  let message = "Susunan kabel belum sesuai. Periksa pin yang ditandai.";
  if (actualType === "STRAIGHT" && missionType === "CROSSOVER") {
    message = "Kabel terbaca Straight-through, padahal misi ini membutuhkan Crossover.";
  } else if (actualType === "CROSSOVER" && missionType === "STRAIGHT") {
    message = "Kabel terbaca Crossover, padahal misi ini membutuhkan Straight-through.";
  } else if (errorText.length) {
    message = errorText.join(" ");
  }

  return {
    ok: false,
    mapping,
    actualType,
    standardA,
    standardB,
    errors,
    message,
  };
}

export function wireNames(order) {
  return order.map((id) => WIRE_COLORS[id].name);
}
