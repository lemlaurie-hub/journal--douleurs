"""Contrôle du dossier de revue. N’exécute pas les tests du logiciel."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROLES = ("developpeur", "controleur", "testeur", "pedagogue")
AVIS = "qualite/avis.json"

def git(*args):
    """Lire le dépôt sans changer l’index ni les fichiers."""
    return subprocess.check_output(["git", *args])

def empreinte():
    """Un avis ne peut pas contenir sa propre empreinte. Exclure ce seul fichier."""
    lignes = git("ls-files", "-s", "-z", "--", ".", ":(exclude)" + AVIS)
    return hashlib.sha256(lignes).hexdigest()

def verifier():
    """Refuser tout avis absent ou rendu sur une autre version du projet."""
    if git("rev-parse", "--show-prefix").strip():
        raise SystemExit("Exécuter à la racine du dépôt.")
    for nom in ("README_LEON.md", "ROADMAP.md", "AGENTS.md"):
        if not git("show", ":" + nom).strip():
            raise SystemExit("Document vide : " + nom)
    inconnus = git("ls-files", "--others", "--exclude-standard", "--", ".", ":(exclude)" + AVIS)
    if inconnus.strip():
        raise SystemExit("Fichiers non suivis à examiner avant la revue.")
    cle = empreinte()
    if sys.argv[1:] == ["--preparer"]:
        avis = {r: {"etat": "non vérifié", "preuve": "", "limites": ""} for r in ROLES}
        print(json.dumps({"empreinte": cle, "avis": avis}, ensure_ascii=False, indent=2))
        return
    if git("diff", "--name-only", "--", ".", ":(exclude)" + AVIS).strip():
        raise SystemExit("Modifications non indexées. Refaire le contrôle après indexation.")
    if not Path(AVIS).exists():
        raise SystemExit("Avis absents. Utiliser --preparer.")
    if not git("ls-files", "--", AVIS).strip() or git("diff", "--name-only", "--", AVIS).strip():
        raise SystemExit("Indexer la version finale de qualite/avis.json avant le contrôle.")
    rapport = json.loads(git("show", ":" + AVIS).decode("utf-8"))
    erreurs = []
    if rapport.get("empreinte") != cle:
        erreurs.append("La révision a changé.")
    for role in ROLES:
        avis = rapport.get("avis", {}).get(role, {})
        if avis.get("etat") != "validé":
            erreurs.append(role + " : " + str(avis.get("etat", "absent")))
        for champ in ("preuve", "limites"):
            valeur = avis.get(champ)
            if not isinstance(valeur, str) or len(valeur.strip()) < 8:
                erreurs.append(role + " : champ manquant " + champ)
    if erreurs:
        raise SystemExit("Revue incomplète ou défavorable\n" + "\n".join(erreurs))
    print("Quatre avis favorables renseignés pour le contenu indexé. Vérifier les preuves avant livraison.")

if __name__ == "__main__":
    verifier()
