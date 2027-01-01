/*
 * Slideshow by Lutarym
 * Lovelace Card fuer Bilderslideshows mit Verfallsdatum im Dateinamen.
 * https://github.com/Lutarym/Slideshow-by-Lutarym
 */

const LUTARYM_VERSION = "1.1.1";

// Bildliste turnusmaessig neu holen: die von Home Assistant erzeugten URLs
// sind signiert und laufen nach 24 Stunden ab.
const LUTARYM_RELOAD_MS = 60 * 60 * 1000;
// Schutz gegen wiederholtes Nachladen, wenn mehrere Bilder gleichzeitig scheitern
const LUTARYM_FEHLER_SPERRE_MS = 30 * 1000;
// So viele Bild-URLs gleichzeitig aufloesen, damit grosse Ordner HA nicht fluten
const LUTARYM_BATCH = 8;
// Dauer der Ueberblendung, muss zum CSS-Wert passen
const LUTARYM_BLENDE_MS = 600;

const LUTARYM_FIT_WERTE = ["contain", "cover", "fill", "none"];
const LUTARYM_ACTION_WERTE = ["archive", "delete"];
const LUTARYM_ENDUNGEN = ["jpg", "jpeg", "png"];

const LUTARYM_GRENZEN = {
  interval_seconds: { min: 1, max: 3600, standard: 30 },
  image_height: { min: 50, max: 2000, standard: 300 }
};

const LUTARYM_TEXTE = {
  en: {
    smb_path: "SMB path",
    smb_path_hint: "For reference only, e.g. \\\\192.168.10.10\\HomeAssistant",
    media_path: "Image folder (media path)",
    media_path_hint: "e.g. Synology/slideshow/bilder",
    archive_path: "Archive folder",
    archive_path_hint: "e.g. Synology/slideshow/archiv",
    interval: "Image change (seconds)",
    height: "Image height (pixels)",
    fit: "Image scaling",
    fit_contain: "Fit (contain)",
    fit_cover: "Fill (cover)",
    fit_fill: "Stretch (fill)",
    fit_none: "Original (none)",
    action: "Expired images",
    action_archive: "Move to archive",
    action_delete: "Delete",
    loading: "Loading",
    no_path: "No image folder configured",
    no_images: "No images found",
    no_valid: "No valid images",
    error: "Error while loading",
    card_desc: "Slideshow card with image management and expiry date"
  },
  de: {
    smb_path: "SMB-Pfad",
    smb_path_hint: "Nur zur Dokumentation, z.B. \\\\192.168.10.10\\HomeAssistant",
    media_path: "Bildverzeichnis (Media-Pfad)",
    media_path_hint: "z.B. Synology/slideshow/bilder",
    archive_path: "Archivverzeichnis",
    archive_path_hint: "z.B. Synology/slideshow/archiv",
    interval: "Bildwechsel (Sekunden)",
    height: "Bildhöhe (Pixel)",
    fit: "Bildskalierung",
    fit_contain: "Einpassen (contain)",
    fit_cover: "Füllen (cover)",
    fit_fill: "Strecken (fill)",
    fit_none: "Original (none)",
    action: "Abgelaufene Bilder",
    action_archive: "In Archiv verschieben",
    action_delete: "Löschen",
    loading: "Lädt",
    no_path: "Kein Bildverzeichnis konfiguriert",
    no_images: "Keine Bilder gefunden",
    no_valid: "Keine gültigen Bilder",
    error: "Fehler beim Laden",
    card_desc: "Slideshow Card mit Bildverwaltung und Verfallsdatum"
  },
  fr: {
    smb_path: "Chemin SMB",
    smb_path_hint: "À titre indicatif uniquement, par ex. \\\\192.168.10.10\\HomeAssistant",
    media_path: "Dossier d'images (chemin média)",
    media_path_hint: "par ex. Synology/slideshow/bilder",
    archive_path: "Dossier d'archive",
    archive_path_hint: "par ex. Synology/slideshow/archiv",
    interval: "Changement d'image (secondes)",
    height: "Hauteur de l'image (pixels)",
    fit: "Mise à l'échelle de l'image",
    fit_contain: "Ajuster (contain)",
    fit_cover: "Remplir (cover)",
    fit_fill: "Étirer (fill)",
    fit_none: "Original (none)",
    action: "Images expirées",
    action_archive: "Déplacer vers l'archive",
    action_delete: "Supprimer",
    loading: "Chargement",
    no_path: "Aucun dossier d'images configuré",
    no_images: "Aucune image trouvée",
    no_valid: "Aucune image valide",
    error: "Erreur lors du chargement",
    card_desc: "Carte diaporama avec gestion des images et date d'expiration"
  },
  ja: {
    smb_path: "SMB パス",
    smb_path_hint: "記録用のみ。例: \\\\192.168.10.10\\HomeAssistant",
    media_path: "画像フォルダー (メディアパス)",
    media_path_hint: "例: Synology/slideshow/bilder",
    archive_path: "アーカイブフォルダー",
    archive_path_hint: "例: Synology/slideshow/archiv",
    interval: "画像の切り替え (秒)",
    height: "画像の高さ (ピクセル)",
    fit: "画像の拡大縮小",
    fit_contain: "収める (contain)",
    fit_cover: "埋める (cover)",
    fit_fill: "引き伸ばす (fill)",
    fit_none: "原寸 (none)",
    action: "期限切れの画像",
    action_archive: "アーカイブへ移動",
    action_delete: "削除",
    loading: "読み込み中",
    no_path: "画像フォルダーが設定されていません",
    no_images: "画像が見つかりません",
    no_valid: "有効な画像がありません",
    error: "読み込みエラー",
    card_desc: "有効期限付き画像管理のスライドショーカード"
  }
};

