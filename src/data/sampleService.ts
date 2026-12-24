import { ResourceTab, ServiceItem } from '../types/presentation';

export const INITIAL_SERVICE_ITEMS: ServiceItem[] = [
  {
    id: 'svc-opening-song',
    title: 'Opening Song (Video)',
    subtitle: 'Optional — attach your MP4 video file when ready',
    type: 'media',
    slides: [],
  },
  {
    id: 'svc-hymn-1',
    title: 'Hymn 1',
    subtitle: 'Optional — pick from Baptist Hymnal, import, or type lyrics',
    type: 'hymn',
    slides: [],
  },
  {
    id: 'svc-hymn-2',
    title: 'Hymn 2',
    subtitle: 'Optional — pick from Baptist Hymnal, import, or type lyrics',
    type: 'hymn',
    slides: [],
  },
  {
    id: 'svc-choir',
    title: 'Choir',
    subtitle: 'TV: Add lyrics (.docx, .pdf, .pptx, .txt, or type) · Monitor: Choir Video',
    type: 'choir',
    slides: [],
  },
  {
    id: 'svc-message',
    title: 'Message',
    subtitle: 'Optional — import PPT/Word/PDF or add sermon slides',
    type: 'sermon',
    slides: [],
  },
  {
    id: 'svc-praise-god',
    title: 'Praise God',
    subtitle: 'Optional — pick Doxology or song from Baptist Hymnal, import, or type lyrics',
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
