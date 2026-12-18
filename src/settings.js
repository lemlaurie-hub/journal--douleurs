// Les paramètres sont une vue du catalogue. On n’y recopie aucune observation.
// Les seules écritures passent par transact, comme les saisies du journal.
import {
  getFamilyLabel, getKindLabel, isItemInModule, settingsItems, toggleSettingsItem,
} from "./catalog.js";
import { BODY_MAP_GROUPS, BODY_MAP_REGIONS, defaultZone, originalBinding } from "./body-map.js";
import { BRISTOL } from "./digestive.js";
import { DIGESTIVE_PRESETS } from "./criteria.js";
import { openDialog, closeDialog } from "./dialogs.js";
import { openCatalogDialog, positionFigure } from "./ui.js";

const modules = {
  rhumatologie: "Rhumatologie",
  digestif: "Digestif",
  "symptomes-evenements": "Symptômes et événements",
};
const pages = {
  ...modules, backup: "Sauvegarde et restauration",
  privacy: "Confidentialité et stockage", about: "À propos",
};
const anatomy = {
  neck: "Tête et cou", shoulder: "Épaules", trunk: "Dos et thorax",
  arm: "Bras et coudes", hand: "Mains et poignets", hip: "Bassin et hanches",
  leg: "Jambes et genoux", foot: "Pieds et chevilles",
};

function node(tag, label, style = "") {
  const element = document.createElement(tag);
  element.textContent = label;
  element.className = style;
  return element;
}

// « nausée » et « nausee » doivent trouver la même fiche sur le clavier mobile.
const fold = text => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

// Avant les rattachements explicites, la carte reconnaissait les zones par
// leur nom. Respecter cette règle sans déduire le côté d’une ancienne douleur.
function locations(item) {
  if (item.family !== "rhumatologie" || item.kind !== "zone") return [];
  if (item.bodyMap) return item.bodyMap.regions;
  return defaultZone(item)?.positions.map(position => position.region) || [];
}

function groupName(item, section, regions) {
  if (item.active === false) return "Éléments désactivés";
  if (!section)
    return Object.entries(modules).find(([key]) => isItemInModule(item, key))[1];
  if (section !== "rhumatologie" || item.kind !== "zone")
    return item.kind === "evenement" ? "Événements" : "Symptômes";
  const key = Object.keys(anatomy).find(id =>
    BODY_MAP_GROUPS[id].regions.includes(regions[0]));
  return anatomy[key] || "Zones sans rattachement";
}

