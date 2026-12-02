import test from "node:test";
import assert from "node:assert/strict";
import { STANDARDS, WIRE_IDS } from "../src/data/wire.js";
import {
  cableTypeFor,
  expectedMapping,
  pinMapping,
  sameOrder,
  shuffleWires,
  standardFor,
  validateCable,
  wireNames,
} from "../src/lib/cable.js";

test("sameOrder compares order, not just members", () => {
  assert.equal(sameOrder(["a", "b"], ["a", "b"]), true);
  assert.equal(sameOrder(["a", "b"], ["b", "a"]), false);
  assert.equal(sameOrder(["a"], ["a", "b"]), false);
});

test("detects T568A and T568B standards", () => {
  assert.equal(standardFor(STANDARDS.T568A), "T568A");
  assert.equal(standardFor(STANDARDS.T568B), "T568B");
  assert.equal(standardFor([...STANDARDS.T568B].reverse()), null);
});

test("classifies straight, crossover, and invalid terminations", () => {
  assert.equal(cableTypeFor(STANDARDS.T568B, STANDARDS.T568B), "STRAIGHT");
  assert.equal(cableTypeFor(STANDARDS.T568A, STANDARDS.T568A), "STRAIGHT");
  assert.equal(cableTypeFor(STANDARDS.T568A, STANDARDS.T568B), "CROSSOVER");
  assert.equal(cableTypeFor(STANDARDS.T568B, STANDARDS.T568A), "CROSSOVER");
  assert.equal(cableTypeFor(STANDARDS.T568A, [...STANDARDS.T568B].reverse()), "INVALID");
});

test("maps pin positions and expected mission patterns", () => {
  assert.deepEqual(pinMapping(STANDARDS.T568A, STANDARDS.T568B), [2, 5, 0, 3, 4, 1, 6, 7]);
  assert.deepEqual(pinMapping(STANDARDS.T568B, STANDARDS.T568B), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(expectedMapping("STRAIGHT"), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(expectedMapping("CROSSOVER"), [2, 5, 0, 3, 4, 1, 6, 7]);
});

test("accepts valid straight-through cables in both standards", () => {
  const aResult = validateCable(STANDARDS.T568A, STANDARDS.T568A, "STRAIGHT");
  const bResult = validateCable(STANDARDS.T568B, STANDARDS.T568B, "STRAIGHT");

  assert.equal(aResult.ok, true);
  assert.equal(bResult.ok, true);
  assert.equal(aResult.actualType, "STRAIGHT");
  assert.equal(bResult.actualType, "STRAIGHT");
  assert.deepEqual(aResult.errors, []);
});

test("accepts valid crossover cables in both directions", () => {
  const abResult = validateCable(STANDARDS.T568A, STANDARDS.T568B, "CROSSOVER");
  const baResult = validateCable(STANDARDS.T568B, STANDARDS.T568A, "CROSSOVER");

  assert.equal(abResult.ok, true);
  assert.equal(baResult.ok, true);
  assert.equal(abResult.actualType, "CROSSOVER");
  assert.equal(baResult.actualType, "CROSSOVER");
  assert.deepEqual(abResult.mapping, [2, 5, 0, 3, 4, 1, 6, 7]);
});

test("rejects a straight cable when the crossover mission is active", () => {
  const result = validateCable(STANDARDS.T568B, STANDARDS.T568B, "STRAIGHT", "CROSSOVER");

  assert.equal(result.ok, false);
  assert.equal(result.actualType, "STRAIGHT");
  assert.equal(result.errors[0].end, "mission");
  assert.match(result.message, /membutuhkan Crossover/);
});

test("rejects crossed ends for a straight mission", () => {
  const result = validateCable(STANDARDS.T568A, STANDARDS.T568B, "CROSSOVER", "STRAIGHT");

  assert.equal(result.ok, false);
  assert.equal(result.actualType, "CROSSOVER");
  assert.match(result.message, /membutuhkan Straight-through/);
});

test("reports the pins that need to be checked", () => {
  const swapped = [...STANDARDS.T568B];
  [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
  const result = validateCable(STANDARDS.T568B, swapped, "STRAIGHT");

  assert.equal(result.ok, false);
  assert.equal(result.actualType, "INVALID");
  assert.deepEqual(
    result.errors.map((error) => [error.end, error.pin, error.expected, error.actual]),
    [
      ["B", 1, "WO", "O"],
      ["B", 2, "O", "WO"],
    ],
  );
  assert.match(result.message, /Ujung B pin 1/);
});

test("shuffleWires returns every wire exactly once", () => {
  const shuffled = shuffleWires(() => 0.42);

  assert.equal(shuffled.length, WIRE_IDS.length);
  assert.deepEqual([...shuffled].sort(), [...WIRE_IDS].sort());
});

test("wireNames follows the supplied pin order", () => {
  assert.deepEqual(wireNames(["WO", "O"]), ["Putih-Oranye", "Oranye"]);
});
