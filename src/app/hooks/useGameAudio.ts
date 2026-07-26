import { useEffect, useRef } from "react";
import explosionSoundAsset from "@assets/sounds/SCI-FI_BlastExplosion_ShotFire_05_SETHAULDSAUDIO.wav";
import stepSoundAsset from "@assets/sounds/FTSP_Ground_Mono_06.wav";
import backgroundMusicAsset from "@assets/sounds/699689__chocofactory__8-bit-loop.mp3";
import deathSoundAsset from "@assets/sounds/817288__nightdrawr__short-death-sound.mp3";
import playerDeathSoundAsset from "@assets/sounds/523216__feed__death-scream.wav";
import type { GameState } from "@game/engine";

function tryPlay(audio: HTMLAudioElement): void {
  const playResult = audio.play();
  if (typeof playResult?.catch === "function") {
    void playResult.catch(() => undefined);
  }
}

export function useGameAudio(gameState: GameState): void {
  const explosionSoundRef = useRef<HTMLAudioElement | null>(null);
  const stepSoundRef = useRef<HTMLAudioElement | null>(null);
  const deathSoundRef = useRef<HTMLAudioElement | null>(null);
  const playerDeathSoundRef = useRef<HTMLAudioElement | null>(null);
  const backgroundMusicRef = useRef<HTMLAudioElement | null>(null);
  const backgroundMusicFadeTimeoutRef = useRef<number | null>(null);
  const audioEnabledRef = useRef(gameState.audioEnabled);
  const gameStatusRef = useRef(gameState.status);
  const previousPlayerRef = useRef<{ x: number; y: number } | null>(null);
  const previousExplosionSignatureRef = useRef<string>("");
  const previousGameStateRef = useRef(gameState);

  useEffect(() => {
    audioEnabledRef.current = gameState.audioEnabled;
    gameStatusRef.current = gameState.status;
  }, [gameState.audioEnabled, gameState.status]);

  useEffect(() => {
    explosionSoundRef.current = new Audio(explosionSoundAsset);
    stepSoundRef.current = new Audio(stepSoundAsset);
    deathSoundRef.current = new Audio(deathSoundAsset);
    playerDeathSoundRef.current = new Audio(playerDeathSoundAsset);
    backgroundMusicRef.current = new Audio(backgroundMusicAsset);

    if (explosionSoundRef.current) {
      explosionSoundRef.current.volume = 0.35;
    }

    if (stepSoundRef.current) {
      stepSoundRef.current.volume = 0.2;
    }

    if (deathSoundRef.current) {
      deathSoundRef.current.volume = 0.35;
    }

    if (playerDeathSoundRef.current) {
      playerDeathSoundRef.current.volume = 0.45;
    }

    if (backgroundMusicRef.current) {
      backgroundMusicRef.current.volume = 0.001;
      backgroundMusicRef.current.loop = true;
      backgroundMusicRef.current.preload = "auto";
    }

    return () => {
      if (backgroundMusicFadeTimeoutRef.current) {
        window.clearTimeout(backgroundMusicFadeTimeoutRef.current);
      }
      backgroundMusicRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    const tryUnlockBackgroundMusic = () => {
      const audio = backgroundMusicRef.current;
      if (!audio) {
        return;
      }

      if (!audioEnabledRef.current || gameStatusRef.current === "paused") {
        return;
      }

      if (audio.volume <= 0) {
        audio.volume = 0.001;
      }

      tryPlay(audio);
    };

    window.addEventListener("pointerdown", tryUnlockBackgroundMusic);
    window.addEventListener("touchstart", tryUnlockBackgroundMusic, { passive: true });
    window.addEventListener("keydown", tryUnlockBackgroundMusic);

    return () => {
      window.removeEventListener("pointerdown", tryUnlockBackgroundMusic);
      window.removeEventListener("touchstart", tryUnlockBackgroundMusic);
      window.removeEventListener("keydown", tryUnlockBackgroundMusic);
    };
  }, []);

  useEffect(() => {
    const fadeBackgroundMusic = (enabled: boolean) => {
      const audio = backgroundMusicRef.current;
      if (!audio) {
        return;
      }

      if (backgroundMusicFadeTimeoutRef.current) {
        window.clearTimeout(backgroundMusicFadeTimeoutRef.current);
      }

      const shouldPlay = enabled && gameState.status !== "paused";
      const targetVolume = shouldPlay ? 0.12 : 0;
      const startVolume = audio.volume;
      const startTime = window.performance.now();
      const duration = 400;

      const step = () => {
        const elapsed = window.performance.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        audio.volume = startVolume + (targetVolume - startVolume) * eased;

        if (progress < 1) {
          backgroundMusicFadeTimeoutRef.current = window.setTimeout(step, 16);
          return;
        }

        if (!shouldPlay) {
          audio.pause();
          audio.currentTime = 0;
        }
      };

      if (shouldPlay) {
        tryPlay(audio);
        audio.volume = 0.001;
      } else {
        audio.pause();
      }

      step();
    };

    fadeBackgroundMusic(gameState.audioEnabled);
  }, [gameState.audioEnabled, gameState.status]);

  useEffect(() => {
    const playSound = (sound: HTMLAudioElement | null) => {
      if (!gameState.audioEnabled || !sound) {
        return;
      }

      sound.currentTime = 0;
      tryPlay(sound);
    };

    const playerPosition = { x: gameState.player.x, y: gameState.player.y };
    if (previousPlayerRef.current && (previousPlayerRef.current.x !== playerPosition.x || previousPlayerRef.current.y !== playerPosition.y)) {
      playSound(stepSoundRef.current);
    }
    previousPlayerRef.current = playerPosition;

    const explosionSignature = gameState.explosions.map((cell) => `${cell.x},${cell.y}`).join("|");
    const previousExplosionSignature = previousExplosionSignatureRef.current;
    if (explosionSignature && explosionSignature !== previousExplosionSignature) {
      playSound(explosionSoundRef.current);
    }
    previousExplosionSignatureRef.current = explosionSignature;

    const previousEnemies = previousGameStateRef.current?.enemies ?? [];
    const killedEnemies = gameState.enemies.filter((enemy) => {
      if (enemy.alive) {
        return false;
      }

      const priorEnemy = previousEnemies.find((previousEnemy) => previousEnemy.x === enemy.x && previousEnemy.y === enemy.y);
      return priorEnemy?.alive === true;
    });

    if (killedEnemies.length > 0) {
      playSound(deathSoundRef.current);
    }

    const previousPlayerLives = previousGameStateRef.current?.player.lives ?? gameState.player.lives;
    if (previousPlayerLives > 0 && gameState.player.lives === 0) {
      playSound(playerDeathSoundRef.current);
    }

    previousGameStateRef.current = gameState;
  }, [gameState.audioEnabled, gameState.enemies, gameState.explosions, gameState.player.lives, gameState.player.x, gameState.player.y]);
}
