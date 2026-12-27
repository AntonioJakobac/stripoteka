import { createTranslator } from 'next-intl';
import messages from '../messages/sr.json';

/** The texts of the site, with values put in as the site does it. */
export const translate = createTranslator({ locale: 'sr-Latn', messages });

/** The first part of every key, like "Series" in "Series.empty". */
export const NAMESPACES = Object.keys(messages);
