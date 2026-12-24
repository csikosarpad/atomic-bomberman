export const SUPPORTED_LANGUAGES = ["hu", "en", "de"] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export interface TranslationSet {
  appTitle: string;
  appSubtitle: string;
  gameMode: string;
  adminMode: string;
  pauseResume: string;
  pause: string;
  audioLabel: string;
  audioOn: string;
  audioOff: string;
  reset: string;
  powerUpPrefix: string;
  levelPrefix: string;
  positionPrefix: string;
  timePrefix: string;
  scorePrefix: string;
  bombsPrefix: string;
  livesPrefix: string;
  speedPrefix: string;
  enemiesPrefix: string;
  mobileControlsLabel: string;
  gameBoardLabel: string;
  wonTitle: string;
  lostTitle: string;
  wonMessage: string;
  lostMessage: string;
  nextLevel: string;
  newGame: string;
  retry: string;
  pausedTitle: string;
  pausedMessage: string;
  continue: string;
  resetConfirmTitle: string;
  resetConfirmMessage: string;
  yes: string;
  no: string;
  adminTitle: string;
  adminSubtitle: string;
  controlsTitle: string;
  controlsSubtitle: string;
  arrowsPreset: string;
  wasdPreset: string;
  controlsSaveOnline: string;
  controlsLoadOnline: string;
  levelListLabel: string;
  newLevel: string;
  delete: string;
  name: string;
  path: string;
  time: string;
  maxBombs: string;
  toolsAria: string;
  levelEditorAria: string;
  onlineGroupTitle: string;
  localGroupTitle: string;
  levelSaveOnline: string;
  levelsLoadOnline: string;
  levelDeleteOnline: string;
  exportLevel: string;
  exportLevelsConfig: string;
  exportOnlineLevelsConfig: string;
  importLevel: string;
  importLevelsConfig: string;
  toolWall: string;
  toolBreakable: string;
  toolEmpty: string;
  toolPlayer: string;
  toolExit: string;
  toolPowerUp: string;
  toolEnemy: string;
  languageLabel: string;
  languageHu: string;
  languageEn: string;
  languageDe: string;
  messageKeyCaptureCancelled: string;
  messageKeyCaptureStart: string;
  messageKeyAlreadyUsed: string;
  messageKeySet: string;
  messagePresetApplied: string;
  messageNewLevelCreated: string;
  messageLevelListCannotBeEmpty: string;
  messageLevelDeleted: string;
  messageLevelExported: string;
  messageLevelAddedToGame: string;
  messageConfigExported: string;
  messageConfigExportedOnline: string;
  messageNoExportableOnlineLevel: string;
  messageLevelImported: string;
  messageConfigImported: string;
  validationEmptyLayout: string;
  validationMinSize: string;
  validationRowLength: string;
  validationPlayerMissing: string;
  validationExitMissing: string;
  validationEnemyMissing: string;
  messageCouldNotReadFile: string;
  messageCouldNotReadConfigFile: string;
  messageInvalidLayout: string;
  messageOnlineSaveSuccess: string;
  messageOnlineLevelNotFoundFallback: string;
  messageInvalidLevelIdForDelete: string;
  messageCouldNotDeleteOnlineLevel: string;
  messageOnlineLevelDeletedFallback: string;
  messageCouldNotSaveControlsOnline: string;
  messageControlsSavedOnline: string;
  messageCouldNotLoadControlsOnline: string;
  messageControlsLoadedOnline: string;
  messageCouldNotLoadOnlineLevels: string;
  messageOnlineLevelsLoaded: string;
  messageNoOnlineLevelFound: string;
  messageCouldNotExportOnlineLevels: string;
  messageCouldNotSaveLevelOnline: string;
  messageCouldNotLoadLevelOnline: string;
  messageCouldNotLoadRuntimeLevels: string;
  messageRuntimeLevelsLoaded: string;
  messageRuntimeLevelsFailed: string;
  messageLevelExportedAndAdded: string;
  messageConfigExportedAndCanBeOverwritten: string;
  messageLevelImportedAndAdded: string;
}

const STORAGE_KEY = "atomic-bomberman-language-v1";

