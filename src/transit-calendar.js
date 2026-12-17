import { getDigestive, localDate } from "./digestive.js";

// Les clés sont des jours civils. Une addition de 24 h sauterait parfois
// une date au changement d’heure. Midi local reste dans le bon jour.
function monthDate(key, offset = 0, day = 1) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1 + offset, day, 12);
}

function bristol(event) {
  const { types, mode } = event.bristol;
  return types.join(mode === "intermediate" ? "–" : "+");
}

// Un accident ne permet pas de répondre à la question « passage aux toilettes ? ».
// Regrouper les événements une seule fois, sans créer de nouvelle donnée.
export function calendarDays(data, selected, today = localDate()) {
  const state = getDigestive(data);
  const byDate = new Map();
  for (const event of state.events) {
    if (!byDate.has(event.localDate)) byDate.set(event.localDate, []);
    byDate.get(event.localDate).push(event);
  }
  const none = new Set(state.days.map(d => d.date));
  const count = monthDate(selected, 1, 0).getDate();
  return Array.from({ length: count }, (_, i) => {
    const date = localDate(monthDate(selected, 0, i + 1));
    const events = (byDate.get(date) || []).sort(
      (a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt),
    );
    const passages = events.filter(e => e.kind === "passage");
    const accident = events.length > passages.length;
    const status = passages.length ? "passage" : none.has(date) ? "none"
      : date > today ? "future" : "missing";
    const types = passages.map(bristol).join("·");
    // « 3+4 » est un seul passage à deux aspects, « 3·4 » en représente deux.
    const mark = passages.length ? (types.length > 3 ? passages.length + "×" : types)
      : { none: "Ø", missing: "?", future: "" }[status];
    return { date, events, passages, accident, status, mark };
  });
}

function element(tag, text, className = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function action(label, handler) {
  const button = element("button", label, "button button-secondary button-small");
  button.type = "button";
  button.onclick = handler;
  return button;
}

const longDate = date => new Date(date + "T12:00").toLocaleDateString("fr-FR", {
  weekday: "long", day: "numeric", month: "long",
});

export function setupCalendar(data, commands) {
  const find = id => document.getElementById("cal-" + id);
  const grid = find("grid");
  let selected = localDate();
  let lastToday = selected;

  function choose(date) {
    selected = date;
    render();
    grid.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  find("prev").onclick = () => choose(localDate(monthDate(selected, -1)));
  find("next").onclick = () => choose(localDate(monthDate(selected, 1)));
  find("today").onclick = () => choose(localDate());

  function render() {
    const today = localDate();
    if (selected === lastToday || selected > today) selected = today;
    lastToday = today;
    const days = calendarDays(data, selected, today);
    const start = monthDate(selected);
    find("month").textContent = start.toLocaleDateString("fr-FR", {
      month: "long", year: "numeric",
    });
    find("next").disabled = selected.slice(0, 7) === today.slice(0, 7);
    find("prev").disabled = selected.startsWith("0001-01");
    const focused = grid.contains(document.activeElement);
    grid.replaceChildren();
    for (const name of ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"])
      grid.append(element("small", name));
    days.forEach(({ date, status, accident, passages, mark }, i) => {
      const cell = element("button", i + 1, "cal-" + status);
      cell.type = "button";
      if (!i) cell.style.gridColumnStart = 1 + (start.getDay() + 6) % 7;
      cell.dataset.date = date;
      cell.append(element("b", mark));
      if (accident) cell.append(element("i", "◆"));
      cell.disabled = status === "future";
      cell.setAttribute("aria-pressed", String(selected === date));
      if (date === today) cell.setAttribute("aria-current", "date");
      const summary = passages.length
        ? passages.map(e => "passage Bristol " + bristol(e)).join(", puis ")
        : { none: "aucun passage confirmé", missing: "non renseigné", future: "à venir" }[status];
      cell.setAttribute("aria-label", longDate(date) + ", " + summary + (accident ? ", accident" : ""));
      cell.onclick = () => choose(date);
      grid.append(cell);
    });
    if (focused) grid.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    const gaps = days.filter(day => day.status === "missing");
    const missing = find("missing");
    missing.disabled = !gaps.length;
    missing.textContent = gaps.length
      ? "À renseigner · " + gaps.length + (gaps.length === 1 ? " jour" : " jours") + " →"
      : "Toutes les journées sont renseignées";
    missing.onclick = () => choose((gaps.find(day => day.date > selected) || gaps[0]).date);
    showDetail(days.find(day => day.date === selected));
  }

  function showDetail({ date, status, events, passages }) {
    const box = find("detail");
    box.replaceChildren(element("h3", longDate(date)));
    const count = passages.length;
    box.append(element("p", count ? count + (count > 1 ? " passages" : " passage")
      : status === "none" ? "Aucun passage aux toilettes confirmé." : "Passage aux toilettes non renseigné."));
    for (const event of events) {
      const row = element("article", "", "cal-event");
      const time = new Date(event.occurredAt).toLocaleTimeString("fr-FR", { timeStyle: "short" });
      const name = event.kind === "passage" ? "Passage" : "◆ Accident";
      row.append(element("strong", time + " · " + name + " · Bristol " + bristol(event)));
      const info = event.conditions.map(c => c.label);
      if (event.pain != null) info.unshift("Douleur " + event.pain + "/10");
      if (event.bristol.types.length > 1)
        info.unshift(event.bristol.mode === "distinct" ? "Deux aspects" : "Aspect intermédiaire");
      if (info.length) row.append(element("p", info.join(" · ")));
      if (event.note) row.append(element("p", event.note));
      row.append(action("Modifier", () => commands.edit(event)),
        action("Supprimer", () => commands.remove(event.id)));
      box.append(row);
    }
    if (status === "none") {
      box.append(action("Annuler la confirmation", () => commands.clear(date)),
        element("p", "Ajouter un passage annulera la mention « Aucun ».", "field-help"));
    }
    if (date <= localDate()) {
      box.append(action("+ Ajouter un passage", () => commands.add("passage", date)));
      if (status === "missing")
        box.append(action("Confirmer aucun passage", () => commands.none(date)));
      box.append(action("+ Accident", () => commands.add("accident", date)));
    }
  }
  return render;
}
