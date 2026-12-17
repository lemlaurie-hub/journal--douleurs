import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import {
  createIndependentEntries, savePresenceCheck, updateEpisode,
  finishEpisode, getEpisode,
} from "../src/episodes.js";
import { updateEntry } from "../src/entries.js";
import { getHistoryRows, getFollowupRows } from "../src/history.js";
import { observationTime } from "../src/time.js";
import { saveTransit } from "../src/digestive.js";
import { calculateStats } from "../src/stats.js";

const fresh = () => ({
  catalog: [{ id: "zone", family: "rhumatologie", kind: "zone", label: "Zone fictive" }],
  entries: [],
});
const at = hour => `2025-01-03T${hour}:00:00.000Z`;
const input = hour => ({ itemIds: ["zone"], levels: [2], occurredAt: at(hour) });
const add = (data, hour) => createIndependentEntries(data, input(hour))[0].id;

test("la chronologie dépend des heures, même pour une saisie tardive entre deux épisodes", () => {
  for (const order of [[10,11,12],[12,11,10],[10,12,11],[11,12,10],[12,10,11],[11,10,12]]) {
    const data = fresh();
    for (const hour of order) add(data, hour);
    const [latest, middle, first] = getHistoryRows(data).map(row => row.episode);
    assert.equal(first.closure.nextEpisodeAt, at(11));
    assert.equal(first.endedAt, undefined);
    assert.equal(middle.closure.nextEpisodeAt, at(12));
    assert.deepEqual(getFollowupRows(data, Date.parse(at(13))).map(row=>row.episode.id),[latest.id]);
  }
});

test("un doublon de début ne modifie pas une saisie existante", () => {
  const data = fresh();
  add(data,10);
  const before = structuredClone(data);
  assert.throws(() => add(data,10), /déjà/);
  assert.deepEqual(data,before);
});

test("corriger un début ajuste la borne précédente sans inventer de fin", () => {
  const data = fresh();
  const first = add(data,10), next = add(data,12);
  updateEpisode(data,next,null,input(11));
  assert.equal(getEpisode(data,first).closure.nextEpisodeAt, at(11));
  assert.throws(()=>finishEpisode(data,first,null,"2025-01-03T11:30Z"), /dépasserait/);
  assert.equal(getEpisode(data,first).endedAt,undefined);
});

test("un constat précédent empêche de trop avancer le second épisode", () => {
  const data = fresh();
  const first = add(data,10), next = add(data,12);
  savePresenceCheck(data,first,null,input(11));
  const before = structuredClone(data);
  assert.throws(()=>updateEpisode(data,next,null,input(11)),/chevauche/);
  assert.deepEqual(data,before);
});

test("déplacer un constat sur un autre ne signale jamais une fausse réussite", () => {
  const data = fresh(), id = add(data,10);
  const first = savePresenceCheck(data,id,null,input(11));
  savePresenceCheck(data,id,null,input(12));
  assert.throws(()=>savePresenceCheck(data,id,null,input(12),first.id), /déjà/);
  assert.deepEqual(getEpisode(data,id).stillAt,[at(11),at(12)]);
});

test("les deux éditeurs refusent une date future", () => {
  const data = fresh(), id = add(data,10);
  const future = {...input(11), occurredAt: new Date(Date.now()+86400000).toISOString()};
  assert.throws(()=>updateEpisode(data,id,null,future), /futur/);
  assert.throws(()=>updateEntry(data,id,future), /futur/);
  assert.equal(getEpisode(data,id).occurredAt,at(10));
});

test("heure absente et heure répétée à Paris, voyage à Montréal", () => {
  const tz = process.env.TZ;
  try {
    process.env.TZ = "Europe/Paris";
    assert.throws(()=>observationTime("2025-03-30T02:30"), /n’existe pas/);
    assert.throws(()=>observationTime("2025-10-26T02:30"), /deux fois/);
    const first = observationTime("2025-10-26T02:30", () => "1");
    const second = observationTime("2025-10-26T02:30", () => "2");
    assert.equal(Date.parse(second) - Date.parse(first), 3600000);
    const data = fresh(), occurredAt = "2025-01-02T23:30:00Z";
    const [entry] = createIndependentEntries(data,{...input(10),occurredAt});
    savePresenceCheck(data,entry.id,null,{...input(11),occurredAt:"2025-01-02T23:40:00Z"});
    finishEpisode(data,entry.id,null,"2025-01-02T23:50:00Z");
    saveTransit(data,{kind:"passage",occurredAt,bristol:{types:[4]},conditionIds:[],pain:0});
    process.env.TZ = "America/Montreal";
    assert.deepEqual(getHistoryRows(data).map(row=>row.date),["2025-01-03","2025-01-03"]);
    assert.equal(calculateStats(data).activeDays,1);
  } finally {
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  }
});

test("activation hors ligne limitée aux anciens caches du Journal", async () => {
  const removed = [], listeners = {};
  runInNewContext(readFileSync(new URL("../sw.js",import.meta.url),"utf8"),{
    self:{ addEventListener:(name,fn)=>listeners[name]=fn, clients:{claim(){}} },
    caches:{ keys:async()=>["autre-appli","journal-sante-v4-ancien"], delete:key=>removed.push(key) },
  });
  await new Promise(resolve=>listeners.activate({waitUntil:resolve}));
  assert.deepEqual(removed,["journal-sante-v4-ancien"]);
});