function lutarymSprache(hass) {
  let code = "";
  if (hass) {
    if (hass.locale && hass.locale.language) {
      code = hass.locale.language;
    } else if (hass.language) {
      code = hass.language;
    }
  }
  // Ohne hass (z.B. beim Eintrag in der Kartenauswahl) die Browsersprache nutzen
  if (!code && typeof navigator !== "undefined" && navigator.language) {
    code = navigator.language;
  }
  code = String(code).split("-")[0].toLowerCase();
  return LUTARYM_TEXTE[code] ? code : "en";
}

function lutarymText(hass, schluessel) {
  const satz = LUTARYM_TEXTE[lutarymSprache(hass)];
  if (satz && satz[schluessel] !== undefined) return satz[schluessel];
  return LUTARYM_TEXTE.en[schluessel] || "";
}

// Zahl aus der Konfiguration lesen und in die erlaubten Grenzen bringen
function lutarymZahl(wert, grenze) {
  const n = parseInt(wert, 10);
  if (!Number.isFinite(n)) return grenze.standard;
  return Math.min(grenze.max, Math.max(grenze.min, n));
}

function lutarymAuswahl(wert, erlaubt, standard) {
  return erlaubt.includes(wert) ? wert : standard;
}

// Fuehrende und abschliessende Schraegstriche entfernen, Doppelte zusammenfassen
function lutarymPfad(pfad) {
  return String(pfad == null ? "" : pfad)
    .trim()
    .replace(/\\/g, "/")
    .replace(/\/+/g, "/")
    .replace(/^\/+|\/+$/g, "");
}


