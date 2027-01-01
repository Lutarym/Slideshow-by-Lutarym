#!/bin/sh
# Slideshow by Lutarym Cleanup
#
# Verschiebt oder loescht Bilder, deren Datum im Dateinamen (DD.MM.YYYY) abgelaufen ist.
# Ein Bild wird an seinem Datum noch angezeigt und erst am Folgetag aussortiert.
#
# Aufruf:  sh slideshow_cleanup.sh archive
#          sh slideshow_cleanup.sh delete
#
# Bewusst POSIX-konform gehalten: der Home-Assistant-Container basiert auf Alpine
# und bringt nur /bin/sh (busybox) mit. Deshalb kein bash, kein [[ ]], kein date -d.

# ---------- Einstellungen ----------
BILDER_DIR="/media/Synology/slideshow/bilder"
ARCHIV_DIR="/media/Synology/slideshow/archiv"
LOG="/config/slideshow_cleanup.log"
LOG_MAX_ZEILEN=500
# -----------------------------------

AKTION="${1:-archive}"
SPERRE="/tmp/lutarym_slideshow_cleanup.lock"

log() {
  # Ausgabe zusaetzlich nach stdout, damit sie im Home-Assistant-Log auftaucht
  echo "$(date '+%Y-%m-%d %H:%M:%S') $1" >> "$LOG" 2>/dev/null
  echo "$1"
}

aufraeumen() {
  rmdir "$SPERRE" 2>/dev/null
}

# Gegen gleichzeitige Durchlaeufe, etwa Automation und Handstart zur selben Zeit.
# mkdir ist atomar, anders als das Anlegen einer Datei.
if ! mkdir "$SPERRE" 2>/dev/null; then
  log "ABBRUCH: Ein Durchlauf laeuft bereits"
  exit 0
fi
trap aufraeumen EXIT INT TERM

if [ "$AKTION" != "archive" ] && [ "$AKTION" != "delete" ]; then
  log "ABBRUCH: Unbekannte Aktion '$AKTION', erlaubt sind archive und delete"
  exit 1
fi

if [ ! -d "$BILDER_DIR" ]; then
  log "ABBRUCH: Bildverzeichnis nicht gefunden: $BILDER_DIR"
  exit 1
fi

if [ "$AKTION" = "archive" ]; then
  if [ ! -d "$ARCHIV_DIR" ] && ! mkdir -p "$ARCHIV_DIR" 2>/dev/null; then
    log "ABBRUCH: Archivverzeichnis nicht anlegbar: $ARCHIV_DIR"
    exit 1
  fi
  if [ ! -w "$ARCHIV_DIR" ]; then
    log "ABBRUCH: Keine Schreibrechte im Archivverzeichnis: $ARCHIV_DIR"
    exit 1
  fi
fi

if [ ! -w "$BILDER_DIR" ]; then
  log "ABBRUCH: Keine Schreibrechte im Bildverzeichnis: $BILDER_DIR"
  exit 1
fi

# Fuehrende Null entfernen, damit 08 und 09 nicht als Oktalzahl gelesen werden
ohne_null() {
  wert="${1#0}"
  [ -n "$wert" ] || wert=0
  echo "$wert"
}

ist_schaltjahr() {
  jahr=$1
  [ $((jahr % 4)) -ne 0 ] && return 1
  [ $((jahr % 100)) -ne 0 ] && return 0
  [ $((jahr % 400)) -eq 0 ] && return 0
  return 1
}

# Prueft ein Datum auf Existenz, sortiert also etwa den 31.02. aus
ist_gueltiges_datum() {
  t=$1; m=$2; j=$3
  [ "$j" -ge 1970 ] 2>/dev/null || return 1
  [ "$m" -ge 1 ] && [ "$m" -le 12 ] || return 1
  [ "$t" -ge 1 ] || return 1

  case $m in
    1|3|5|7|8|10|12) grenze=31 ;;
    4|6|9|11)        grenze=30 ;;
    2) if ist_schaltjahr "$j"; then grenze=29; else grenze=28; fi ;;
    *) return 1 ;;
  esac

  [ "$t" -le "$grenze" ]
}

