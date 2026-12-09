// Entry point: SDK wiring only. The logic lives in src/ (calendar integration:
// the integration syncs TimeTree, Gladys stores and shows the events).

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { createService } from './src/service.js';

const gladys = new GladysIntegration();
const service = createService(gladys, { log: logger });

gladys.onCalendarAccountUpdated(async (userSelector) => {
  await service.onAccountUpdated(userSelector);
});

gladys.onConfigUpdated(async (newConfig) => {
  service.setConfig(newConfig);
  await service.syncAll();
});

gladys.on('connected', async () => {
  try {
    service.setConfig(await gladys.getConfig());
    const ok = await service.syncAll();
    await gladys.setConnectionStatus(
      ok,
      ok
        ? undefined
        : {
            en: 'TimeTree sync failed, check your e-mail and password.',
            fr: 'La synchronisation TimeTree a échoué, vérifiez votre e-mail et mot de passe.',
            de: 'TimeTree-Sync fehlgeschlagen, prüfen Sie E-Mail und Passwort.',
            es: 'Falló la sincronización de TimeTree, revise su correo y contraseña.',
          },
    );
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys.setConnectionStatus(false).catch(() => {});
  }
});

gladys.on('disconnected', () => service.stopAll());
gladys.handleShutdown(() => service.stopAll());

logger.info('Starting the TimeTree integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
