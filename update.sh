#!/bin/bash
# Actualiza las publicaciones de FES Colombia y reconstruye el buscador.
# Se ejecuta automáticamente cada lunes a las 9am.

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG="$DIR/update.log"
NODE="/usr/local/bin/node"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG"; }

cd "$DIR"
log "=== Inicio de actualización ==="

# Guardar backup por si algo falla
cp data.json data.json.bak

# Restaurar backup y salir si ocurre un error
cleanup() {
  local code=$?
  if [ $code -ne 0 ]; then
    log "ERROR: La actualización falló (código $code). Restaurando datos anteriores..."
    mv data.json.bak data.json
    log "Datos restaurados. El buscador sigue funcionando con la versión anterior."
  else
    local total
    total=$("$NODE" -e "console.log(JSON.parse(require('fs').readFileSync('./data.json','utf8')).total)" 2>/dev/null)
    rm -f data.json.bak
    log "=== Actualización completada: $total publicaciones en total ==="
  fi
}
trap cleanup EXIT

log "Paso 1/4: Descargando publicaciones principales..."
"$NODE" scraper.js >> "$LOG" 2>&1

log "Paso 2/4: Reclasificando por categorías..."
"$NODE" reclassify.js >> "$LOG" 2>&1

log "Paso 3/4: Descargando publicaciones FES Seguridad..."
"$NODE" scrape-source.js >> "$LOG" 2>&1

log "Paso 4/4: Generando buscador..."
"$NODE" build.js >> "$LOG" 2>&1
