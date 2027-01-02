import { ProgramPart } from '../types/presentation';

/**
 * Your Church Program (Order of Worship):
 * 1. Opening Song (video)
 * 2. Silent Meditation (holding words)
 * 3. Opening Prayer (holding words)
 * 4. Hymn 1 (separate file #1)
 * 5. Hymn 2 (separate file #2)
 * 6. Responsive Reading (holding words or linked reading slides)
 * 7. Pastoral Prayer (holding words)
 * 8. Choir (TV: lyrics only · Desktop Monitor: choir video with notes)
 * 9. Message
 * 10. Offertory Prayer (holding words)
 * 11. Offering (holding words)
 * 12. Praise God (song)
 * 13. Hymn 3 (separate file #3)
 * 14. Closing Prayer (holding words)
 */
export const INITIAL_CHURCH_PROGRAM: ProgramPart[] = [
  {
    id: 'prog-opening-song',
    name: 'Opening Song',
    leader: 'Video',
    linkedItemId: 'svc-opening-song',
    preferredMode: 'same',
    fallbackHeading: 'Opening Song',
    fallbackSubtext: 'Attach your opening song video before the service begins.',
    stageNotes: 'Play opening song video (audio on TV only so there is no echo).',
  },
  {
    id: 'prog-silent-meditation',
    name: 'Silent Meditation',
    leader: 'Congregation',
    linkedItemId: null,
    preferredMode: 'same',
    fallbackHeading: 'Silent Meditation',
    fallbackSubtext: '“Be still, and know that I am God.” — Psalm 46:10',
    stageNotes: 'Hold quiet title screen during silent meditation.',
  },
  {
    id: 'prog-opening-prayer',
    name: 'Opening Prayer',
    leader: 'Prayer Leader',
    linkedItemId: null,
    preferredMode: 'same',
    fallbackHeading: 'Opening Prayer',
    fallbackSubtext: 'Let us bow our heads before the Lord.',
    stageNotes: 'Keep holding words displayed during opening prayer.',
  },
  {
    id: 'prog-hymn-1',
    name: 'Hymn 1',
    leader: 'Congregation',
    linkedItemId: 'svc-hymn-1',
    preferredMode: 'same',
    fallbackHeading: 'Hymn 1',
    fallbackSubtext: 'Attach first hymn file (lyrics or video).',
    stageNotes: 'First congregational hymn.',
  },
  {
    id: 'prog-hymn-2',
    name: 'Hymn 2',
    leader: 'Congregation',
    linkedItemId: 'svc-hymn-2',
    preferredMode: 'same',
    fallbackHeading: 'Hymn 2',
    fallbackSubtext: 'Attach second hymn file (lyrics or video).',
    stageNotes: 'Second congregational hymn.',
  },
  {
    id: 'prog-responsive-reading',
    name: 'Responsive Reading',
    leader: 'Leader & Congregation',
    linkedItemId: 'svc-responsive-reading',
    preferredMode: 'same',
    fallbackHeading: 'Responsive Reading',
    fallbackSubtext: 'Leader & Congregation',
    stageNotes: 'Display responsive reading scripture (Leader, Congregation, All Together) after Hymn 2.',
  },
  {
    id: 'prog-pastoral-prayer',
    name: 'Pastoral Prayer',
    leader: 'Pastor',
    linkedItemId: null,
    preferredMode: 'same',
    fallbackHeading: 'Pastoral Prayer',
    fallbackSubtext: 'Bringing our hearts and petitions before the Lord.',
    stageNotes: 'Hold screen during pastoral prayer.',
  },
  {
    id: 'prog-choir',
    name: 'Choir',
    leader: 'Church Choir',
    linkedItemId: 'svc-choir',
    preferredMode: 'choir',
    fallbackHeading: 'Choir Special Music',
    fallbackSubtext: 'TV shows lyrics · Desktop Monitor plays choir notes video.',
    stageNotes: 'Choir Mode active: TV displays lyrics only; Monitor plays the video with musical notes.',
  },
  {
    id: 'prog-message',
    name: 'Message',
    leader: 'Pastor',
    linkedItemId: 'svc-message',
    preferredMode: 'stage',
    fallbackHeading: 'The Message',
    fallbackSubtext: 'Hearing the Word of God',
    stageNotes: 'Stage Mode gives the speaker current slide, next slide, clock, and notes on the monitor.',
  },
  {
    id: 'prog-offertory-prayer',
    name: 'Offertory Prayer',
    leader: 'Prayer Leader',
    linkedItemId: null,
    preferredMode: 'same',
    fallbackHeading: 'Offertory Prayer',
    fallbackSubtext: 'Dedicating our tithes and offerings to the Lord.',
    stageNotes: 'Hold screen during offertory prayer.',
  },
  {
    id: 'prog-offering',
    name: 'Offering',
    leader: 'Ushers',
    linkedItemId: null,
    preferredMode: 'same',
    fallbackHeading: 'Offering',
    fallbackSubtext: '“God loveth a cheerful giver.” — 2 Corinthians 9:7',
    stageNotes: 'Display during collection of the offering.',
  },
  {
    id: 'prog-praise-god',
    name: 'Praise God',
    leader: 'Congregation',
    linkedItemId: 'svc-praise-god',
    preferredMode: 'same',
    fallbackHeading: 'Praise God',
    fallbackSubtext: 'Doxology',
    stageNotes: 'Congregation stands to sing Praise God.',
  },
  {
    id: 'prog-hymn-3',
    name: 'Hymn 3',
    partType: 'hymn',
    leader: 'Congregation',
    linkedItemId: 'svc-hymn-3',
    preferredMode: 'same',
    fallbackHeading: 'Hymn 3',
    fallbackSubtext: 'Attach third hymn file (lyrics or video).',
    stageNotes: 'Third congregational hymn after Praise God.',
  },
  {
    id: 'prog-closing-prayer',
    name: 'Closing Prayer',
    leader: 'Pastor',
    linkedItemId: null,
    preferredMode: 'same',
    fallbackHeading: 'Closing Prayer',
    fallbackSubtext: 'Go in peace to love and serve the Lord.',
    stageNotes: 'Hold until dismissal, then press LOGO (L).',
  },
];
