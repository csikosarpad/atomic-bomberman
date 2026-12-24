# Atomic Bomberman (React + PixiJS)

Ez a projekt egy klasszikus Atomic Bomberman játék React + Vite környezetben.

## Célok

- React 19+ használata Vite alapú fejlesztési környezetben
- Kezdetben csak helyi játékmód
- Később online többjátékos mód támogatása (pl. 2 játékos)
- Játékmentés helyi tárolóban, majd online adatbázis verzió

## Fő funkciók

- fix, reszponzív játszható pálya: 15x11
- PixiJS v8 alapú canvas-jelenet deltaidő-vezérelt sprite-animációkkal
- idővisszaszámlálás, pontszámmérés és mentés localStorage-ba
- bombák, power-upok, extra élet és sebesség
- robbanás hatótávolság, robbanásjelzés és villanás effekt
- egyszerű ellenségek, akiket a bomba elpusztít, és akik a játékost is megpróbálhatják elkapni
- kijárat mező, amely csak akkor aktív, ha minden szörny megsemmisült
- győzelem / vereség állapotok: lejárt idő, bomba, szörny vagy kijárat elérése
- zene, hanghatások, ki-/bekapcsolható audio, reset gomb megerősítéssel
- konfigurálható billentyűzet támogatás (nyilak vagy WASD), mobilbarát érintéses vezérlés és egyszerű restart funkció
- külön Admin felület: pályák és alapbeállítások kezelése, JSON export/import
- adminból kezelt custom pályák futásidőben is elérhetőek a játékban
- adminban állítható irányítás: fel/le/bal/jobb, bomba és szünet billentyű
- az admin felületen az online mentés/betöltés és a lokális export/import külön vizuális blokkokban jelenik meg
- háromnyelvű felület: magyar, angol és német fordítási rendszer központi i18n modullal

## Renderelési architektúra

- A React nézet kezeli a HUD-ot, a beviteli vezérlőket, az adminfelületet és az állapotátmeneteket.
- A `src/game/` alatti PixiJS renderer birtokolja a canvas-t, a háttér-, pálya- és entitásrétegeket.
- A játéktér virtuális mérete 720x528 pixel, amely 15 oszlopból és 11 sorból épül fel; desktopon és mobilon ugyanaz a logikai rács méreteződik.
- A rács logikai lépései PixiJS-interpolációval, irány- és KO-animációkkal jelennek meg; az ellenfelek egymással és a játékossal sem foglalhatják ugyanazt a cellát.
- A HUD elkülönült React komponens: ipari keretes digitális idő/pontszám blokk, ellenség-, élet-, bomba- és sebességjelzők, valamint kompakt pause/audio/reset vezérlők; mobilon ugyanaz a panel két soros elrendezésre vált.
- A bomber és tárgy sprite-ok a `plan/bomberman.jpg`, illetve `plan/bombs.jpg` forrásokból készített átlátszó atlaszt használják.
- Az atlasz újragenerálása: `python scripts/prepare_runtime_sprites.py` (Pillow szükséges hozzá).

## Fejlesztési irányok

1. Vite + React 19 projekt inicializálása
2. A program legyen unit tesztelhető
3. Játéktér és fix pálya létrehozása
4. Játéklogika: mozgás, bombák, robbanások, ütközések
5. Idő és pontszám kijelzés
6. Robbanás hatótávolság és robbanásjelzés, egyszerű ellenségek és csapdák
7. Játékállás mentése lokalStorage-ba
8. Több pálya és konfigurációs fájl támogatása
9. Pályaszerkesztő MVP és custom szintkezelés
10. Játékos skin és hangbeállítások
11. Többjátékos / online mód tervezése és megvalósítása
12. Többszörös nyelv / lokalizáció bevezetése
13. Adminfelület / bővített pályakezelés
14. Mobilbarát vezérlés finomhangolása

## Jegyzetek

