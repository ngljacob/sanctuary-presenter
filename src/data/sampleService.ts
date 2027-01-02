import { ResourceTab, ServiceItem } from '../types/presentation';

export const INITIAL_SERVICE_ITEMS: ServiceItem[] = [
  {
    id: 'svc-opening-song',
    title: 'Opening Song (Video)',
    subtitle: 'Attach an MP4 video when ready',
    type: 'media',
    slides: [],
  },
  {
    id: 'svc-hymn-1',
    title: 'Hymn 1',
    subtitle: 'Select from Baptist Hymnal, import, or enter lyrics',
    type: 'hymn',
    slides: [],
  },
  {
    id: 'svc-hymn-2',
    title: 'Hymn 2',
    subtitle: 'Select from Baptist Hymnal, import, or enter lyrics',
    type: 'hymn',
    slides: [],
  },
  {
    id: 'svc-responsive-reading',
    title: 'Responsive Reading',
    subtitle: 'Choose passage from Bible · Leader & Congregation',
    type: 'scripture',
    slides: [],
  },
  {
    id: 'svc-choir',
    title: 'Choir',
    subtitle: 'TV: Add choir lyrics · Monitor: Attach choir video',
    type: 'choir',
    slides: [],
  },
  {
    id: 'svc-message',
    title: 'Message',
    subtitle: 'Import PowerPoint, Word, or PDF, or create slides',
    type: 'sermon',
    slides: [],
  },
  {
    id: 'svc-praise-god',
    title: 'Praise God',
    subtitle: 'Select Doxology or a hymn, import a file, or enter lyrics',
    type: 'hymn',
    slides: [],
  },
  {
    id: 'svc-hymn-3',
    title: 'Hymn 3',
    subtitle: 'Select from Baptist Hymnal, import, or enter lyrics',
    type: 'hymn',
    slides: [],
  },
];

export const RESOURCE_LIBRARY: Record<ResourceTab, ServiceItem[]> = {
  hymns: [],
  bible: [],
  slides: [],
  media: [],
};
