import { AuthorRole } from '../generated/prisma/enums.js';

export type SeedEdition = {
  slug: string;
  title: string;
  number?: number;
  year?: number;
  pageCount?: number;
  authors?: [name: string, role: AuthorRole][];
  /** Editions with the same work are the same story. */
  work?: string;
  /** Belongs on the first edition of the work. */
  workDescription?: string;
};

type SeedSeries = {
  slug: string;
  name: string;
  description?: string;
  finished?: boolean;
  editions: SeedEdition[];
};

export type SeedPublisher = {
  slug: string;
  name: string;
  website?: string;
  description?: string;
  series: SeedSeries[];
};

const { WRITER, ARTIST, COLORIST } = AuthorRole;

const buraAuthors: SeedEdition['authors'] = [
  ['Vesna Murat', WRITER],
  ['Damir Lukin', ARTIST],
];
const orbitaAuthors: SeedEdition['authors'] = [
  ['Lena Kovač', WRITER],
  ['Damir Lukin', ARTIST],
  ['Sara Lindić', COLORIST],
];
const vukAuthors: SeedEdition['authors'] = [
  ['Bojan Selimović', WRITER],
  ['Damir Lukin', ARTIST],
];

/** Every comic, publisher and person here is invented. */
export const catalog: SeedPublisher[] = [
  {
    slug: 'plavi-vagon',
    name: 'Plavi vagon',
    website: 'https://plavi-vagon.example',
    description:
      'Mala kuća koja objavljuje domaće avanturističke i naučnofantastične serijale.',
    series: [
      {
        slug: 'kapetan-bura',
        name: 'Kapetan Bura',
        description: 'Pomorska avantura o kapetanu koji ne veruje kartama.',
        finished: true,
        editions: [
          {
            slug: 'kapetan-bura-1',
            title: 'Prva plima',
            number: 1,
            year: 2022,
            pageCount: 96,
            authors: buraAuthors,
          },
          {
            slug: 'kapetan-bura-11',
            title: 'Ostrvo bez imena',
            number: 11,
            year: 2024,
            pageCount: 96,
            authors: buraAuthors,
          },
          {
            slug: 'kapetan-bura-12',
            title: 'Svetionik koji ne spava',
            number: 12,
            year: 2024,
            pageCount: 96,
            authors: buraAuthors,
            work: 'svetionik',
            workDescription:
              'Svetionik na ostrvu Galeb svetli i danju, a čuvara niko nije video tri nedelje. Bura pristaje po olujnom moru i shvata da svetlo ne doziva brodove, nego nešto ispod njih.',
          },
          {
            slug: 'kapetan-bura-specijal',
            title: 'Svetionik koji ne spava, tvrdi povez',
            year: 2025,
            pageCount: 112,
            authors: buraAuthors,
            work: 'svetionik',
          },
        ],
      },
      {
        slug: 'orbita-9',
        name: 'Orbita 9',
        description: 'Posada stanice koja je trebalo da bude ugašena.',
        editions: [
          {
            slug: 'orbita-9-5',
            title: 'Kiseonik za dvoje',
            number: 5,
            year: 2025,
            pageCount: 64,
            authors: orbitaAuthors,
          },
          {
            slug: 'orbita-9-6',
            title: 'Tiha strana Meseca',
            number: 6,
            year: 2025,
            pageCount: 64,
            authors: orbitaAuthors,
          },
        ],
      },
      {
        slug: 'dvojka-ne-staje',
        name: 'Dvojka ne staje',
        editions: [
          {
            slug: 'dvojka-ne-staje-5',
            title: 'Gužva na okretnici',
            number: 5,
            year: 2024,
            authors: [
              ['Ognjen Pap', WRITER],
              ['Ognjen Pap', ARTIST],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'kula-izdanja',
    name: 'Kula izdanja',
    series: [
      {
        slug: 'vuk-sa-rtnja',
        name: 'Vuk sa Rtnja',
        editions: [
          {
            slug: 'vuk-sa-rtnja-1',
            title: 'Trag u snegu',
            number: 1,
            year: 2023,
            pageCount: 80,
            authors: vukAuthors,
          },
          {
            slug: 'vuk-sa-rtnja-3',
            title: 'Zima na planini',
            number: 3,
            year: 2025,
            pageCount: 80,
            authors: vukAuthors,
          },
        ],
      },
      {
        slug: 'crni-potok',
        name: 'Crni Potok',
        editions: [
          // No authors, year or page count on purpose.
          { slug: 'crni-potok-14', title: 'Most od pepela', number: 14 },
        ],
      },
      { slug: 'tranzistor', name: 'Tranzistor', editions: [] },
    ],
  },
  {
    slug: 'treci-kadar',
    name: 'Treći kadar',
    series: [
      {
        slug: 'ponocna-smena',
        name: 'Ponoćna smena',
        editions: [
          {
            slug: 'ponocna-smena-10',
            title:
              'Sat bez kazaljki i druge priče koje je noćni čuvar ispričao pre nego što je zaključao radionicu',
            number: 10,
            year: 2025,
            pageCount: 128,
            authors: [['Iva Grubor', WRITER]],
          },
        ],
      },
    ],
  },
  { slug: 'prazna-tabla', name: 'Prazna tabla', series: [] },
];
