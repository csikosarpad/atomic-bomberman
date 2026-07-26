# Helyi Windows backend indítás

Ez a jegyzet azt írja le, mi kell a backend helyi futtatásához Windows alatt.

## Szükséges

- XAMPP / Laragon / WAMP
- PHP 8.x
- MariaDB vagy MySQL kompatibilis adatbázis
- Apache

## Minimális lépések

1. Telepíts egy PHP-s webkörnyezetet.
2. Másold a `backend/` mappát a webroot alá vagy külön virtual host alá.
3. Másold a `config.example.php` fájlt `config.php` névre és töltsd ki.
4. Futtasd a `sql/001_init.sql` sémát.
5. Teszteld a `api/health.php` végpontot.

## Tipp

Ha a frontend külön fut Vite dev serveren, akkor a CORS és az API base URL beállítását is ellenőrizni kell.
