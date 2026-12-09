import { saveManager } from './saveManager.js';
import { settingsManager } from './settings.js';
import { GravityRushGame } from './game.js';

async function bootstrap() {
  await saveManager.init();
  settingsManager.init();

  const game = new GravityRushGame();
  await game.init();

  // Expose for debugging/testing if needed
  window.__gravityRush = game;
}

bootstrap().catch((err) => {
  console.error('Failed to initialize Gravity Rush:', err);
});
