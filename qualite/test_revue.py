"""Tester les refus dans un dépôt jetable. Les avis fictifs restent dans ce dépôt."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

def essais(d):
    def lancer(*args, succes=True):
        sortie = subprocess.run(args, cwd=d, capture_output=True, text=True)
        if (sortie.returncode == 0) != succes:
            raise RuntimeError(sortie.stdout + sortie.stderr)
        return sortie.stdout

    def controler(*options, succes=False):
        return lancer(sys.executable, "qualite/revue.py", *options, succes=succes)

    lancer("git", "init", "-q")
    (d / "qualite").mkdir()
    shutil.copy(Path(__file__).with_name("revue.py"), d / "qualite")
    for nom in ("README_LEON.md", "ROADMAP.md", "AGENTS.md"):
        (d / nom).write_text("Exemple")
    lancer("git", "add", ".")
    controler()
    modele = json.loads(controler("--preparer", succes=True))
    def sauver():
        (d / "qualite/avis.json").write_text(json.dumps(modele), encoding="utf-8")
    sauver()
    controler()
    for avis in modele["avis"].values():
        avis.update(etat="validé", preuve="Essai fictif", limites="Simulation")
    sauver()
    lancer("git", "add", "qualite/avis.json")
    controler(succes=True)
    avis = modele["avis"]["testeur"]
    avis["etat"] = "en écart"
    sauver()
    controler()
    lancer("git", "add", "qualite/avis.json")
    controler()
    avis["etat"] = "validé"
    sauver()
    lancer("git", "add", "qualite/avis.json")
    controler(succes=True)
    (d / "oubli.cs").write_text("exemple")
    controler()
    (d / "oubli.cs").unlink()
    (d / "AGENTS.md").write_text("Changement")
    controler()
    lancer("git", "add", "AGENTS.md")
    controler()
    print("Contrôles du formulaire réussis.")

if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as temporaire:
        essais(Path(temporaire))