const DICTIONARY: Record<Language, TranslationSet> = {
  hu: {
    appTitle: "Atomic Bomberman",
    appSubtitle: "PixiJS-alapú, reszponzív Bomberman játék.",
    gameMode: "Játék",
    adminMode: "Admin",
    pauseResume: "Resume",
    pause: "Pause",
    audioLabel: "Audio",
    audioOn: "On",
    audioOff: "Off",
    reset: "Reset",
    powerUpPrefix: "Power-up",
    levelPrefix: "Level",
    positionPrefix: "Position",
    timePrefix: "Time",
    scorePrefix: "Score",
    bombsPrefix: "Bombs",
    livesPrefix: "Lives",
    speedPrefix: "Speed",
    enemiesPrefix: "Enemies",
    mobileControlsLabel: "Mobile controls",
    gameBoardLabel: "Bomberman board",
    wonTitle: "Győztél!",
    lostTitle: "Vesztettél!",
    wonMessage: "Elérted a kijáratot.",
    lostMessage: "A bomba, egy szörny vagy az idő elvitt.",
    nextLevel: "Következő szint",
    newGame: "Új játék",
    retry: "Újrapróbálás",
    pausedTitle: "Szünet",
    pausedMessage: "A játék megállítva. Nyomj P-t vagy a Folytatás gombot a továbblépéshez.",
    continue: "Folytatás",
    resetConfirmTitle: "Újrakezdés?",
    resetConfirmMessage: "A mentett állapot törlődik, és új játék kezdődik.",
    yes: "Igen",
    no: "Mégsem",
    adminTitle: "Admin felület",
    adminSubtitle: "Pályák és alap beállítások kezelése.",
    controlsTitle: "Billentyűzet vezérlés",
    controlsSubtitle: "Konfiguráld az irányítást és a bomba gombot. Elérhető preset: Nyilak vagy WASD.",
    arrowsPreset: "Nyilak preset",
    wasdPreset: "WASD preset",
    controlsSaveOnline: "Vezérlés mentése online",
    controlsLoadOnline: "Vezérlés betöltése online",
    levelListLabel: "Pálya lista",
    newLevel: "Új pálya",
    delete: "Törlés",
    name: "Név",
    path: "Útvonal",
    time: "Idő",
    maxBombs: "Max bombák",
    toolsAria: "Editor tools",
    levelEditorAria: "Editor board",
    onlineGroupTitle: "Online mentés és betöltés",
    localGroupTitle: "Lokális mentés és export",
    levelSaveOnline: "Pálya mentése online",
    levelsLoadOnline: "Pályák betöltése online",
    levelDeleteOnline: "Pálya törlése online",
    exportLevel: "Szint export",
    exportLevelsConfig: "Config export",
    exportOnlineLevelsConfig: "Online config export",
    importLevel: "Szint import",
    importLevelsConfig: "Config import",
    toolWall: "Fal",
    toolBreakable: "Törhető",
    toolEmpty: "Üres",
    toolPlayer: "Játékos",
    toolExit: "Kijárat",
    toolPowerUp: "Power-up",
    toolEnemy: "Ellenség",
    languageLabel: "Nyelv",
    languageHu: "Magyar",
    languageEn: "Angol",
    languageDe: "Német",
    messageKeyCaptureCancelled: "Billentyűkiosztás rögzítése megszakítva.",
    messageKeyCaptureStart: "{action}: nyomj le egy billentyűt (Esc = megszakítás).",
    messageKeyAlreadyUsed: "A billentyű már hozzá van rendelve: {action}.",
    messageKeySet: "{action}: {key} beállítva.",
    messagePresetApplied: "{name} kiosztás alkalmazva.",
    messageNewLevelCreated: "Új pálya létrehozva.",
    messageLevelListCannotBeEmpty: "A lista nem lehet üres, új alappálya létrehozva.",
    messageLevelDeleted: "Pálya törölve.",
    messageLevelExported: "Pálya exportálva és a játékhoz hozzáadva.",
    messageLevelAddedToGame: "Pálya exportálva és a játékhoz hozzáadva.",
    messageConfigExported: "Konfiguráció exportálva. A fájl felülírható a projekt config állományával.",
    messageConfigExportedOnline: "Online konfiguráció exportálva ({count} pálya).",
    messageNoExportableOnlineLevel: "Nincs exportálható online pálya.",
    messageLevelImported: "Pálya importálva és a játékhoz hozzáadva.",
    messageConfigImported: "Konfiguráció importálva.",
    validationEmptyLayout: "A pálya legalább egy sorból kell álljon.",
    validationMinSize: "A pálya mérete pontosan 15x11 legyen.",
    validationRowLength: "Minden sor ugyanannyi oszlopból álljon.",
    validationPlayerMissing: "A játékos kezdőpozíció szükséges.",
    validationExitMissing: "A kijárat pozíciója szükséges.",
    validationEnemyMissing: "Legalább egy ellenség legyen a pályán.",
    messageCouldNotReadFile: "Nem sikerült feldolgozni a fájlt.",
    messageCouldNotReadConfigFile: "Nem sikerült feldolgozni a konfigfájl tartalmát.",
    messageInvalidLayout: "Invalid layout",
    messageOnlineSaveSuccess: "Online mentés sikeres.",
    messageOnlineLevelNotFoundFallback: "Online pálya nem található, maradt a lokális lista.",
    messageInvalidLevelIdForDelete: "Az online törléshez érvényes pálya ID szükséges.",
    messageCouldNotDeleteOnlineLevel: "Nem sikerült törölni az online pályát.",
    messageOnlineLevelDeletedFallback: "Online pálya törölve. Új alappálya létrehozva.",
    messageCouldNotSaveControlsOnline: "Nem sikerült online menteni a vezérlést.",
    messageControlsSavedOnline: "Vezérlés online mentve.",
    messageCouldNotLoadControlsOnline: "Nem sikerült betölteni az online vezérlést.",
    messageControlsLoadedOnline: "Vezérlés online betöltve.",
    messageCouldNotLoadOnlineLevels: "Nem sikerült betölteni az online pályákat.",
    messageOnlineLevelsLoaded: "Online pályák betöltve ({count}).",
    messageNoOnlineLevelFound: "Online pálya nem található, maradt a lokális lista.",
    messageCouldNotExportOnlineLevels: "Nem sikerült online pályákat exportálni.",
    messageCouldNotSaveLevelOnline: "Nem sikerült az online mentés.",
    messageCouldNotLoadLevelOnline: "Nem sikerült betölteni az online pályákat.",
    messageCouldNotLoadRuntimeLevels: "Nem sikerült betölteni a futásidejű pályakonfigot.",
    messageRuntimeLevelsLoaded: "Futásidejű pályák betöltve ({count}).",
    messageRuntimeLevelsFailed: "A futásidejű config betöltése nem sikerült, maradt a beágyazott lista.",
    messageLevelExportedAndAdded: "Pálya exportálva és a játékhoz hozzáadva.",
    messageConfigExportedAndCanBeOverwritten: "Konfiguráció exportálva. A fájl felülírható a projekt config állományával.",
    messageLevelImportedAndAdded: "Pálya importálva és a játékhoz hozzáadva.",
  },
  en: {
    appTitle: "Atomic Bomberman",
    appSubtitle: "Responsive Bomberman game powered by PixiJS.",
    gameMode: "Game",
    adminMode: "Admin",
    pauseResume: "Resume",
    pause: "Pause",
    audioLabel: "Audio",
    audioOn: "On",
    audioOff: "Off",
    reset: "Reset",
    powerUpPrefix: "Power-up",
    levelPrefix: "Level",
    positionPrefix: "Position",
    timePrefix: "Time",
    scorePrefix: "Score",
    bombsPrefix: "Bombs",
    livesPrefix: "Lives",
    speedPrefix: "Speed",
    enemiesPrefix: "Enemies",
    mobileControlsLabel: "Mobile controls",
    gameBoardLabel: "Bomberman board",
    wonTitle: "You won!",
    lostTitle: "You lost!",
    wonMessage: "You reached the exit.",
    lostMessage: "The bomb, an enemy, or the timer got you.",
    nextLevel: "Next level",
    newGame: "New game",
    retry: "Try again",
    pausedTitle: "Paused",
    pausedMessage: "The game is paused. Press P or the Resume button to continue.",
    continue: "Continue",
    resetConfirmTitle: "Restart?",
    resetConfirmMessage: "The saved state will be cleared and a new game will start.",
    yes: "Yes",
    no: "No",
    adminTitle: "Admin panel",
    adminSubtitle: "Manage levels and base settings.",
    controlsTitle: "Keyboard controls",
    controlsSubtitle: "Configure movement and bomb controls. Presets available: Arrow keys or WASD.",
    arrowsPreset: "Arrow preset",
    wasdPreset: "WASD preset",
    controlsSaveOnline: "Save controls online",
    controlsLoadOnline: "Load controls online",
    levelListLabel: "Level list",
    newLevel: "New level",
    delete: "Delete",
    name: "Name",
    path: "Path",
    time: "Time",
    maxBombs: "Max bombs",
    toolsAria: "Editor tools",
    levelEditorAria: "Editor board",
    onlineGroupTitle: "Online save and load",
    localGroupTitle: "Local export and import",
    levelSaveOnline: "Save level online",
    levelsLoadOnline: "Load levels online",
    levelDeleteOnline: "Delete level online",
    exportLevel: "Export level",
    exportLevelsConfig: "Export config",
    exportOnlineLevelsConfig: "Export online config",
    importLevel: "Import level",
    importLevelsConfig: "Import config",
    toolWall: "Wall",
    toolBreakable: "Breakable",
    toolEmpty: "Empty",
    toolPlayer: "Player",
    toolExit: "Exit",
    toolPowerUp: "Power-up",
    toolEnemy: "Enemy",
    languageLabel: "Language",
    languageHu: "Hungarian",
    languageEn: "English",
    languageDe: "German",
    messageKeyCaptureCancelled: "Key binding capture cancelled.",
    messageKeyCaptureStart: "{action}: press a key (Esc = cancel).",
    messageKeyAlreadyUsed: "The key is already assigned to: {action}.",
    messageKeySet: "{action}: {key} set.",
    messagePresetApplied: "{name} layout applied.",
    messageNewLevelCreated: "New level created.",
    messageLevelListCannotBeEmpty: "The list cannot be empty; a new base level was created.",
    messageLevelDeleted: "Level deleted.",
    messageLevelExported: "Level exported and added to the game.",
    messageLevelAddedToGame: "Level exported and added to the game.",
    messageConfigExported: "Config exported. The file can be overwritten with the project config file.",
    messageConfigExportedOnline: "Online configuration exported ({count} levels).",
    messageNoExportableOnlineLevel: "No online level is available for export.",
    messageLevelImported: "Level imported and added to the game.",
    messageConfigImported: "Config imported.",
    validationEmptyLayout: "The level must have at least one row.",
    validationMinSize: "The level must be exactly 15x11.",
    validationRowLength: "Every row must have the same number of columns.",
    validationPlayerMissing: "A player start position is required.",
    validationExitMissing: "An exit position is required.",
    validationEnemyMissing: "At least one enemy must be present.",
    messageCouldNotReadFile: "Could not process the file.",
    messageCouldNotReadConfigFile: "Could not process the config file contents.",
    messageInvalidLayout: "Invalid layout",
    messageOnlineSaveSuccess: "Online save successful.",
    messageOnlineLevelNotFoundFallback: "No online level found; staying with the local list.",
    messageInvalidLevelIdForDelete: "A valid level ID is required for online delete.",
    messageCouldNotDeleteOnlineLevel: "Could not delete the online level.",
    messageOnlineLevelDeletedFallback: "Online level deleted. A new base level was created.",
    messageCouldNotSaveControlsOnline: "Could not save controls online.",
    messageControlsSavedOnline: "Controls saved online.",
    messageCouldNotLoadControlsOnline: "Could not load controls online.",
    messageControlsLoadedOnline: "Controls loaded online.",
    messageCouldNotLoadOnlineLevels: "Could not load online levels.",
    messageOnlineLevelsLoaded: "Online levels loaded ({count}).",
    messageNoOnlineLevelFound: "No online level is available; staying with the local list.",
    messageCouldNotExportOnlineLevels: "Could not export online levels.",
    messageCouldNotSaveLevelOnline: "Could not save online.",
    messageCouldNotLoadLevelOnline: "Could not load online levels.",
    messageCouldNotLoadRuntimeLevels: "Could not load runtime level config.",
    messageRuntimeLevelsLoaded: "Runtime levels loaded ({count}).",
    messageRuntimeLevelsFailed: "Could not load runtime config; keeping the bundled list.",
    messageLevelExportedAndAdded: "Level exported and added to the game.",
    messageConfigExportedAndCanBeOverwritten: "Config exported. The file can be overwritten with the project config file.",
    messageLevelImportedAndAdded: "Level imported and added to the game.",
  },
  de: {
    appTitle: "Atomic Bomberman",
    appSubtitle: "Responsives Bomberman-Spiel auf PixiJS-Basis.",
    gameMode: "Spiel",
    adminMode: "Admin",
    pauseResume: "Fortsetzen",
    pause: "Pause",
    audioLabel: "Audio",
    audioOn: "Ein",
    audioOff: "Aus",
    reset: "Zurücksetzen",
    powerUpPrefix: "Power-up",
    levelPrefix: "Level",
    positionPrefix: "Position",
    timePrefix: "Zeit",
    scorePrefix: "Punktzahl",
    bombsPrefix: "Bomben",
    livesPrefix: "Leben",
    speedPrefix: "Tempo",
    enemiesPrefix: "Gegner",
    mobileControlsLabel: "Mobile Steuerung",
    gameBoardLabel: "Bomberman-Spielbrett",
    wonTitle: "Gewonnen!",
    lostTitle: "Verloren!",
    wonMessage: "Du hast den Ausgang erreicht.",
    lostMessage: "Die Bombe, ein Gegner oder die Zeit haben dich erwischt.",
    nextLevel: "Nächstes Level",
    newGame: "Neues Spiel",
    retry: "Erneut versuchen",
    pausedTitle: "Pausiert",
    pausedMessage: "Das Spiel ist pausiert. Drücke P oder den Fortsetzen-Button, um weiterzumachen.",
    continue: "Fortsetzen",
    resetConfirmTitle: "Neu starten?",
    resetConfirmMessage: "Der gespeicherte Zustand wird gelöscht und ein neues Spiel beginnt.",
    yes: "Ja",
    no: "Nein",
    adminTitle: "Admin-Bereich",
    adminSubtitle: "Level und Grundeinstellungen verwalten.",
    controlsTitle: "Tastatursteuerung",
    controlsSubtitle: "Bewegung und Bombensteuerung konfigurieren. Voreinstellungen: Pfeiltasten oder WASD.",
    arrowsPreset: "Pfeiltasten-Preset",
    wasdPreset: "WASD-Preset",
    controlsSaveOnline: "Steuerung online speichern",
    controlsLoadOnline: "Steuerung online laden",
    levelListLabel: "Level-Liste",
    newLevel: "Neues Level",
    delete: "Löschen",
    name: "Name",
    path: "Pfad",
    time: "Zeit",
    maxBombs: "Max. Bomben",
    toolsAria: "Editor-Werkzeuge",
    levelEditorAria: "Editor-Brett",
    onlineGroupTitle: "Online speichern und laden",
    localGroupTitle: "Lokal exportieren und importieren",
    levelSaveOnline: "Level online speichern",
    levelsLoadOnline: "Level online laden",
    levelDeleteOnline: "Level online löschen",
    exportLevel: "Level exportieren",
    exportLevelsConfig: "Konfiguration exportieren",
    exportOnlineLevelsConfig: "Online-Konfiguration exportieren",
    importLevel: "Level importieren",
    importLevelsConfig: "Konfiguration importieren",
    toolWall: "Wand",
    toolBreakable: "Zerstörbar",
    toolEmpty: "Leer",
    toolPlayer: "Spieler",
    toolExit: "Ausgang",
    toolPowerUp: "Power-up",
    toolEnemy: "Gegner",
    languageLabel: "Sprache",
    languageHu: "Ungarisch",
    languageEn: "Englisch",
    languageDe: "Deutsch",
    messageKeyCaptureCancelled: "Tastenzuweisung abgebrochen.",
    messageKeyCaptureStart: "{action}: drücke eine Taste (Esc = Abbrechen).",
    messageKeyAlreadyUsed: "Die Taste ist bereits zugewiesen an: {action}.",
    messageKeySet: "{action}: {key} gesetzt.",
    messagePresetApplied: "{name}-Belegung angewendet.",
    messageNewLevelCreated: "Neues Level erstellt.",
    messageLevelListCannotBeEmpty: "Die Liste darf nicht leer sein; ein neues Basislevel wurde erstellt.",
    messageLevelDeleted: "Level gelöscht.",
    messageLevelExported: "Level exportiert und dem Spiel hinzugefügt.",
    messageLevelAddedToGame: "Level exportiert und dem Spiel hinzugefügt.",
    messageConfigExported: "Konfiguration exportiert. Die Datei kann mit der Projektdatei überschrieben werden.",
    messageConfigExportedOnline: "Online-Konfiguration exportiert ({count} Levels).",
    messageNoExportableOnlineLevel: "Kein Online-Level zum Exportieren verfügbar.",
    messageLevelImported: "Level importiert und dem Spiel hinzugefügt.",
    messageConfigImported: "Konfiguration importiert.",
    validationEmptyLayout: "Das Level muss mindestens eine Zeile haben.",
    validationMinSize: "Das Level muss exakt 15x11 groß sein.",
    validationRowLength: "Jede Zeile muss gleich viele Spalten haben.",
    validationPlayerMissing: "Eine Startposition für den Spieler ist erforderlich.",
    validationExitMissing: "Eine Ausgangsposition ist erforderlich.",
    validationEnemyMissing: "Mindestens ein Gegner muss auf dem Level sein.",
    messageCouldNotReadFile: "Die Datei konnte nicht verarbeitet werden.",
    messageCouldNotReadConfigFile: "Der Inhalt der Konfigurationsdatei konnte nicht verarbeitet werden.",
    messageInvalidLayout: "Ungültiges Layout",
    messageOnlineSaveSuccess: "Online-Speichern erfolgreich.",
    messageOnlineLevelNotFoundFallback: "Kein Online-Level gefunden; lokale Liste bleibt aktiv.",
    messageInvalidLevelIdForDelete: "Für das Löschen online wird eine gültige Level-ID benötigt.",
    messageCouldNotDeleteOnlineLevel: "Das Online-Level konnte nicht gelöscht werden.",
    messageOnlineLevelDeletedFallback: "Online-Level gelöscht. Ein neues Basislevel wurde erstellt.",
    messageCouldNotSaveControlsOnline: "Steuerung konnte online nicht gespeichert werden.",
    messageControlsSavedOnline: "Steuerung online gespeichert.",
    messageCouldNotLoadControlsOnline: "Steuerung konnte online nicht geladen werden.",
    messageControlsLoadedOnline: "Steuerung online geladen.",
    messageCouldNotLoadOnlineLevels: "Online-Levels konnten nicht geladen werden.",
    messageOnlineLevelsLoaded: "Online-Levels geladen ({count}).",
    messageNoOnlineLevelFound: "Kein Online-Level verfügbar; lokale Liste bleibt aktiv.",
    messageCouldNotExportOnlineLevels: "Online-Levels konnten nicht exportiert werden.",
    messageCouldNotSaveLevelOnline: "Online-Speichern fehlgeschlagen.",
    messageCouldNotLoadLevelOnline: "Online-Levels konnten nicht geladen werden.",
    messageCouldNotLoadRuntimeLevels: "Laufzeit-Level-Konfiguration konnte nicht geladen werden.",
    messageRuntimeLevelsLoaded: "Laufzeit-Levels geladen ({count}).",
    messageRuntimeLevelsFailed: "Laufzeit-Konfiguration konnte nicht geladen werden; die eingebaute Liste bleibt aktiv.",
    messageLevelExportedAndAdded: "Level exportiert und dem Spiel hinzugefügt.",
    messageConfigExportedAndCanBeOverwritten: "Konfiguration exportiert. Die Datei kann mit der Projektdatei überschrieben werden.",
    messageLevelImportedAndAdded: "Level importiert und dem Spiel hinzugefügt.",
  },
};

