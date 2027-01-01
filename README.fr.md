# Slideshow by Lutarym

[Deutsch](README.md) · [English](README.en.md) · **Français** · [日本語](README.ja.md)

Carte Lovelace pour diaporamas d'images avec date d'expiration automatique.

Les images portent leur date d'expiration dans le nom de fichier (`DD.MM.YYYY.jpg`). Les images expirées sont immédiatement masquées, puis déplacées vers un dossier d'archive ou supprimées lors du nettoyage.

## Prérequis

Le partage NAS doit être monté dans Home Assistant comme stockage réseau (média) :

**Paramètres → Système → Stockage → Ajouter un stockage réseau**

Dans le champ « Partage », saisissez uniquement le nom du dossier partagé, sans barres obliques inverses et sans adresse IP.

## Installation

### HACS

1. HACS → Frontend → Dépôts personnalisés
2. URL : `https://github.com/Lutarym/Slideshow-by-Lutarym`
3. Catégorie : Lovelace
4. Installer et redémarrer Home Assistant

### Manuelle

Copiez `lutarym-slideshow-card.js` dans `/config/www/`.

Dans `configuration.yaml` :
```yaml
frontend:
  extra_module_url:
    - /local/lutarym-slideshow-card.js
```

## Carte dans le tableau de bord

Dans l'éditeur du tableau de bord, choisissez « Ajouter une carte » → Slideshow by Lutarym.

Tous les réglages se font via l'interface. La carte elle-même n'affiche que l'image.

## Configuration

| Option | Type | Défaut | Plage | Description |
|--------|------|--------|-------|-------------|
| `smb_path` | string | | | Chemin SMB, à titre indicatif uniquement (par ex. `\\192.168.10.10\HomeAssistant`) |
| `media_path` | string | | | Dossier d'images dans le répertoire média de HA |
| `archive_path` | string | | | Dossier d'archive |
| `interval_seconds` | number | 30 | 1 à 3600 | Changement d'image en secondes |
| `image_height` | number | 300 | 50 à 2000 | Hauteur de l'image en pixels |
| `image_fit` | string | contain | contain, cover, fill, none | Mise à l'échelle |
| `action` | string | archive | archive, delete | Traitement des images expirées |

Les valeurs hors plage sont ramenées à la limite, les valeurs inconnues reviennent à la valeur par défaut.

## Langues

L'interface est disponible en allemand, anglais, français et japonais.

La langue suit celle que chaque utilisateur a définie dans Home Assistant. Toute autre langue bascule vers l'anglais. Un changement prend effet immédiatement, sans recharger le tableau de bord.

## Format de date

Noms de fichiers : `DD.MM.YYYY.jpg`

Exemples : `26.08.2026.jpg`, `31.12.2025.jpg`, `Photo 08.09.2025 vacances.jpg`

Formats pris en charge : jpg, jpeg, png (la casse de l'extension n'a pas d'importance)

Une image est encore affichée le jour de sa date d'expiration et n'est déplacée ou supprimée que par le nettoyage du lendemain.

Les fichiers sans date dans le nom et ceux dont la date est invalide (par ex. `31.02.2026.jpg` ou `29.02.2025.jpg`) sont ignorés : ils ne sont ni affichés ni déplacés.

## Mise en place du nettoyage

### 1. Copier le script

Copiez `slideshow_cleanup.sh` dans `/config/scripts/`.

Adaptez `BILDER_DIR` et `ARCHIV_DIR` en haut du script à vos propres chemins.

### 2. Commande shell dans configuration.yaml

```yaml
shell_command:
  slideshow_cleanup_archive: "sh /config/scripts/slideshow_cleanup.sh archive"
  slideshow_cleanup_delete: "sh /config/scripts/slideshow_cleanup.sh delete"
```

Le script est conforme POSIX et s'exécute avec `sh`. Le conteneur Home Assistant repose sur Alpine Linux et ne fournit par défaut que `/bin/sh` (busybox) ; `bash` n'est donc pas requis.

### 3. Automatisation dans configuration.yaml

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

Redémarrez Home Assistant.

## Comportement en fonctionnement continu

La carte charge la liste des images au démarrage, puis l'actualise toutes les heures. C'est nécessaire car les URL d'images générées par Home Assistant sont signées et expirent au bout de 24 heures, et pour que les images retirées par le nettoyage nocturne ne soient plus affichées.

Autres dispositions pour le fonctionnement continu :

- Si une image ne peut pas être chargée, la carte actualise la liste. Un verrou de 30 secondes évite une cascade de rechargements.
- Si la carte est masquée puis réaffichée, par exemple lors d'un changement d'onglet du tableau de bord, les changements d'image et les actualisations se poursuivent. Une actualisation devenue exigible entre-temps est effectuée immédiatement.
- L'image suivante est préchargée en arrière-plan afin que le changement se fasse sans délai.
- Pour les dossiers volumineux, les URL sont résolues par blocs de huit afin de ne pas surcharger la connexion à Home Assistant.

## Fichier journal

Le script de nettoyage écrit dans `/config/slideshow_cleanup.log`. Il y consigne les fichiers déplacés, supprimés ou ignorés. Le fichier est automatiquement réduit aux 500 dernières lignes.

Une seconde exécution est refusée tant qu'une autre est en cours.

## Limite connue

`shell_command` dans Home Assistant s'interrompt au bout de 60 secondes. Avec un très grand nombre de fichiers sur un partage réseau lent, le nettoyage peut donc être écourté. Les fichiers déjà traités restent correctement déplacés, le reste est pris en charge lors de la prochaine exécution.

## Licence

GNU General Public License v3.0 (GPL-3.0), voir LICENSE.
