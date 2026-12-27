import type messages from '../../messages/sr.json';

/** With this, a missing text or a missing value in a sentence stops the build. */
declare module 'next-intl' {
  interface AppConfig {
    Locale: 'sr-Latn';
    Messages: typeof messages;
  }
}
