# Atomic Bomberman fejlesztési TODO

## Játéklogika javítások (2026-07-27)
- [x] Robbanás terjedésének javítása: a láng nem jelenik meg fal cellán, és nem halad át falon.
- [x] Robbanás terjedésének javítása törhető falnál: a törhető fal cellát eléri és eltünteti, de mögé nem terjed tovább ugyanabban a robbanásban.
- [x] Ellenségölés pontosítása: törhető fal mögött álló ellenség nem hal meg, ha nincs közvetlen robbanási útvonal.
- [x] Játékos-ellenség ütközés javítása: a játékos nem tud büntetlenül áthaladni élő ellenségen.
- [x] Életpont-logika javítása: halálkor csökken az életpont, és retry esetén a maradék élet megmarad.
- [x] Power-up életnövelés ellenőrzése: élet adó power-up felvételekor +1 életpont.
- [x] Regressziós tesztek bővítése a fenti hibákra.

## Projekt setup
- [x] Vite + React 19 projekt inicializálása
- [x] `pnpm` csomagkezelő kiválasztása és konfigurálása
- [x] `tsconfig` és `vite.config.ts` beállítása
- [x] A program legyen unit tesztelhető

## Alap játékmotor
- [x] Fix pálya létrehozása (minimum 10x14)
- [x] Játékmező renderelése React komponensekkel
- [x] Játékos mozgás billentyűzettel
- [x] Konfigurálható billentyűzet kiosztás (irányok + bomba, nyilak/WASD)
- [x] Bombák elhelyezése és robbanás logika
- [x] Falak, ütközések és törhető blokkok kezelése
- [x] Játékidő visszaszámlálás és pontszám kijelzése
- [x] Életek kezelése (alap 3), halálkor életvesztés, és életpont megőrzése pályák között
- [x] Egyszerre aktív bombák limitálása (alap 2), robbanás után újra lerakható
- [x] Pause/Folytatás funkció (gomb + billentyű)

## Játékkiegészítők
- [x] Ajándékok / power-upok megjelenítése
- [x] Extra élet és sebesség növelés
- [x] Hangok és zene beállítása, ki-/bekapcsolható opció
- [x] Robbanás hatótávolság és robbanásjelzés
- [x] Egyszerű ellenség, akit fel lehet robbantani, illetve a bomba és a fal közé lehet zárni
- [x] Ellenség követési logika járható mezőkön (játékos levadászása)
- [x] Kijárat mező megjelenítése és győzelem/vesztés állapotok
- [x] Halott szörnyek nyomainak eltűnése és reset megerősítése
- [ ] Játékos skin váltó felület
- [x] Lokalizációs rendszer (+ magyar, angol, német)

## Mentés és konfiguráció
- [x] Mentés localStorage-ba
- [x] Pályaszintek konfigurálása JSON fájlban
- [ ] Játékmenet újratöltése és folytatása mentett állással
- [ ] Későbbi online mentés / adatbázis tervezése

## Online mentés (API, szeparált frontend/backend)
- [x] Backend API alap létrehozása (`backend/api/`) Apache + PHP környezetben
- [x] MariaDB tábla létrehozása pálya mentésekhez (`levels`)
- [x] MariaDB tábla létrehozása beállítás mentésekhez (`settings`)
- [x] API endpointok: mentés/listázás/betöltés/törlés (`POST/GET/DELETE`)
- [x] Szerver oldali validáció: layout, kötelező mezők, payload méret limit
- [x] Frontend oldali API kliens réteg bevezetése (`src/api/*`), engine/UI-tól elkülönítve
- [x] CORS kezelés a PHP API-ban (`Origin`, `OPTIONS`, allowlist)
- [x] `.env` alapú API base URL kezelés local és production között
- [x] Admin felület bekötése online mentésre (save/load) local fallback mellett
- [x] Konfigurálható vezérlés (keybind) online mentése és visszatöltése
- [x] Az admin felületen az online mentés/betöltés és a lokális export/import külön vizuális blokkokban jelenik meg
- [ ] Egyszerű authentikáció az admin API-hoz (session/token alap)
- [ ] Backend és frontend env-különválasztás (`VITE_API_BASE_URL`, backend/config.php, `table_prefix`)

## Későbbi bővítések
- [ ] Többjátékos helyi mód (2 játékos billentyűzettel)
- [ ] Online többjátékos mód tervezése / megvalósítása
- [x] Pályaszerkesztő felület tervezése és MVP megvalósítása
  - [x] Szerkeszthető 2D rács (cellák: üres, fal, törhető)
  - [x] Játékos, kijárat, power-up és ellenség pozíciók szerkesztése
  - [x] JSON export/import a jelenlegi levels.json formátumhoz
  - [x] Validáció: layout méret, egyértelmű kezdő pozíció, kijárat és ellenségek
  - [x] Custom pályák futásidőben történő elérhetővé tétele a játékban
- [x] Admin felület a pályák és beállítások kezeléséhez
- [x] Mobilbarát vezérlés, érintés kezelése
- [ ] Kontroller/gamepad (konzolos irányítás) támogatás megvalósíthatósági prototípus

## Megjegyzések
- Ehhez a projekthez érdemes külön `src/config` könyvtárat használni a pályák és beállítások tárolására.
- A pályaszerkesztő a jelenlegi `LevelConfig` modellre épüljön, hogy az engine és a jelenlegi JSON formátum közvetlenül kompatibilis maradjon.
- A hangokhoz egyszerű toggle gombokat kell biztosítani a HUD-on.
- A `localStorage` kulcsokat verziózható formában érdemes definiálni.

## Következő prioritás
- [x] A pályaszerkesztőből exportált JSON közvetlenül betölthető legyen a játékba a jelenlegi pályakiválasztási logika mellett.
- [x] Több pálya kezelése a szerkesztőben (lista, kiválasztás, új pálya, törlés).
- [x] Drag-and-drop szerkesztés a rácson gyorsabb módosításhoz.
- [x] A pályák mentése közvetlenül a projekt `src/config/levels.json` fájlába (vagy egy dedikált config állományba).
- [x] Mappa-alapú pályastruktúra támogatása (pl. `field_1/level_1.json`, `field_2/level_1.json`).

## Ellenőrzési irányelv a módosítások során
- [ ] Minden új funkcióhoz ellenőrizni kell a játéklogika kompatibilitását a meglévő engine-ral.
- [x] Minden projekt szintű változtatás után frissíteni kell a TODO-t és a README-t, ha a funkcionalitás vagy az architektúra megváltozik.
- [ ] A fő cél továbbra is: a pályaszerkesztő legyen egyszerűen használható, de ne rontsa el a játékmotor stabilitását.
