import { NestExpressApplication } from '@nestjs/platform-express';
import { BadRequestFilter } from './common/bad-request.filter.js';
import { FormPipe } from './common/form.pipe.js';
import { readSettings } from './settings.js';

/** Everything the app needs besides its modules, shared by main.ts and the tests. */
export function configureApp(app: NestExpressApplication) {
  const { siteOrigin, siteAddress } = readSettings();
  app.enableCsrfProtection({ trustedOrigins: [siteOrigin] });
  // The visitor's address in X-Forwarded-For is believed only when our site sends it.
  app.set('trust proxy', siteAddress);
  app.useGlobalPipes(new FormPipe());
  app.useGlobalFilters(new BadRequestFilter(app.getHttpAdapter()));
}
