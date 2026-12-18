import test from "node:test";
import assert from "node:assert/strict";
import {
  getDigestiveSymptomChoices, settingsItems, saveSettingsItem, toggleSettingsItem,
} from "../src/catalog.js";
import { getBodyMapOptions } from "../src/body-map.js";
import { createBackup, parseBackup } from "../src/transfer.js";
import { getHistoryRows, getTodayOccurrenceRows } from "../src/history.js";
import { transactData } from "../src/transactions.js";

const fresh = () => ({schemaVersion:1, catalog:[], entries:[], settings:{}});
const rightArm = data => getBodyMapOptions(data.catalog,"arm-right","front");

test("consulter les propositions ne crée ni zone ni symptôme dans le journal", () => {
  const data = fresh();
  const choices = settingsItems(data);
  assert.equal(choices.filter(row=>row.family === "digestif").length,7);
  assert.equal(choices.filter(row=>row.label === "Poignet droit").length,1);
  assert.deepEqual(data,fresh());
});

test("renommer une zone proposée garde son lien anatomique et survit au JSON", () => {
  const data = fresh();
  const old = settingsItems(data).find(item => item.label === "Biceps droit");
  const item = saveSettingsItem(data,old.id,{...old,label:"Zone fictive"});
  assert.equal(data.catalog.length,1);
  const loaded = parseBackup(createBackup(data)).data;
  assert.ok(rightArm(loaded).some(option => option.label === item.label && option.itemId === item.id));
  assert.ok(!rightArm(loaded).some(option => option.label === old.label));
  toggleSettingsItem(loaded,item.id);
  assert.ok(!rightArm(loaded).some(option => option.itemId === item.id));
  toggleSettingsItem(loaded,item.id);
  assert.ok(rightArm(loaded).some(option => option.itemId === item.id));
});

test("un symptôme désactivé reste consultable, sans raccourci de nouvelle occurrence", () => {
  const data = fresh();
  const item = toggleSettingsItem(data,"preset:reflux");
  data.entries.push({id:"exemple",itemIds:[item.id],occurredAt:"2025-01-03T11:00:00Z",levels:[]});
  const now = new Date(data.entries[0].occurredAt);
  assert.equal(getDigestiveSymptomChoices(data).some(i=>i.presetKey==="reflux"),false);
  assert.equal(getTodayOccurrenceRows(data,now).length,0);
  assert.equal(getHistoryRows(data)[0].label,item.label);
  toggleSettingsItem(data,item.id);
  assert.equal(getTodayOccurrenceRows(data,now).length,1);
  assert.equal(data.catalog.length,1);
});

test("un refus de stockage laisse la proposition et le catalogue intacts", () => {
  const data = fresh();
  assert.throws(()=>transactData(data,next=>toggleSettingsItem(next,"preset:nausea"),
    ()=>{throw new Error("Quota fictif");}), /Quota fictif/);
  assert.deepEqual(data,fresh());
});