HEUTE=$(date '+%Y%m%d')
LISTE=$(mktemp 2>/dev/null || echo "/tmp/lutarym_slideshow_liste.$$")
VERARBEITET=0
UEBERSPRUNGEN=0
FEHLGESCHLAGEN=0

# -maxdepth 1, damit ein Archiv-Unterordner nicht mitverarbeitet wird
find "$BILDER_DIR" -maxdepth 1 -type f \
  \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' \) > "$LISTE" 2>/dev/null

# Umleitung statt Pipe, damit die Zaehler in dieser Shell erhalten bleiben
while IFS= read -r datei; do
  [ -f "$datei" ] || continue

  name=$(basename "$datei")

  # Datum aus dem Dateinamen loesen; sed ist auch in busybox vorhanden
  teile=$(printf '%s' "$name" | sed -n \
    's/.*\([0-9][0-9]\)\.\([0-9][0-9]\)\.\([0-9][0-9][0-9][0-9]\).*/\1 \2 \3/p')
  [ -n "$teile" ] || continue

  tag_roh=$(echo "$teile" | cut -d' ' -f1)
  monat_roh=$(echo "$teile" | cut -d' ' -f2)
  jahr=$(echo "$teile" | cut -d' ' -f3)

  tag=$(ohne_null "$tag_roh")
  monat=$(ohne_null "$monat_roh")

  if ! ist_gueltiges_datum "$tag" "$monat" "$jahr"; then
    log "UEBERSPRUNGEN (ungueltiges Datum): $name"
    UEBERSPRUNGEN=$((UEBERSPRUNGEN + 1))
    continue
  fi

  dateidatum="${jahr}${monat_roh}${tag_roh}"

  # Noch gueltig, also am Ablauftag selbst weiterhin anzeigen
  [ "$dateidatum" -lt "$HEUTE" ] || continue

  if [ "$AKTION" = "delete" ]; then
    if rm -f -- "$datei" 2>/dev/null; then
      log "GELOESCHT: $name"
      VERARBEITET=$((VERARBEITET + 1))
    else
      log "FEHLER beim Loeschen: $name"
      FEHLGESCHLAGEN=$((FEHLGESCHLAGEN + 1))
    fi
  else
    ziel="$ARCHIV_DIR/$name"
    # Vorhandene Datei im Archiv nicht ueberschreiben
    if [ -e "$ziel" ]; then
      basis="${name%.*}"
      endung="${name##*.}"
      ziel="$ARCHIV_DIR/${basis}_$(date '+%Y%m%d%H%M%S').${endung}"
    fi
    if mv -- "$datei" "$ziel" 2>/dev/null; then
      log "ARCHIVIERT: $name"
      VERARBEITET=$((VERARBEITET + 1))
    else
      log "FEHLER beim Verschieben: $name"
      FEHLGESCHLAGEN=$((FEHLGESCHLAGEN + 1))
    fi
  fi
done < "$LISTE"

rm -f "$LISTE" 2>/dev/null

log "Fertig. Aktion=$AKTION verarbeitet=$VERARBEITET uebersprungen=$UEBERSPRUNGEN fehlgeschlagen=$FEHLGESCHLAGEN"

# Log kuerzen, damit es nicht unbegrenzt waechst
if [ -f "$LOG" ]; then
  zeilen=$(wc -l < "$LOG" 2>/dev/null || echo 0)
  if [ "$zeilen" -gt "$LOG_MAX_ZEILEN" ] 2>/dev/null; then
    tail -n "$LOG_MAX_ZEILEN" "$LOG" > "${LOG}.tmp" 2>/dev/null && mv "${LOG}.tmp" "$LOG" 2>/dev/null
  fi
fi

[ "$FEHLGESCHLAGEN" -eq 0 ] || exit 1
exit 0
