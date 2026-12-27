# Lutarym Slideshow Card

![Lutarym Slideshow Card](docs/Slideshow.png)

**Deutsch** · [English](README.en.md) · [Français](README.fr.md) · [日本語](README.ja.md)

Lovelace Card für Bilderslideshows mit automatischem Verfallsdatum.

Bilder werden anhand des Dateinamens (`DD.MM.YYYY.jpg`) automatisch ausgeblendet und bei der Bereinigung archiviert oder gelöscht.

## Voraussetzung

Die NAS-Freigabe muss in Home Assistant als Netzwerkspeicher (Media) eingebunden sein:

**Einstellungen → System → Speicher → Netzwerkspeicher hinzufügen**

Beim Feld "Freigabe" gehört nur der Name des freigegebenen Ordners hinein, ohne Backslashes und ohne IP-Adresse.

## Installation

### HACS

1. HACS → Frontend → Custom Repositories
2. URL: `https://github.com/Lutarym/slideshow-by-Lutarym`
3. Kategorie: Lovelace
4. Installieren und HA neu starten

### Manuell

`lutarym-slideshow-card.js` nach `/config/www/` kopieren.

In `configuration.yaml`:
```yaml
frontend:
  extra_module_url:
    - /local/lutarym-slideshow-card.js
```

## Card im Dashboard

Im Dashboard-Editor "Card hinzufügen" → Lutarym Slideshow.

Alle Einstellungen werden über die UI konfiguriert. Die Card selbst zeigt ausschließlich das Bild.

## Konfiguration

| Option | Typ | Standard | Bereich | Beschreibung |
|--------|-----|----------|---------|--------------|
| `smb_path` | string | | | SMB-Pfad, nur zur Dokumentation (z.B. `\\192.168.10.10\HomeAssistant`) |
| `media_path` | string | | | Bildverzeichnis im HA-Media-Ordner |
| `archive_path` | string | | | Archivverzeichnis |
| `interval_seconds` | number | 30 | 1 bis 3600 | Bildwechsel in Sekunden |
| `image_height` | number | 300 | 50 bis 2000 | Bildhöhe in Pixel |
| `image_fit` | string | contain | contain, cover, fill, none | Skalierung |
| `action` | string | archive | archive, delete | Umgang mit abgelaufenen Bildern |

Werte außerhalb der Bereiche werden automatisch auf die Grenze gesetzt, unbekannte Werte auf den Standard.

## Sprachen

Die Oberfläche ist in Deutsch, Englisch, Französisch und Japanisch verfügbar.

Die Sprache richtet sich automatisch nach der in Home Assistant eingestellten Sprache des jeweiligen Benutzers. Bei jeder anderen Sprache wird Englisch verwendet. Eine Umstellung greift sofort, ohne Neuladen des Dashboards.

## Datumsformat

Dateinamen: `DD.MM.YYYY.jpg`

Beispiele: `26.08.2026.jpg`, `31.12.2025.jpg`, `Foto 08.09.2025 Urlaub.jpg`

Unterstützte Formate: jpg, jpeg, png (Groß- und Kleinschreibung der Endung egal)

Ein Bild wird an seinem Datum noch angezeigt und erst beim Cleanup am Folgetag verschoben oder gelöscht.

Dateien ohne Datum im Namen und Dateien mit ungültigem Datum (z.B. `31.02.2026.jpg` oder `29.02.2025.jpg`) werden ignoriert, also weder angezeigt noch verschoben.

## Cleanup einrichten

### 1. Script kopieren

`slideshow_cleanup.sh` nach `/config/scripts/` kopieren.

Am Anfang des Scripts `BILDER_DIR` und `ARCHIV_DIR` an die eigenen Pfade anpassen.

### 2. Shell Command in configuration.yaml

```yaml
shell_command:
  slideshow_cleanup_archive: "sh /config/scripts/slideshow_cleanup.sh archive"
  slideshow_cleanup_delete: "sh /config/scripts/slideshow_cleanup.sh delete"
```

Das Script ist POSIX-konform und läuft mit `sh`. Der Home-Assistant-Container basiert auf Alpine Linux und bringt standardmäßig nur `/bin/sh` (busybox) mit, deshalb wird `bash` nicht vorausgesetzt.

### 3. Automation in configuration.yaml

```yaml
automation:
  - alias: "Slideshow Cleanup"
    id: slideshow_cleanup
    trigger:
      - platform: time
        at: "00:00:00"
    action:
      - service: shell_command.slideshow_cleanup_archive
```

HA neu starten.

## Verhalten im Dauerbetrieb

Die Card lädt die Bildliste beim Start und danach stündlich neu. Das ist nötig, weil die von Home Assistant erzeugten Bild-URLs signiert sind und nach 24 Stunden ablaufen, und damit nach dem Cleanup um Mitternacht keine entfernten Bilder mehr angezeigt werden.

Weitere Vorkehrungen für den Dauerbetrieb:

- Kann ein Bild nicht geladen werden, holt die Card die Liste neu. Eine Sperre von 30 Sekunden verhindert dabei eine Kette von Nachladevorgängen.
- Wird die Card ausgeblendet und später wieder eingeblendet, etwa beim Wechsel des Dashboard-Tabs, laufen Bildwechsel und Nachladen weiter. Ein währenddessen fällig gewordenes Nachladen wird sofort nachgeholt.
- Das nächste Bild wird im Hintergrund vorgeladen, damit der Wechsel ohne Verzögerung erfolgt.
- Bei größeren Bilderordnern werden die URLs in Blöcken von acht aufgelöst, damit die Verbindung zu Home Assistant nicht überlastet wird.

## Logdatei

Das Cleanup-Script schreibt nach `/config/slideshow_cleanup.log`. Dort steht, welche Dateien verschoben, gelöscht oder übersprungen wurden. Die Datei wird automatisch auf die letzten 500 Zeilen gekürzt.

Ein zweiter Durchlauf wird abgewiesen, solange noch einer läuft.

## Bekannte Grenze

`shell_command` in Home Assistant bricht nach 60 Sekunden ab. Bei sehr vielen Dateien auf einer langsamen Netzwerkfreigabe kann der Cleanup-Durchlauf deshalb abgeschnitten werden. Die bis dahin verarbeiteten Dateien bleiben korrekt verschoben, der Rest wird beim nächsten Durchlauf erfasst.

## Lizenz

GNU General Public License v3.0 (GPL-3.0), siehe LICENSE
