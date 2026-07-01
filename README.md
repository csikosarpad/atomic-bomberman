# Atomic Bomberman (React)

Ez a projekt egy klasszikus Atomic Bomberman játék React + Vite környezetben.

## Célok

- React 19+ használata Vite alapú fejlesztési környezetben
- Kezdetben csak helyi játékmód
- Később online többjátékos mód támogatása (pl. 2 játékos)
- Játékmentés helyi tárolóban, majd online adatbázis verzió

## Fő funkciók

- fix pálya méret: 11x11
- idővisszaszámlálás, pontszámmérés és mentés localStorage-ba
- bombák, power-upok, extra élet és sebesség
- robbanás hatótávolság, robbanásjelzés és villanás effekt
- egyszerű ellenségek, akiket a bomba elpusztít, és akik a játékost is megpróbálhatják elkapni
- kijárat mező, amely csak akkor aktív, ha minden szörny megsemmisült
- győzelem / vereség állapotok: lejárt idő, bomba, szörny vagy kijárat elérése
- zene, hanghatások, ki-/bekapcsolható audio, reset gomb megerősítéssel
- billentyűzet támogatás és egyszerű restart funkció

## Fejlesztési irányok

1. Vite + React 19 projekt inicializálása
2. A program legyen unit tesztelhető
3. Játéktér és fix pálya létrehozása
4. Játéklogika: mozgás, bombák, robbanások, ütközések
5. Idő és pontszám kijelzés
6. Robbanás hatótávolság és robbanásjelzés, egyszerű ellenségek és csapdák
6. Játékállás mentése lokalStorage-ba
7. Több pálya és konfigurációs fájl támogatása
8. Játékos skin és hangbeállítások
9. Többjátékos / online mód tervezése és megvalósítása
10. Többszörös nyelv / lokalizáció bevezetése
11. Adminfelület / pályaszerkesztő fejlesztése

## Jegyzetek

- A későbbi online verzióhoz szükség lesz backendre és adott esetben websockets-re.
- A pontos pálya- és játékmód konfigurációkat érdemes JSON formátumban tárolni.
- A React 19 miatt a `create-vite` és `package.json` frissítése szükséges lehet.

---

## Kapcsolódó fájlok

- `TODO.md` – feladatlista és fejlesztési lépések.
