# Deployment jegyzetek

Ez a mappa a szerverre feltöltéshez és a helyi Windowsos fejlesztéshez tartalmaz rövid, célzott megjegyzéseket.

## Rövid feltöltési lista

1. phpMyAdminban nyisd meg a `delawerh_atomicbomb` adatbázist.
2. Importáld a `backend/sql/001_init.sql` fájlt.
3. Másold fel a `backend/api/` tartalmát ide: `domains/delawer.hu/public_html/atomic-bomberman/api/`.
4. Másold fel a frontend buildet ide: `domains/delawer.hu/public_html/atomic-bomberman/`.
5. Hozd létre a `config.php` fájlt ide: `domains/delawer.hu/public_html/atomic-bomberman/config.php`.
6. Állítsd be a frontend API címet a live URL-re.
7. Nyisd meg: `https://delawer.hu/atomic-bomberman/api/health.php`.

## Fő elv

A frontend és a backend külön legyen kezelve:

- Frontend: Vite build kimenet, statikus fájlok
- Backend: PHP API + SQL + config
- Adatbázis: MariaDB

## Szerverre feltöltés

1. Másold fel a `backend/api/` tartalmát az Apache által elérhető útvonalra.
2. Másold fel a `backend/sql/001_init.sql` fájlt, és futtasd az adatbázison.
3. Hozz létre egy `config.php` fájlt a `config.example.php` alapján.
4. Állítsd be a domainhez tartozó API base URL-t a frontendben.
5. A frontend buildelt fájljait a statikus webroot-ba tedd.

## Windowsos helyi tesztelés

Javasolt helyi stack:

- XAMPP vagy Laragon
- PHP 8.x
- MariaDB

Gyors ellenőrzés:

- nyisd meg az `api/health.php` végpontot
- importáld a SQL sémát
- a frontendben állítsd be a `VITE_API_BASE_URL` értékét lokális backend URL-re
