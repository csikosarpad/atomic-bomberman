# Atomic Bomberman Backend

Ez a mappa a deployolható backend anyagokat tartalmazza: PHP API, SQL sémák, és a szerverre feltölthető konfigurációs segédfájlok.

## Cél

- A frontend csak HTTP API-n keresztül kommunikáljon a backenddel.
- A mentett pályák és beállítások MariaDB-ben legyenek tárolva.
- A backend külön telepíthető legyen Apache + PHP környezetbe.

## Mappa struktúra

- `api/` - PHP végpontok
- `sql/` - adatbázis séma és seed fájlok
- `deploy/` - feltöltési, telepítési és üzemeltetési jegyzetek

## Windows helyi fejlesztéshez szükséges környezet

Ajánlott opciók:

- XAMPP
- Laragon
- WAMP
- Egyedi Apache + PHP + MariaDB telepítés

Szükséges komponensek:

- Apache webkiszolgáló
- PHP 8.x
- MariaDB vagy MySQL kompatibilis szerver
- PHP kiterjesztések:
  - `mysqli`
  - `json`
  - `mbstring`
  - `curl` (ha később külső hívás kell)

Windowsos fejlesztési minta:

1. Másold a `backend/` mappát a helyi webroot alá vagy tedd külön virtuális host alá.
2. Hozz létre egy `config.php` fájlt a `config.example.php` alapján.
3. phpMyAdminban válaszd ki a céladatbázist, jelenleg ez a `delawerh_atomicbomb`, és importáld a `sql/001_init.sql` sémát ebbe az adatbázisba.
4. Nyisd meg a `api/health.php` végpontot ellenőrzéshez.
5. A frontendben állítsd be a `VITE_API_BASE_URL` értékét a backend URL-re.

A jelenlegi séma táblanév-prefixe `atbomb_`, így a táblák például `atbomb_levels`, `atbomb_settings` és `atbomb_api_audit_log` néven jönnek létre a `delawerh_atomicbomb` adatbázison belül.

## Lépésről-lépésre feltöltési útmutató a delawer.hu szerverre

Ha a szerver könyvtárstruktúrája nagyjából így néz ki:

- `domains/`
- `domains/delawer.hu/`
- `domains/delawer.hu/public_html/`

akkor a Bomberman projektet így érdemes felrakni:

### 1. Frontend build kimenet

Feltöltési cél:

- `domains/delawer.hu/public_html/atomic-bomberman/`

Ide menjen a frontend build teljes tartalma, különösen:

- `index.html`
- `assets/`
- a build által generált CSS/JS fájlok

### 2. Backend PHP API

Feltöltési cél:

- `domains/delawer.hu/public_html/atomic-bomberman/api/`

Ide menjenek ezek a fájlok:

- `backend/api/health.php`
- `backend/api/_bootstrap.php`
- `backend/api/_repository.php`
- `backend/api/levels/save.php`
- `backend/api/levels/list.php`
- `backend/api/levels/get.php`
- `backend/api/levels/delete.php`
- `backend/api/settings/save.php`
- `backend/api/settings/get.php`

### 3. Titkos config fájl

Feltöltési cél:

- `domains/delawer.hu/public_html/atomic-bomberman/config.php`

Mivel ebben a tárhelystruktúrában jelenleg csak `public_html` van, ide kerüljön a config fájl is, és ne legyen publikusan listázható.

Ez alapján a backend a saját DB-konfigurációját innen olvassa:

- adatbázisnév: `delawerh_atomicbomb`
- táblaprefix: `atbomb_`

### 4. SQL és deploy jegyzetek

Feltöltési cél:

- `domains/delawer.hu/public_html/atomic-bomberman/sql/`
- `domains/delawer.hu/public_html/atomic-bomberman/deploy/`

Ezeket nem kötelező feltölteni, de ha felkerülnek, a könyvtárlistázás legyen tiltva.

### 5. Feltöltési sorrend

1. Importáld a `sql/001_init.sql` sémát a `delawerh_atomicbomb` adatbázisba.
2. Másold fel a `config.php` fájlt a `public_html/atomic-bomberman/` alá.
3. Másold fel az API PHP fájlokat a `public_html/atomic-bomberman/api/` alá.
4. Másold fel a frontend buildet a `public_html/atomic-bomberman/` alá.
5. Állítsd be a frontend `.env.production` vagy buildkörnyezet értékében a live API URL-t.
6. Ellenőrizd az `api/health.php` végpontot.
7. Teszteld a `levels/save`, `levels/list`, `levels/get`, `levels/delete`, `settings/save`, `settings/get` végpontokat.

### 6. Javasolt ellenőrzés

- nyitó oldal: `https://delawer.hu/atomic-bomberman/`
- health: `https://delawer.hu/atomic-bomberman/api/health.php`
- list: `https://delawer.hu/atomic-bomberman/api/levels/list.php`

## Deployment irány

A backendben minden szerveroldali logika itt maradjon, a frontendből csak API kérések menjenek:

- pályamentés
- beállításmentés
- listázás/betöltés/törlés
- később auth és verziózás
- az admin felületen az online mentés/betöltés és a lokális export/import külön vizuális blokkokban jelenik meg

## Jelenlegi API állapot

A backend jelenleg már tényleges MariaDB műveleteket végez az alábbi végpontokon:

- `backend/api/levels/save.php`
- `backend/api/levels/list.php`
- `backend/api/levels/get.php`
- `backend/api/levels/delete.php`
- `backend/api/settings/save.php`
- `backend/api/settings/get.php`

A kérések CORS kontroll alatt vannak, és a beállított allowlist alapján engedélyeződnek.

A szerverre feltöltésnél általában ezek kellenek:

- `api/`
- `sql/`
- `deploy/`
- a saját `config.php` (nem verziózott)

## Megjegyzés

A `config.php` fájlt ne commitold; ez tartalmazza a DB hozzáférést és a privát kulcsokat.
