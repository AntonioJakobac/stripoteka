import { getRequestConfig } from 'next-intl/server';
import messages from '../../messages/sr.json';

/** The site has one language, whatever the browser asks for. */
export default getRequestConfig(() => ({
  locale: 'sr-Latn',
  timeZone: 'Europe/Belgrade',
  messages,
}));