export function getDefaultLanguage(): Language {
  if (typeof navigator === "undefined") {
    return "hu";
  }

  const normalized = navigator.language.toLowerCase();
  if (normalized.startsWith("en")) {
    return "en";
  }

  if (normalized.startsWith("de")) {
    return "de";
  }

  return "hu";
}

export function loadLanguage(): Language {
  if (typeof window === "undefined") {
    return getDefaultLanguage();
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === "hu" || raw === "en" || raw === "de") {
    return raw;
  }

  return getDefaultLanguage();
}

export function saveLanguage(language: Language): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, language);
}

export function getLanguageOptions() {
  return [
    { value: "hu" as const, label: DICTIONARY.hu.languageHu },
    { value: "en" as const, label: DICTIONARY.en.languageEn },
    { value: "de" as const, label: DICTIONARY.de.languageDe },
  ];
}

function format(template: string, values?: Record<string, string | number>): string {
  if (!values) {
    return template;
  }

  return Object.entries(values).reduce((result, [key, value]) => {
    return result.replace(new RegExp(`\\{${key}\\}`, "g"), String(value));
  }, template);
}

export function createT(language: Language) {
  const dictionary = DICTIONARY[language];

  return <K extends keyof TranslationSet>(key: K, values?: Record<string, string | number>): string => {
    return format(dictionary[key], values);
  };
}
