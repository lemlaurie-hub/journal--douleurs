import { validateData } from "./transfer.js";
import { transactData } from "./transactions.js";
import { reclassifyKnownV3Items } from "./catalog.js";
import { validateDigestive } from "./digestive.js";
import { normalizeConfig } from "./criteria.js";
import { validateEpisodeExtensions } from "./episodes.js";

// Couche de stockage unique de la V4.
// Toute lecture/écriture des données locales passe par ce fichier.

// La clé V4 reste distincte de la V3 : lire ou enregistrer ici ne modifie pas
// la base historique de l'ancienne application.
const STORAGE_KEY = "journalSante.v4";
const SCHEMA_VERSION = 1;
// Une erreur de lecture bloque les écritures jusqu'au prochain chargement réussi.
// Le JSON original reste ainsi récupérable au lieu d'être remplacé par une base vide.
let storageReadFailed = false;
// La chaîne exacte sert de révision, sans ajouter de champ aux anciens journaux.
let revision = null;

export function readSource() {
  return localStorage.getItem(STORAGE_KEY);
}

export function isStale() {
  return revision !== readSource();
}

// Deux pages peuvent partir de la même révision. Le verrou couvre la comparaison
// ET l’écriture. La seconde page doit garder sa fiche si la première a écrit.
export function withJournalLock(action) {
  if (globalThis.navigator?.locks?.request)
    return navigator.locks.request(STORAGE_KEY, action);
  // Sur un ancien navigateur, la comparaison protège des révisions périmées,
  // mais ne peut pas garantir l’exclusion de deux écritures simultanées.
  return action();
}

/** Valeurs par défaut d'une installation sans données V4. */
function createEmptyData() {
  return {
    schemaVersion: SCHEMA_VERSION,
    catalog: [],
    entries: [],
    settings: {
      theme: "system",
    },
  };
}

/** Lit, normalise et applique uniquement les migrations additives connues. */
export function loadData() {
  storageReadFailed = false;
  try {
    const raw = readSource();
    revision = raw;
    if (raw === null) return createEmptyData();
    const parsed = JSON.parse(raw);

    // Un format inconnu bloque toute écriture : ne pas remplacer l’historique.
    if (parsed.schemaVersion !== SCHEMA_VERSION) {
      console.warn("Version de données inconnue :", parsed.schemaVersion);
      throw new Error("Version de données non prise en charge.");
    }
    if (!Array.isArray(parsed.catalog) || !Array.isArray(parsed.entries)) {
      throw new Error("Catalogue ou historique illisible.");
    }

    const data = {
      ...parsed,
      schemaVersion: SCHEMA_VERSION,
      catalog: Array.isArray(parsed.catalog) ? parsed.catalog : [],
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      settings:
        parsed.settings && typeof parsed.settings === "object"
          ? parsed.settings
          : { theme: "system" },
    };
    // Certaines fiches anciennes omettent les niveaux. Seule la vue de
    // validation les complète, sans réécrire la source ni inventer de valeur.
    validateData({ ...data, entries: data.entries.map(entry => ({ levels: [], ...entry })) });

    // Correction additive et idempotente : les migraines exactes importées de
    // la V3 deviennent des symptômes. Les observations et leurs dates restent intactes.
    const migration = structuredClone(data);
    if (reclassifyKnownV3Items(migration) > 0) {
      try {
        // Même frontière que les saisies : pas de catalogue migré uniquement
        // en mémoire si le quota empêche de l'enregistrer. La source reste lisible.
        transactData(
          data,
          (next) => {
            reclassifyKnownV3Items(next);
          },
          saveData,
        );
      } catch (error) {
        console.warn(
          "Reclassement des migraines différé : sauvegarde impossible.",
          error,
        );
      }
    }
    return data;
  } catch (error) {
    storageReadFailed = true;
    console.error("Impossible de lire les données locales.", error);
    return createEmptyData();
  }
}

/** Écrit une forme de données stable sans toucher à la clé de la V3. */
export function saveData(data) {
  if (storageReadFailed) {
    throw new Error(
      "La lecture des données a échoué. Enregistrement bloqué pour préserver l’historique : recharge l’application après récupération de la sauvegarde.",
    );
  }
  validateDigestive(data.digestive);
  data.catalog.forEach((item) => {
    if (item.config !== undefined) normalizeConfig(item.config);
  });
  data.entries.forEach(validateEpisodeExtensions);
  const safeData = {
    ...data,
    schemaVersion: SCHEMA_VERSION,
    catalog: Array.isArray(data.catalog) ? data.catalog : [],
    entries: Array.isArray(data.entries) ? data.entries : [],
    settings:
      data.settings && typeof data.settings === "object"
        ? data.settings
        : { theme: "system" },
  };

  const serialized = JSON.stringify(safeData);
  if (isStale())
    throw new Error("Une autre fenêtre a modifié le journal. Garde cette fiche ouverte, copie ta saisie puis recharge avant de la reprendre.");
  localStorage.setItem(STORAGE_KEY, serialized);
  revision = serialized;
}

/** Expose la clé pour les tests sans la dupliquer dans leurs fixtures. */
export function getStorageKey() {
  return STORAGE_KEY;
}

export function hasStorageReadError() {
  return storageReadFailed;
}
