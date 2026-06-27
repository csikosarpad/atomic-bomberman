# Atomic Bomberman (React)

Ez a projekt egy klasszikus Atomic Bomberman játék React + Vite környezetben.

## Célok

- React 19+ használata Vite alapú fejlesztési környezetben
- Kezdetben csak helyi játékmód
- Később online többjátékos mód támogatása (pl. 2 játékos)
- Játékmentés helyi tárolóban, majd online adatbázis verzió

## Fő funkciók

- fix pálya méret: minimum 10x14
- több pályaszint és konfigurálható pályák
- idővisszaszámlálás és pontszámmérés
- bombák, power-upok, extra élet
- robbanás hatótávolság és robbanásjelzés
- egyszerű ellenség, akit a bomba felrobbant, illetve a fal és bomba közé lehet zárni
- pályaszerkesztő későbbi bővítés
- játékos skin csere / egyszerű skin szerkesztő
- többnyelvű felület: magyar elsőként, később angol és német
- zene, hanghatások, ki-/bekapcsolható audio
- billentyűzet támogatás és mobilbarát kezelhetőség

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
