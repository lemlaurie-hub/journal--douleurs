// Les formulaires donnent une heure civile sans fuseau. Date peut décaler
// silencieusement 02 h 30 vers 03 h 30 au printemps. Vérifier l’aller-retour
// avant conversion, tout en acceptant les instants ISO déjà enregistrés.
export function observationTime(value, chooseRepeatedHour) {
  const date = new Date(value);
  if (typeof value !== "string" || !Number.isFinite(date.getTime()))
    throw new Error("La date ou l’heure n’est pas valide.");
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(value)) {
    const civil = new Date(+date - date.getTimezoneOffset() * 60000);
    if (civil.toISOString().slice(0, 16) !== value.slice(0, 16))
      throw new Error("Cette heure locale n’existe pas. Vérifie la date et le changement d’heure.");
    // Au retour à l’heure d’hiver, le même cadran correspond à deux instants.
    const tomorrow = new Date(+date + 86400000);
    const shift = tomorrow.getTimezoneOffset() - date.getTimezoneOffset();
    const later = new Date(+date + shift * 60000);
    if (shift > 0 && later.getTimezoneOffset() === tomorrow.getTimezoneOffset()) {
      const choice = chooseRepeatedHour?.();
      if (choice === "2") date.setTime(+later);
      else if (choice !== "1")
        throw new Error("Cette heure existe deux fois. Précise le passage avant ou après le changement d’heure.");
    }
  }
  if (+date > Date.now()) throw new Error("La date ne peut pas être dans le futur.");
  return date.toISOString();
}

// Figer le jour des nouvelles observations comme pour le transit. Ne jamais
// attribuer rétroactivement le fuseau actuel aux anciennes observations.
export function civilDay(value = new Date()) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new Error("Date invalide.");
  return new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function validateCivilDay(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(`${date}T12:00:00Z`)) ||
      new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) !== date) {
    throw new Error("La journée choisie n’est pas valide.");
  }
  return date;
}
