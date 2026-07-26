-- Seed current src/config/levels.json into atbomb_levels
-- Safe to run multiple times, uses upsert by level_key.

START TRANSACTION;

INSERT INTO atbomb_levels (level_key, name, path, payload_json, version)
VALUES ('classic-1', 'Classic Grid', 'classic-1.json', '{"id":"classic-1","name":"Classic Grid","path":"classic-1.json","timeLeft":90,"maxActiveBombs":2,"player":{"x":1,"y":1,"lives":3,"speed":1},"exit":{"x":9,"y":9},"powerUp":{"x":3,"y":3,"type":"bomb"},"enemies":[{"x":8,"y":1},{"x":3,"y":2},{"x":9,"y":3},{"x":7,"y":5},{"x":5,"y":7}],"layout":["WWWWWWWWWWW","W...B.....W","W.W.WWW.W.W","W.B...B...W","W.W.W.W.W.W","W...BBB...W","W.W.W.W.W.W","W...B...B.W","W.WWW.W.W.W","W.....B...W","WWWWWWWWWWW"]}', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  path = VALUES(path),
  payload_json = VALUES(payload_json),
  version = atbomb_levels.version + 1;

INSERT INTO atbomb_levels (level_key, name, path, payload_json, version)
VALUES ('classic-2', 'Classic Grid 2', 'classic-2.json', '{"id":"classic-2","name":"Classic Grid 2","path":"classic-2.json","timeLeft":90,"maxActiveBombs":2,"player":{"x":1,"y":1,"lives":3,"speed":1},"exit":{"x":9,"y":9},"powerUp":{"x":3,"y":3,"type":"bomb"},"enemies":[{"x":3,"y":2},{"x":5,"y":2},{"x":7,"y":2},{"x":3,"y":4},{"x":7,"y":4}],"layout":["WWWWWWWWWWW","W.........W","W.W.W.W.W.W","W..B.B.B.BW","W.W.W.W.W.W","W..B.B.B.BW","W.W.W.W.W.W","W..B.B.B.BW","W.W.W.W.W.W","W..B.B.B..W","WWWWWWWWWWW"]}', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  path = VALUES(path),
  payload_json = VALUES(payload_json),
  version = atbomb_levels.version + 1;

INSERT INTO atbomb_levels (level_key, name, path, payload_json, version)
VALUES ('classic-3', 'Classic Grid 3', 'classic-3.json', '{"id":"classic-3","name":"Classic Grid 3","path":"classic-3.json","timeLeft":90,"maxActiveBombs":3,"player":{"x":1,"y":3,"lives":3,"speed":1},"exit":{"x":5,"y":4},"powerUp":{"x":6,"y":1,"type":"bomb"},"enemies":[{"x":8,"y":8},{"x":3,"y":7},{"x":7,"y":4},{"x":9,"y":1},{"x":3,"y":1}],"layout":["WWWWWWWWWWW","W...W.....W","W.W.W.WWW.W","W.W...W...W","W...W...BWW","W.W.W.WWB.W","W.W.......W","W...WWWW..W","W.WW.....WW","W....W.W..W","WWWWWWWWWWW"]}', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  path = VALUES(path),
  payload_json = VALUES(payload_json),
  version = atbomb_levels.version + 1;

INSERT INTO atbomb_levels (level_key, name, path, payload_json, version)
VALUES ('classic-4', 'Classic Grid 4', 'custom-level.json', '{"id":"classic-4","name":"Classic Grid 4","path":"custom-level.json","timeLeft":90,"maxActiveBombs":3,"player":{"x":1,"y":1,"lives":3,"speed":1},"exit":{"x":5,"y":6},"powerUp":{"x":7,"y":3,"type":"bomb"},"enemies":[{"x":9,"y":2},{"x":2,"y":6},{"x":5,"y":8},{"x":7,"y":6},{"x":9,"y":9},{"x":5,"y":4}],"layout":["WWWWWWWWWWW","W...W.....W","WWW.W.WWW.W","W...W.....W","WWW...WWW.W","W...W...W.W","WW..W.W.W.W","W..WWWW...W","W.......WWW","WW.W..W...W","WWWWWWWWWWW"]}', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  path = VALUES(path),
  payload_json = VALUES(payload_json),
  version = atbomb_levels.version + 1;

INSERT INTO atbomb_levels (level_key, name, path, payload_json, version)
VALUES ('classic-5', 'Classic Grid 5', 'custom-level.json', '{"id":"classic-5","name":"Classic Grid 5","path":"custom-level.json","timeLeft":90,"maxActiveBombs":3,"player":{"x":5,"y":5,"lives":3,"speed":1},"exit":{"x":0,"y":3},"powerUp":null,"enemies":[{"x":8,"y":2},{"x":3,"y":3},{"x":1,"y":6},{"x":1,"y":9},{"x":8,"y":6},{"x":6,"y":9}],"layout":["WWWWWWWWWWW","W..B.W.W..W","WBW.WW.W.WW","..W..B....W","WBW.W.WWWWW","W...W..B..W","W.WWW..W..W","W.W....W.WW","W.WW.WBW.WW","W.B..W.W..W","WWWWWWWWWWW"]}', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  path = VALUES(path),
  payload_json = VALUES(payload_json),
  version = atbomb_levels.version + 1;

INSERT INTO atbomb_levels (level_key, name, path, payload_json, version)
VALUES ('custom-level', 'Új pálya', 'custom-level.json', '{"id":"custom-level","name":"Új pálya","path":"custom-level.json","timeLeft":90,"maxActiveBombs":2,"player":{"x":1,"y":1,"lives":3,"speed":1},"exit":{"x":9,"y":9},"powerUp":null,"enemies":[],"layout":["WWWWWWWWWWW","W.........W","W.W.W.W.W.W","W.........W","W.W.W.W.W.W","W.........W","W.W.W.W.W.W","W.........W","W.W.W.W.W.W","W.........W","WWWWWWWWWWW"]}', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  path = VALUES(path),
  payload_json = VALUES(payload_json),
  version = atbomb_levels.version + 1;

COMMIT;
