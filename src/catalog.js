import { normalizeBodyMap, defaultZone, missingZones, originalBinding } from "./body-map.js";
import { DIGESTIVE_PRESETS, normalizeConfig } from "./criteria.js";

// Gestion centralisée du catalogue d'éléments de suivi.
// Une seule fonction crée un élément, quel que soit l'écran qui l'appelle.

const ALLOWED_FAMILIES = [
  "rhumatologie",
  "digestif",
  "symptomes-evenements",
  "neurologique",
  "general",
  "autre",
];
const ALLOWED_KINDS = ["zone", "symptome", "evenement"];

/** Produit un identifiant unique avec un secours pour les navigateurs anciens. */
function createId(prefix) {
  if (globalThis.crypto?.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Valide puis ajoute un élément réutilisable par plusieurs observations. */
export function createCatalogItem(data, input) {
  const label = String(input.label || "").trim();
  const family = String(input.family || "").trim();
  const kind = String(input.kind || "").trim();
  const bodyMap = normalizeBodyMap(input.bodyMap);
  const config =
    input.config === undefined ? undefined : normalizeConfig(input.config);
  if (family === "digestif" && kind === "zone")
    throw new Error("Choisis Symptôme ou Événement dans Digestif.");
  if (bodyMap && (family !== "rhumatologie" || kind !== "zone")) {
    throw new Error(
      "Le rattachement au bonhomme est réservé aux zones Rhumato.",
    );
  }

  if (!label) {
    throw new Error("Le nom de l’élément est obligatoire.");
  }

  if (!ALLOWED_FAMILIES.includes(family)) {
    throw new Error("La famille choisie n’est pas valide.");
  }

  if (!ALLOWED_KINDS.includes(kind)) {
    throw new Error("Le type choisi n’est pas valide.");
  }

  const duplicate = data.catalog.some(
    (item) =>
      item.label.toLocaleLowerCase("fr") === label.toLocaleLowerCase("fr") &&
      item.family === family &&
      item.kind === kind,
  );

  if (duplicate) {
    throw new Error("Cet élément existe déjà dans cette catégorie.");
  }

  const item = {
    id: createId("item"),
    label,
    family,
    kind,
    createdAt: new Date().toISOString(),
  };

  if (input.presetKey) item.presetKey = input.presetKey;
  if (bodyMap) item.bodyMap = bodyMap;
  if (config) item.config = config;
  data.catalog.push(item);
  return item;
}

/** Cherche un élément par identifiant; renvoie null s'il a disparu. */
export function getCatalogItem(data, itemId) {
  return data.catalog.find((item) => item.id === itemId) || null;
}

/** Met à jour la classification d'un élément sans toucher aux observations liées. */
export function updateCatalogItem(data, itemId, input) {
  const item = getCatalogItem(data, itemId);
  if (!item) throw new Error("Cet élément n’existe plus dans le catalogue.");

  const label = String(input.label || "").trim();
  const family = String(input.family || "").trim();
  const kind = String(input.kind || "").trim();
  const bodyMap = normalizeBodyMap(input.bodyMap);
  const config =
    input.config === undefined ? undefined : normalizeConfig(input.config);
  if (family === "digestif" && kind === "zone")
    throw new Error("Choisis Symptôme ou Événement dans Digestif.");
  if (bodyMap && (family !== "rhumatologie" || kind !== "zone")) {
    throw new Error(
      "Le rattachement au bonhomme est réservé aux zones Rhumato.",
    );
  }

  if (!label) throw new Error("Le nom de l’élément est obligatoire.");
  if (!ALLOWED_FAMILIES.includes(family))
    throw new Error("La famille choisie n’est pas valide.");
  if (!ALLOWED_KINDS.includes(kind))
    throw new Error("Le type choisi n’est pas valide.");

  const duplicate = data.catalog.some(
    (other) =>
      other.id !== itemId &&
      other.label.toLocaleLowerCase("fr") === label.toLocaleLowerCase("fr") &&
      other.family === family &&
      other.kind === kind,
  );
  if (duplicate)
    throw new Error("Cet élément existe déjà dans cette catégorie.");

  Object.assign(item, { label, family, kind });
  if (config) item.config = config;
  if (bodyMap) item.bodyMap = bodyMap;
  else if (
    input.bodyMap !== undefined ||
    family !== "rhumatologie" ||
    kind !== "zone"
  )
    delete item.bodyMap;
  return item;
}

/**
 * Classe uniquement les deux libellés migraine connus de l'import V3.
 * La migration peut être relancée : les éléments déjà déplacés sont ignorés.
 */
export function reclassifyKnownV3Items(data) {
  const migraineLabels = new Set(["migraine", "migraine ophtalmique"]);
  let changed = 0;

  for (const item of data.catalog) {
    if (typeof item.id !== "string" || !item.id.startsWith("item-v3-"))
      continue;
    const label = String(item.label || "")
      .trim()
      .toLocaleLowerCase("fr");
    if (
      !migraineLabels.has(label) ||
      item.family !== "rhumatologie" ||
      item.kind !== "zone"
    )
      continue;
    item.family = "symptomes-evenements";
    item.kind = "symptome";
    changed += 1;
  }
  return changed;
}

/** Regroupe le catalogue pour les écrans qui l'affichent par famille. */
export function getCatalogByFamily(data) {
  return data.catalog.reduce((groups, item) => {
    if (!groups[item.family]) {
      groups[item.family] = [];
    }

    groups[item.family].push(item);
    return groups;
  }, {});
}

export function getFamilyLabel(family) {
  const labels = {
    rhumatologie: "Rhumatologie",
    digestif: "Digestif",
    "symptomes-evenements": "Symptômes / événements",
    neurologique: "Neurologique",
    general: "Général",
    autre: "Autre",
  };

  return labels[family] || "Autre";
}

export function getKindLabel(kind) {
  const labels = {
    zone: "Zone",
    symptome: "Symptôme",
    evenement: "Événement",
  };

  return labels[kind] || "Élément";
}

/** Catalogue et propositions utilisent une identité stable après renommage.
 * Les propositions ne créent aucune observation et ne réécrivent pas le passé. */
export function getDigestiveSymptomChoices(data, includeInactive = false) {
  const existing = data.catalog.filter(
    (item) => item.family === "digestif" && item.kind !== "zone",
  );
  const missing = DIGESTIVE_PRESETS.filter(
    (preset) =>
      !data.catalog.some(
        (item) =>
          item.presetKey === preset.key ||
          (item.family === "digestif" &&
            item.label.toLocaleLowerCase("fr") ===
              preset.label.toLocaleLowerCase("fr")),
      ),
  );
  return [
    ...existing.filter(item => includeInactive || item.active !== false),
    ...missing.map((preset) => ({
      id: `preset:${preset.key}`,
      presetKey: preset.key,
      label: preset.label,
      family: "digestif",
      kind: "symptome",
      config: { version: 1, criteria: [...preset.criteria] },
    })),
  ];
}

/** Rend les propositions configurables avec le moteur ordinaire du catalogue. */
export function ensureDigestivePresets(data) {
  for (const choice of getDigestiveSymptomChoices(data, true)) {
    if (choice.id.startsWith("preset:")) {
      const { id, ...input } = choice;
      createCatalogItem(data, input);
    } else if (!choice.presetKey) {
      const preset = DIGESTIVE_PRESETS.find(
        (p) =>
          p.label.toLocaleLowerCase("fr") ===
          choice.label.toLocaleLowerCase("fr"),
      );
      if (preset) choice.presetKey = preset.key;
    }
  }
}

/** Classement commun aux choix de saisie, à l'historique et aux statistiques.
 * Une famille importée non reconnue reste consultable parmi les événements
 * transversaux, sans réécriture de son nom ou de ses observations. */
export function isItemInModule(item, moduleId) {
  if (!moduleId) return true;
  if (moduleId === "symptomes-evenements")
    return !["rhumatologie", "digestif"].includes(item?.family);
  return item?.family === moduleId;
}

// Les sept propositions sont virtuelles tant qu’on ne les utilise pas.
// Modifier « Nausée » mémorise uniquement cette fiche. Sa clé reste stable
// après renommage pour que la proposition d’origine ne réapparaisse pas.
export function settingsItems(data) {
  const proposals = getDigestiveSymptomChoices(data, true)
    .filter(item => item.id.startsWith("preset:") && !getCatalogItem(data, item.id));
  return [...data.catalog, ...proposals, ...missingZones(data.catalog)];
}

export function saveSettingsItem(data, id, input) {
  const stored = getCatalogItem(data, id);
  const source = stored || settingsItems(data).find(item => item.id === id);
  const original = originalBinding(source);
  // Ne pas enregistrer un rattachement explicite pour une simple modification
  // de nom. Sur la carte, cela créerait une nouvelle cible avec un côté.
  // Pour rétablir l’origine, supprimer seulement la surcharge du catalogue.
  if (original && input.bodyMap &&
      JSON.stringify(normalizeBodyMap(input.bodyMap)) === JSON.stringify(original)) {
    input = { ...input, bodyMap: null };
  }
  if (!stored) {
    const proposal = source;
    if (!proposal) throw new Error("Cet élément n’est plus disponible.");
    const created = createCatalogItem(data, { ...input, presetKey: proposal.presetKey });
    if (defaultZone(proposal)) created.mapDefault = proposal.label;
    return created;
  }
  const preset = stored.family === "digestif" && DIGESTIVE_PRESETS.find(
    p => p.label.toLocaleLowerCase("fr") === stored.label.toLocaleLowerCase("fr"),
  );
  const originalZone = defaultZone(stored);
  const item = updateCatalogItem(data, id, input);
  if (originalZone) item.mapDefault = originalZone.label;
  if (preset && !item.presetKey) item.presetKey = preset.key;
  return item;
}

// L’identifiant reste utilisable par les anciennes fiches et les statistiques.
// Seules les listes de nouvelles saisies masquent les éléments désactivés.
export function toggleSettingsItem(data, id) {
  let item = getCatalogItem(data, id);
  if (!item) {
    const suggestion = settingsItems(data).find(row => row.id === id);
    if (!suggestion) throw new Error("Cet élément n’est plus disponible.");
    item = createCatalogItem(data, suggestion);
  }
  item.active = item.active === false;
  return item;
}
