# Atomic Bomberman fejlesztési TODO

## Projekt setup
- [x] Vite + React 19 projekt inicializálása
- [x] `pnpm` csomagkezelő kiválasztása és konfigurálása
- [x] `tsconfig` és `vite.config.ts` beállítása
- [x] A program legyen unit tesztelhető

## Alap játékmotor
- [x] Fix pálya létrehozása (minimum 10x14)
- [x] Játékmező renderelése React komponensekkel
- [x] Játékos mozgás billentyűzettel
- [x] Bombák elhelyezése és robbanás logika
- [x] Falak, ütközések és törhető blokkok kezelése
- [x] Játékidő visszaszámlálás és pontszám kijelzése
- [x] Életek kezelése (alap 3) és azonnali vereség első találatnál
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
- [ ] Lokalizációs rendszer (+ magyar, angol, német)

## Mentés és konfiguráció
- [x] Mentés localStorage-ba
- [x] Pályaszintek konfigurálása JSON fájlban
- [ ] Játékmenet újratöltése és folytatása mentett állással
- [ ] Későbbi online mentés / adatbázis tervezése

## Későbbi bővítések
- [ ] Többjátékos helyi mód (2 játékos billentyűzettel)
- [ ] Online többjátékos mód tervezése / megvalósítása
- [ ] Pályaszerkesztő fejlesztése
- [ ] Admin felület a pályák és beállítások kezeléséhez
- [ ] Mobilbarát vezérlés, érintés kezelése

## Megjegyzések
- Ehhez a projekthez érdemes külön `src/config` könyvtárat használni a pályák és beállítások tárolására.
- A hangokhoz egyszerű toggle gombokat kell biztosítani a HUD-on.
- A `localStorage` kulcsokat verziózható formában érdemes definiálni.
