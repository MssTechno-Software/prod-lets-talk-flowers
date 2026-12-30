// Words and pictures of the flower studio section (FlowerStudio.jsx). The photographs set the mood; they are not
// product photos (credits: src/data/weddingPhotos.js). To use your own photo, replace the import.
import { MEDIA } from '../../data/media.js';
import drapedRoses from '../../assets/images/weddings/draped-roses.webp'; // Samantha Gades
import receptionTable from '../../assets/images/weddings/reception-table.webp'; // Thomas Beaman
import signingTable from '../../assets/images/weddings/signing-table.webp'; // Jonathan Borba

export const PROJECTS = [
  {
    id: 'weddings',
    name: 'Weddings',
    text: 'Your dress, your venue, your season. We design the flowers around them, from the bouquet to the arch.',
    photo: { webp: drapedRoses },
    alt: 'A wedding arch with a long linen drape and a cluster of berry and blush roses',
  },
  {
    id: 'events',
    name: 'Large Events',
    text: 'Galas, dinners and celebrations, planned table by table so the whole room feels like one design.',
    photo: { webp: receptionTable },
    alt: 'A bright dining room with a tall, airy centrepiece of white flowers',
  },
  {
    id: 'brands',
    name: 'Brand Activations',
    text: 'Launches, pop-ups and photo moments, built from flowers in the colours of your brand.',
    photo: { webp: signingTable },
    alt: 'A gilded table set in a bank of white flowers and greenery',
  },
  {
    id: 'appointments',
    name: 'Appointments',
    text: 'Sit down with a florist, talk about the person or the moment, and choose the flowers together.',
    photo: MEDIA.aboutAtelierStudio,
    alt: 'A florist arranging flowers at the long wooden table of a sunlit studio',
  },
];

export const WAYS = [
  { title: 'By appointment', text: 'Time with a florist, kept just for your plans.' },
  { title: 'Online order', text: 'Choose at home, and we make it fresh for you.' },
  { title: 'Scheduled pickup', text: 'Agree on a time, and your flowers are ready.' },
];
