#!/bin/bash
# Lanceur Mac : double-clic pour démarrer le site en mode démonstration.
cd "$(dirname "$0")/../app" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js n'est pas installé sur ce Mac. Installez-le depuis https://nodejs.org puis relancez ce fichier."
  read -r -p "Appuyez sur Entrée pour fermer."
  exit 1
fi
node server/index.js --demo