- A későbbi online verzióhoz szükség lesz backendre és adott esetben websockets-re.
- A pontos pálya- és játékmód konfigurációkat JSON formátumban tároljuk.
- A pálya- és beállításkezelés külön Admin felületen történik, a játékos nézet ettől elválasztva marad.
- A React 19 miatt a `create-vite` és `package.json` frissítése szükséges lehet.

## Online mentés architektúra (API-first)

Az online mentés célja, hogy a frontend és backend minél jobban el legyen választva, és kizárólag API-n keresztül kommunikáljanak.

### Elv

- Frontend (React/Vite): csak HTTP hívásokat végez, adatbázist közvetlenül nem ér el.
- Backend (Apache + PHP): API endpointokat biztosít, validál és adatbázisba ment.
- Adatbázis (MariaDB): pályák és beállítások tartós tárolása.
- A dedikált `delawerh_atomicbomb` adatbázisban a Bomberman táblák `atbomb_` prefixet használnak.
- A deployolható backend anyagok külön a [backend/](backend/) mappában vannak.

### Javasolt API rétegek

- Frontend kliens réteg: `src/api/*`
- Domain logika: meglévő `src/game/*` és `src/app/*` modulok
- Backend API végpontok (példa):
	- `POST /api/levels/save`
	- `GET /api/levels/list`
	- `GET /api/levels/get?id=...`
	- `DELETE /api/levels/delete?id=...`
	- `POST /api/settings/save`
	- `GET /api/settings/get`

### Adatkezelési stratégia

- Elsődleges mentés: backend API.
- Fallback: localStorage (ha API nem elérhető).
- Betöltéskor: ha van online session és API elérhető, online adatok elsőbbséget kapnak.

### Szeparációs szabályok

- Frontend oldalon sem DB kapcsolat, sem szerver oldali secret nem szerepelhet.
- Backend oldalon történik a validáció, jogosultság ellenőrzés és SQL művelet.
- Konfiguráció külön env változókon keresztül történjen:
	- frontend: `VITE_API_BASE_URL`
	- backend: DB host/user/password/schema + `table_prefix`

### Env váltás local és production között

Frontend oldalon a Vite automatikusan betölti a különböző `.env` fájlokat.

- Local fejlesztéshez: `.env.local` vagy `.env.development`
- Production buildhez: `.env.production`

Példák:

- local backend: `VITE_API_BASE_URL=http://localhost:8000`
- production backend: `VITE_API_BASE_URL=https://delawer.hu/atomic-bomberman`

Az API kliens a `src/api/*` rétegen keresztül olvassa ezt az értéket, így a frontend kód nem tartalmaz környezetfüggő URL-t.

### CORS

A PHP backend a bejövő `Origin` alapján engedélyezi a CORS kéréseket.

- engedélyezett origin: `https://delawer.hu`
- local origin példák: `http://localhost:4173`, `http://localhost:5173`
- a preflight `OPTIONS` kérésekre a backend 204-es választ ad
- cookie/session alapú auth esetén `Access-Control-Allow-Credentials: true` is bekapcsolható

### Bevezetési fázisok

1. Online pályamentés az admin felületről (save/list/get/delete) local fallback mellett.
2. Beállítások (pl. keybind) online mentése és visszatöltése.
3. Auth + jogosultsági modell és opcionális verziózás.
4. Az admin felületen az online mentés/betöltés és a lokális export/import külön vizuális blokkokban jelenik meg.

### Hol találod a backend csomagot

- [backend/](backend/) - deployolható PHP API, SQL séma és Windowsos helyi futtatási jegyzetek
- [backend/README.md](backend/README.md) - összefoglaló
- [backend/sql/001_init.sql](backend/sql/001_init.sql) - adatbázis séma
- [backend/deploy/DEPLOY.md](backend/deploy/DEPLOY.md) - szerverre feltöltési jegyzetek
- [backend/deploy/README.local-windows.md](backend/deploy/README.local-windows.md) - Windows helyi setup
- [.env.example](.env.example) - local API base URL minta
- [.env.production.example](.env.production.example) - production API base URL minta

---

## Kapcsolódó fájlok

- `TODO.md` – feladatlista és fejlesztési lépések.