class LutarymSlideshowCard extends HTMLElement {
  constructor() {
    super();
    this._bilder = [];
    this._index = 0;
    this._timer = null;
    this._reloadTimer = null;
    this._laedt = false;
    this._letzteLadung = 0;
    this._letzterFehlerReload = 0;
    this._hinweisSchluessel = null;
    this._sprache = null;
    this._aufbau = false;
    this._sichtbarkeit = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        this._reloadFalligPruefen();
      }
    };
  }

  static getConfigElement() {
    return document.createElement("lutarym-slideshow-editor");
  }

  static getStubConfig() {
    return {
      media_path: "",
      archive_path: "",
      interval_seconds: LUTARYM_GRENZEN.interval_seconds.standard,
      action: "archive",
      image_height: LUTARYM_GRENZEN.image_height.standard,
      image_fit: "contain"
    };
  }

  setConfig(config) {
    if (!config || typeof config !== "object") {
      throw new Error("Ungültige Konfiguration");
    }

    const alt = {
      pfad: this._pfad,
      intervall: this._intervall,
      hoehe: this._hoehe,
      fit: this._fit
    };

    this._config = config;
    this._pfad = lutarymPfad(config.media_path);
    this._archivPfad = lutarymPfad(config.archive_path);
    this._intervall = lutarymZahl(config.interval_seconds, LUTARYM_GRENZEN.interval_seconds);
    this._hoehe = lutarymZahl(config.image_height, LUTARYM_GRENZEN.image_height);
    this._fit = lutarymAuswahl(config.image_fit, LUTARYM_FIT_WERTE, "contain");
    this._action = lutarymAuswahl(config.action, LUTARYM_ACTION_WERTE, "archive");

    if (!this._aufbau) return;

    // Darstellung ohne Neuaufbau des DOM anpassen, damit das Bild stehen bleibt
    if (alt.hoehe !== this._hoehe || alt.fit !== this._fit) {
      this._stilAnwenden();
    }
    if (alt.intervall !== this._intervall) {
      this._slideshowStarten();
    }
    if (alt.pfad !== this._pfad) {
      this._bilderLaden();
    }
  }

  set hass(hass) {
    this._hass = hass;

    if (!this._config) return;

    if (!this._aufbau) {
      this._aufbau = true;
      this._aufbauen();
      this._bilderLaden();
      this._reloadTimerStarten();
      return;
    }

    // Sprachumstellung in Home Assistant auf den sichtbaren Hinweis uebertragen
    if (this._sprache !== lutarymSprache(hass) && this._hinweisSchluessel) {
      this._hinweisZeigen(this._hinweisSchluessel);
    }
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._sichtbarkeit);
    }
    if (!this._aufbau) return;

    this._slideshowStarten();
    this._reloadTimerStarten();
    this._reloadFalligPruefen();
  }

  disconnectedCallback() {
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._sichtbarkeit);
    }
    this._slideshowStoppen();
    if (this._reloadTimer) {
      clearInterval(this._reloadTimer);
      this._reloadTimer = null;
    }
  }

  getCardSize() {
    const hoehe = this._hoehe || LUTARYM_GRENZEN.image_height.standard;
    return Math.max(1, Math.ceil(hoehe / 50));
  }

  // ---------- Aufbau und Darstellung ----------

  _aufbauen() {
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
    }

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
        }
        ha-card {
          overflow: hidden;
          padding: 0;
          position: relative;
        }
        .buehne {
          position: relative;
          width: 100%;
          height: var(--lutarym-hoehe, 300px);
          overflow: hidden;
        }
        .buehne img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: var(--lutarym-fit, contain);
          opacity: 0;
          transition: opacity ${LUTARYM_BLENDE_MS}ms ease;
        }
        .buehne img.sichtbar {
          opacity: 1;
        }
        .hinweis {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          margin: 0;
          padding: 0 16px;
          font-size: 14px;
          line-height: 1.4;
          text-align: center;
          color: var(--secondary-text-color, #888);
        }
        @media (prefers-reduced-motion: reduce) {
          .buehne img {
            transition: none;
          }
        }
      </style>
      <ha-card>
        <div class="buehne" id="buehne"></div>
      </ha-card>
    `;

    this._buehne = this.shadowRoot.getElementById("buehne");
    this._stilAnwenden();
    this._hinweisZeigen("loading");
  }

  _stilAnwenden() {
    this.style.setProperty("--lutarym-hoehe", this._hoehe + "px");
    this.style.setProperty("--lutarym-fit", this._fit);
  }

  _hinweisZeigen(schluessel) {
    this._hinweisSchluessel = schluessel || null;
    this._sprache = lutarymSprache(this._hass);
    if (!this._buehne) return;

    let el = this._buehne.querySelector(".hinweis");
    if (!schluessel) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement("p");
      el.className = "hinweis";
      this._buehne.appendChild(el);
    }
    el.textContent = lutarymText(this._hass, schluessel);
  }

  _buehneLeeren() {
    if (!this._buehne) return;
    this._buehne.querySelectorAll("img").forEach((el) => el.remove());
  }

  // ---------- Bilder ermitteln ----------

  _istGueltigesDatum(tag, monat, jahr) {
    const d = new Date(jahr, monat - 1, tag);
    return d.getFullYear() === jahr && d.getMonth() === monat - 1 && d.getDate() === tag;
  }

  _istBild(eintrag) {
    if (!eintrag || eintrag.can_expand) return false;

    const titel = eintrag.title ? String(eintrag.title).trim() : "";
    const id = eintrag.media_content_id ? String(eintrag.media_content_id) : "";
    const typ = eintrag.media_content_type ? String(eintrag.media_content_type).toLowerCase() : "";

    // Endung aus dem Titel lesen, ersatzweise aus der media_content_id
    const quelle = /\.[a-z0-9]+$/i.test(titel) ? titel : id;
    const endung = (quelle.toLowerCase().match(/\.([a-z0-9]+)(?:\?.*)?$/) || [])[1] || "";

    return LUTARYM_ENDUNGEN.includes(endung) || typ.startsWith("image/");
  }

  // Ablaufdatum aus dem Dateinamen, null wenn keines oder ein ungueltiges enthalten ist
  _ablaufdatum(titel) {
    const treffer = titel.match(/(\d{2})\.(\d{2})\.(\d{4})/);
    if (!treffer) return null;

    const tag = parseInt(treffer[1], 10);
    const monat = parseInt(treffer[2], 10);
    const jahr = parseInt(treffer[3], 10);

    if (!this._istGueltigesDatum(tag, monat, jahr)) return null;
    return new Date(jahr, monat - 1, tag);
  }

  // URLs blockweise aufloesen, damit grosse Ordner die Verbindung nicht ueberlasten
  async _urlsAufloesen(kandidaten) {
    const ergebnis = [];

    for (let i = 0; i < kandidaten.length; i += LUTARYM_BATCH) {
      const block = kandidaten.slice(i, i + LUTARYM_BATCH);
      const teil = await Promise.all(
        block.map(async (k) => {
          try {
            const res = await this._hass.callWS({
              type: "media_source/resolve_media",
              media_content_id: k.id
            });
            if (res && res.url) return { name: k.name, url: res.url, ablauf: k.ablauf };
          } catch (e) {
            // Einzelnes Bild ueberspringen, der Rest laeuft weiter
          }
          return null;
        })
      );
      teil.forEach((x) => {
        if (x) ergebnis.push(x);
      });
    }

    return ergebnis;
  }

  async _bilderLaden() {
    if (this._laedt) return;
    if (!this._hass) return;

    if (!this._pfad) {
      this._bilder = [];
      this._index = 0;
      this._slideshowStoppen();
      this._buehneLeeren();
      this._hinweisZeigen("no_path");
      return;
    }

    this._laedt = true;
    this._letzteLadung = Date.now();

    try {
      const antwort = await this._hass.callWS({
        type: "media_source/browse_media",
        media_content_id: "media-source://media_source/local/" + this._pfad
      });

      const kinder = antwort && Array.isArray(antwort.children) ? antwort.children : [];

      if (kinder.length === 0) {
        this._bilder = [];
        this._index = 0;
        this._slideshowStoppen();
        this._buehneLeeren();
        this._hinweisZeigen("no_images");
        return;
      }

      const heute = new Date();
      heute.setHours(0, 0, 0, 0);

      const kandidaten = [];
      for (const kind of kinder) {
        if (!this._istBild(kind)) continue;

        const titel = String(kind.title).trim();
        const ablauf = this._ablaufdatum(titel);
        if (!ablauf || ablauf < heute) continue;

        kandidaten.push({ id: kind.media_content_id, name: titel, ablauf: ablauf });
      }

      const gueltige = await this._urlsAufloesen(kandidaten);
      gueltige.sort((a, b) => a.name.localeCompare(b.name));

      // Aktuell gezeigtes Bild nach Moeglichkeit beibehalten
      const bisher = this._bilder[this._index] ? this._bilder[this._index].name : null;
      this._bilder = gueltige;

      if (this._bilder.length === 0) {
        this._index = 0;
        this._slideshowStoppen();
        this._buehneLeeren();
        this._hinweisZeigen("no_valid");
        return;
      }

      const gefunden = bisher ? this._bilder.findIndex((x) => x.name === bisher) : -1;
      this._index = gefunden >= 0 ? gefunden : 0;

      this._hinweisZeigen(null);
      this._bildZeigen();
      this._slideshowStarten();
    } catch (fehler) {
      console.error("Slideshow by Lutarym:", fehler);
      // Vorhandenes Bild stehen lassen, damit ein kurzer Aussetzer nichts loescht
      if (this._bilder.length === 0) this._hinweisZeigen("error");
    } finally {
      this._laedt = false;
    }
  }

  _reloadFalligPruefen() {
    if (!this._aufbau) return;
    if (Date.now() - this._letzteLadung >= LUTARYM_RELOAD_MS) {
      this._bilderLaden();
    }
  }

  // ---------- Anzeige ----------

  _bildZeigen() {
    if (!this._buehne || this._bilder.length === 0) return;

    const aktuell = this._bilder[this._index];
    if (!aktuell) return;

    const img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";

    const einblenden = () => {
      if (!img.isConnected) return;
      this._hinweisZeigen(null);
      this._buehne.querySelectorAll("img.sichtbar").forEach((el) => {
        el.classList.remove("sichtbar");
        // Vorgaengerbild erst nach der Ueberblendung entfernen
        setTimeout(() => {
          if (!el.classList.contains("sichtbar")) el.remove();
        }, LUTARYM_BLENDE_MS + 100);
      });
      img.classList.add("sichtbar");
      this._naechstesVorladen();
    };

    img.addEventListener("load", einblenden, { once: true });
    img.addEventListener("error", () => {
      img.remove();
      this._nachFehlerNeuLaden();
    }, { once: true });

    img.src = aktuell.url;
    this._buehne.appendChild(img);

    // Aus dem Cache geladene Bilder loesen kein load-Ereignis mehr aus
    if (img.complete && img.naturalWidth > 0) einblenden();
  }

  _naechstesVorladen() {
    if (this._bilder.length < 2) return;
    const naechstes = this._bilder[(this._index + 1) % this._bilder.length];
    if (!naechstes || naechstes.url === this._vorgeladen) return;

    this._vorgeladen = naechstes.url;
    const vorlauf = new Image();
    vorlauf.decoding = "async";
    vorlauf.src = naechstes.url;
  }

  // Abgelaufene URLs erkennt man erst am fehlgeschlagenen Bild.
  // Die Sperre verhindert, dass viele Fehler gleichzeitig Ladevorgaenge ausloesen.
  _nachFehlerNeuLaden() {
    const jetzt = Date.now();
    if (jetzt - this._letzterFehlerReload < LUTARYM_FEHLER_SPERRE_MS) return;
    this._letzterFehlerReload = jetzt;
    this._bilderLaden();
  }

  _slideshowStarten() {
    this._slideshowStoppen();
    if (this._bilder.length <= 1) return;

    this._timer = setInterval(() => {
      this._index = (this._index + 1) % this._bilder.length;
      this._bildZeigen();
    }, this._intervall * 1000);
  }

  _slideshowStoppen() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }

  _reloadTimerStarten() {
    if (this._reloadTimer) clearInterval(this._reloadTimer);
    this._reloadTimer = setInterval(() => this._bilderLaden(), LUTARYM_RELOAD_MS);
  }
}


class LutarymSlideshowEditor extends HTMLElement {
  constructor() {
    super();
    this._config = {};
    this._hatConfig = false;
    this._sprache = null;
  }

  set hass(hass) {
    this._hass = hass;

    if (!this._aufgebaut()) {
      if (this._hatConfig) this._aufbauen();
      return;
    }
    // Nur die Beschriftungen tauschen, damit Eingabefokus und Werte erhalten bleiben
    if (this._sprache !== lutarymSprache(hass)) {
      this._beschriften();
    }
  }

  get hass() {
    return this._hass;
  }

  // Aeltere Home-Assistant-Versionen rufen setHass statt der Eigenschaft
  setHass(hass) {
    this.hass = hass;
  }

  setConfig(config) {
    this._config = { ...(config || {}) };
    this._hatConfig = true;
    if (!this._aufgebaut()) this._aufbauen();
  }

  _aufgebaut() {
    return !!this.querySelector(".editor");
  }

  _melden() {
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config: { ...this._config } },
      bubbles: true,
      composed: true
    }));
  }

  _aufbauen() {
    this.innerHTML = `
      <style>
        .editor {
          display: flex;
          flex-direction: column;
          gap: 16px;
          padding: 16px 0;
        }
        .feld {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .feld label {
          font-size: 14px;
          font-weight: 500;
          color: var(--primary-text-color);
        }
        .feld input,
        .feld select {
          padding: 8px;
          border: 1px solid var(--divider-color, #ddd);
          border-radius: 4px;
          font-size: 14px;
          font-family: inherit;
          background: var(--card-background-color, #fff);
          color: var(--primary-text-color);
        }
        .feld input:focus,
        .feld select:focus {
          outline: none;
          border-color: var(--primary-color, #03a9f4);
        }
        .feld .hinweis {
          font-size: 12px;
          color: var(--secondary-text-color, #666);
        }
      </style>
      <div class="editor">
        <div class="feld">
          <label for="lut-smb" data-text="smb_path"></label>
          <input type="text" id="lut-smb" data-feld="smb_path" autocomplete="off" spellcheck="false">
          <div class="hinweis" data-text="smb_path_hint"></div>
        </div>
        <div class="feld">
          <label for="lut-media" data-text="media_path"></label>
          <input type="text" id="lut-media" data-feld="media_path" autocomplete="off" spellcheck="false">
          <div class="hinweis" data-text="media_path_hint"></div>
        </div>
        <div class="feld">
          <label for="lut-archiv" data-text="archive_path"></label>
          <input type="text" id="lut-archiv" data-feld="archive_path" autocomplete="off" spellcheck="false">
          <div class="hinweis" data-text="archive_path_hint"></div>
        </div>
        <div class="feld">
          <label for="lut-intervall" data-text="interval"></label>
          <input type="number" id="lut-intervall" data-feld="interval_seconds"
                 min="${LUTARYM_GRENZEN.interval_seconds.min}" max="${LUTARYM_GRENZEN.interval_seconds.max}" step="1">
        </div>
        <div class="feld">
          <label for="lut-hoehe" data-text="height"></label>
          <input type="number" id="lut-hoehe" data-feld="image_height"
                 min="${LUTARYM_GRENZEN.image_height.min}" max="${LUTARYM_GRENZEN.image_height.max}" step="10">
        </div>
        <div class="feld">
          <label for="lut-fit" data-text="fit"></label>
          <select id="lut-fit" data-feld="image_fit">
            <option value="contain" data-text="fit_contain"></option>
            <option value="cover" data-text="fit_cover"></option>
            <option value="fill" data-text="fit_fill"></option>
            <option value="none" data-text="fit_none"></option>
          </select>
        </div>
        <div class="feld">
          <label for="lut-action" data-text="action"></label>
          <select id="lut-action" data-feld="action">
            <option value="archive" data-text="action_archive"></option>
            <option value="delete" data-text="action_delete"></option>
          </select>
        </div>
      </div>
    `;

    this._beschriften();
    this._werteSetzen();

    // Werte erst beim Verlassen des Feldes uebernehmen, sonst springt der Fokus heraus
    this.querySelectorAll("[data-feld]").forEach((el) => {
      el.addEventListener("change", (e) => this._uebernehmen(e.target));
    });
  }

  _werteSetzen() {
    const c = this._config;
    this.querySelector("#lut-smb").value = c.smb_path || "";
    this.querySelector("#lut-media").value = c.media_path || "";
    this.querySelector("#lut-archiv").value = c.archive_path || "";
    this.querySelector("#lut-intervall").value = lutarymZahl(c.interval_seconds, LUTARYM_GRENZEN.interval_seconds);
    this.querySelector("#lut-hoehe").value = lutarymZahl(c.image_height, LUTARYM_GRENZEN.image_height);
    this.querySelector("#lut-fit").value = lutarymAuswahl(c.image_fit, LUTARYM_FIT_WERTE, "contain");
    this.querySelector("#lut-action").value = lutarymAuswahl(c.action, LUTARYM_ACTION_WERTE, "archive");
  }

  _uebernehmen(el) {
    const feld = el.getAttribute("data-feld");
    let wert = el.value;

    if (feld === "interval_seconds") {
      wert = lutarymZahl(wert, LUTARYM_GRENZEN.interval_seconds);
      el.value = wert;
    } else if (feld === "image_height") {
      wert = lutarymZahl(wert, LUTARYM_GRENZEN.image_height);
      el.value = wert;
    } else if (feld === "image_fit") {
      wert = lutarymAuswahl(wert, LUTARYM_FIT_WERTE, "contain");
    } else if (feld === "action") {
      wert = lutarymAuswahl(wert, LUTARYM_ACTION_WERTE, "archive");
    } else {
      wert = String(wert).trim();
    }

    if (this._config[feld] === wert) return;

    this._config = { ...this._config, [feld]: wert };
    this._melden();
  }

  _beschriften() {
    // Auswahlwerte sichern, da das Neusetzen der Optionstexte sie verwerfen kann
    const gesichert = [];
    this.querySelectorAll("select[data-feld]").forEach((s) => gesichert.push([s, s.value]));

    this.querySelectorAll("[data-text]").forEach((el) => {
      el.textContent = lutarymText(this._hass, el.getAttribute("data-text"));
    });

    gesichert.forEach(([s, wert]) => {
      s.value = wert;
    });

    this._sprache = lutarymSprache(this._hass);
  }
}


// Mehrfaches Laden der Datei darf die Registrierung nicht abbrechen lassen
if (!customElements.get("lutarym-slideshow-card")) {
  customElements.define("lutarym-slideshow-card", LutarymSlideshowCard);
}
if (!customElements.get("lutarym-slideshow-editor")) {
  customElements.define("lutarym-slideshow-editor", LutarymSlideshowEditor);
}

if (typeof window !== "undefined") {
  window.customCards = window.customCards || [];
  if (!window.customCards.some((k) => k.type === "lutarym-slideshow-card")) {
    window.customCards.push({
      type: "lutarym-slideshow-card",
      name: "Slideshow by Lutarym",
      description: lutarymText(null, "card_desc"),
      preview: false,
      documentationURL: "https://github.com/Lutarym/Slideshow-by-Lutarym"
    });
  }
  console.info(
    "%c LUTARYM-SLIDESHOW %c " + LUTARYM_VERSION + " ",
    "color:#fff;background:#03a9f4;font-weight:700",
    "color:#03a9f4;background:#fff;font-weight:700"
  );
}
