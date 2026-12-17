import test from "node:test";
import assert from "node:assert/strict";
import { calendarDays } from "../src/transit-calendar.js";
import { confirmNoPassage, saveTransit } from "../src/digestive.js";

const date = "2024-02-28";
const month = data => calendarDays(data, date, date);
function record(data, hour, types, mode = "simple", kind = "passage") {
  saveTransit(data, {
    kind, occurredAt: date + "T" + hour + ":00:00",
    bristol: { types, mode }, pain: 0, conditionIds: [],
  });
}

test("février bissextile, jour non renseigné et avenir sans création de données", () => {
  const data = {};
  const days = month(data);
  assert.equal(days.length, 29);
  assert.equal(days[27].status, "missing");
  assert.equal(days[28].status, "future");
  assert.deepEqual(data, {});
});

test("l’accident reste visible indépendamment de la déclaration de passage", () => {
  const data = {};
  record(data, "10", [7], "simple", "accident");
  assert.equal(month(data)[27].mark, "?");
  confirmNoPassage(data, date);
  assert.equal(month(data)[27].mark, "Ø");
  record(data, "12", [3,4], "intermediate");
  const day = month(data)[27];
  assert.equal(day.mark, "3–4");
  assert.ok(day.accident);
  assert.equal(day.passages.length, 1);
});

test("trier les heures dans le calendrier sans réordonner les données sauvegardées", () => {
  const data = {};
  record(data, "15", [6]);
  record(data, "08", [3]);
  const before = structuredClone(data);
  assert.equal(month(data)[27].mark, "3·6");
  assert.deepEqual(data, before);
  record(data, "12", [3,4], "distinct");
  assert.equal(month(data)[27].mark, "3×");
  assert.equal(month(data)[27].events.length, 3);
});
