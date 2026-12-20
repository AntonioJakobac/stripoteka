/** Nobody may register under a name that looks like it belongs to us. */
const RESERVED = ['admin', 'urednik', 'stripoteka'];

export const isReserved = (slug: string) => RESERVED.includes(slug);