export function setupSettings(data, transact, origin, exportBackup, importBackup) {
  const $ = id => document.getElementById(id);
  const dialog = $("settings-dialog");
  const list = $("catalog-list");
  const search = $("settings-search");
  const message = $("settings-message");
  message.tabIndex = -1;
  const map = $("settings-map");
  const state = { region: null, view: "front" };
  let section = null;
  let homeScroll = 0;

  // Le dessin est déplacé temporairement plutôt que dupliqué. Les identifiants
  // SVG restent uniques et les clics ne passent pas par la fiche de saisie.
  const figure = document.querySelector("#body-map .body-figure");
  const anchor = document.createComment("Emplacement de la carte de saisie");
  figure.before(anchor);
  function restoreFigure() {
    if (map.contains(figure)) anchor.after(figure);
  }
  function drawFigure() {
    if (!map.open || map.hidden) return;
    if (!map.contains(figure)) $("settings-figure").append(figure);
    positionFigure(figure, state);
    map.querySelectorAll("[data-view-choice]").forEach(button => {
      const current = button.dataset.viewChoice === state.view;
      button.setAttribute("aria-pressed", String(current));
      button.classList.toggle("is-active", current);
    });
  }

  function showPage(key) {
    if (!section && key) homeScroll = dialog.scrollTop;
    section = key;
    state.region = null;
    state.view = "front";
    restoreFigure();
    dialog.querySelectorAll("details").forEach(group => group.open = false);
    $("settings-title").textContent = pages[key] || "Paramètres";
    $("settings-all").hidden = !key;
    $("settings-home-label").hidden = Boolean(key);
    $("settings-menu").hidden = Boolean(key);
    for (const id of ["backup", "privacy", "about", "digestif"])
      $("settings-" + id).hidden = key !== id;
    map.hidden = key !== "rhumatologie";
    $("settings-find").hidden = Boolean(key && !modules[key]);
    search.value = "";
    search.placeholder = key ? "Rechercher dans cette rubrique" : "Rechercher dans tous les suivis";
    $("settings-create").hidden = !modules[key];
    $("settings-create").textContent = key === "rhumatologie"
      ? "+ Créer une zone ou un symptôme" : "+ Créer un symptôme ou événement";
    list.replaceChildren();
    renderList();
    dialog.scrollTop = key ? 0 : homeScroll;
    $("settings-title").focus({ preventScroll: true });
  }

  function rowFor(item) {
    const row = node("div", "", "setting-item");
    const edit = node("button", "");
    edit.dataset.editCatalog = item.id;
    const preset = item.presetKey || (item.family === "digestif" &&
      DIGESTIVE_PRESETS.some(p => fold(p.label) === fold(item.label)));
    const meta = section ? [] : [getKindLabel(item.kind)];
    if (!section) meta.unshift(getFamilyLabel(item.family));
    if (item.family === "digestif") meta.push(preset ? "Prédéfini" : "Personnalisé");
    const original = originalBinding(item);
    const binding = item.bodyMap || original;
    if (item.kind === "zone") {
      meta.push(!original ? "Zone personnalisée" : item.bodyMap
        ? "Zone prédéfinie · Rattachement personnalisé" : "Zone prédéfinie");
    }
    if (binding) {
      meta.push(binding.regions.map(id => BODY_MAP_REGIONS[id].name).join(", "));
      meta.push(binding.surfaces.map(v => v === "front" ? "face" : "dos").join(" / "));
    }
    edit.append(node("strong", item.label));
    if (meta.length) edit.append(node("small", meta.join(" · ")));
    edit.onclick = () => openCatalogDialog({ item, locked: !data.catalog.some(row => row.id === item.id) });
    const toggle = node("button", item.active === false ? "Réactiver" : "Désactiver", "setting-toggle");
    toggle.setAttribute("aria-label", toggle.textContent + " " + item.label);
    toggle.onclick = async () => {
      try {
        const updated = await transact(next => toggleSettingsItem(next, item.id));
        renderList();
        message.textContent = updated.active
          ? "De nouveau disponible · " + updated.label
          : "Masqué des nouvelles saisies · " + updated.label + ". Historique conservé.";
        message.focus({ preventScroll: true });
      } catch (error) {
        message.textContent = error.message;
        message.focus();
      }
    };
    row.append(edit, toggle);
    return row;
  }

  function renderList() {
    const query = fold(search.value);
    const scroll = dialog.scrollTop;
    // Un changement de nom ou d’état ne doit pas refermer les autres groupes.
    const expanded = new Map([...list.querySelectorAll("details")].map(d => [d.dataset.group, d.open]));
    list.replaceChildren();
    message.textContent = "";
    $("settings-menu").hidden = Boolean(section || query);
    if (!modules[section] && (section || !query)) return;
    drawFigure();
    const groups = new Map();
    for (const item of settingsItems(data)) {
      if (!isItemInModule(item, section)) continue;
      const regions = locations(item);
      if (state.region) {
        if (!regions.includes(state.region)) continue;
        const visible = item.bodyMap
          ? item.bodyMap.surfaces.includes(state.view)
          : defaultZone(item)?.positions.some(p => p.view === state.view && p.region === state.region);
        if (!visible) continue;
      }
      const name = groupName(item, section, regions);
      const terms = [item.label, name, defaultZone(item)?.label, getKindLabel(item.kind), getFamilyLabel(item.family),
        ...regions.map(id => BODY_MAP_REGIONS[id].name)];
      if (!fold(terms.join(" ")).includes(query)) continue;
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(item);
    }
    if (state.region) message.textContent = BODY_MAP_REGIONS[state.region].name + (state.view === "front" ? " · Face " : " · Dos ");
    if (!groups.size) message.textContent += query ? "Aucun résultat." : "Aucun élément enregistré ici.";
    const order = [...Object.values(anatomy), "Zones sans rattachement", "Symptômes", "Événements", "Éléments désactivés"];
    for (const [name, items] of [...groups].sort(([a],[b]) => order.indexOf(a) - order.indexOf(b))) {
      const group = node("details", "");
      group.dataset.group = name;
      group.open = Boolean(query || state.region) ||
        (expanded.get(name) ?? (section !== "rhumatologie" && name !== "Éléments désactivés"));
      group.append(node("summary", name + " (" + items.length + ")"));
      for (const item of items.sort((a,b) => a.label.localeCompare(b.label, "fr")))
        group.append(rowFor(item));
      list.append(group);
    }
    dialog.scrollTop = scroll;
  }

  $("open-settings").onclick = () => {

    homeScroll = 0;
    section = null;
    search.value = "";
    openDialog(dialog);
    showPage(origin());
  };
  $("settings-all").onclick = () => showPage(null);
  $("close-settings").onclick = () => closeDialog(dialog, { saved: true });
  dialog.addEventListener("close", restoreFigure);
  dialog.querySelectorAll("[data-section]").forEach(button =>
    button.onclick = () => showPage(button.dataset.section));
  search.oninput = () => {
    state.region = null;
    renderList();
  };
  map.ontoggle = () => {
    if (!map.open) {
      restoreFigure();
      state.region = null;
    }
    if (dialog.open && section === "rhumatologie") renderList();
  };
  map.onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.viewChoice) state.view = button.dataset.viewChoice;
    else {
      state.region = button.dataset.bodyRegion || null;
      search.value = "";
    }
    renderList();
    if (state.region) list.scrollIntoView({ block: "nearest" });
  };
  $("settings-create").onclick = () => openCatalogDialog({
    family: section, locked: true,
    bindingHint: state.region ? { regions: [state.region], surfaces: [state.view] } : null,
  });
  document.addEventListener("catalog-saved", event => {
    if (!dialog.open) return;
    renderList();
    message.textContent = "Enregistré · " + event.detail.label;
  });
  // La notification habituelle se trouve derrière la fenêtre modale.
  // Afficher aussi le résultat du transfert dans la rubrique ouverte.
  $("settings-export").onclick = () => {
    exportBackup();
    message.textContent = $("toast").textContent;
  };
  $("settings-import").onchange = async event => {
    await importBackup(event);
    if (section === "backup" && !$("toast").hidden)
      message.textContent = $("toast").textContent;
  };
  $("settings-version").textContent = $("settings-release").textContent = $("app-version").textContent;
  BRISTOL.forEach((description, i) => {
    const row = node("div", "", "setting-bristol");
    const image = node("img", "");
    image.src = "./images/bristol-" + (i + 1) + ".webp";
    image.alt = "";
    row.append(image, node("span", (i + 1) + " · " + description));
    $("settings-bristol").append(row);
  });
}
