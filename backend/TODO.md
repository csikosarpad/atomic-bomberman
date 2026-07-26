# Atomic Bomberman backend TODO

## Cél
- A backend külön, deployolható egység legyen.
- A frontend csak API-n keresztül beszéljen vele.
- A dedikált `delawerh_atomicbomb` adatbázison belül az `atbomb_` prefix különítse el a táblákat.
- Az admin felületen az online mentés/betöltés és a lokális export/import külön vizuális blokkokban jelenik meg.

## Feltöltési sorrend
- [x] SQL séma importálhatóvá téve (`backend/sql/001_init.sql`)
- [x] PHP API endpointok elkészítve (`backend/api/`)
- [x] CORS és preflight kezelés beállítva
- [x] `config.example.php` elkészítve
- [ ] `config.php` létrehozása a szerveren
- [ ] `delawerh_atomicbomb` adatbázis kiválasztása phpMyAdminban
- [ ] `atbomb_` prefixelt táblák importja phpMyAdminból
- [ ] API fájlok feltöltése a `public_html/atomic-bomberman/api/` alá
- [ ] Frontend build feltöltése a `public_html/atomic-bomberman/` alá
- [ ] Live API URL beállítása a frontendben
- [x] `api/health.php` ellenőrzése
- [x] Save/list/get/delete végpontok kipróbálása

## Helyi Windows fejlesztés
- [x] XAMPP / Laragon / WAMP / saját Apache + PHP + MariaDB útvonal leírva
- [ ] PHP CLI ellenőrzése a linterhez
- [ ] MariaDB import teszt local környezetben
- [ ] Local `.env` ellenőrzése (`VITE_API_BASE_URL`)

## Megjegyzés
- A `config.php` és a DB jelszó ne kerüljön publikus repóba.
