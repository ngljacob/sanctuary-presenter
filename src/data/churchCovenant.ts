import { ServiceItem, Slide } from '../types/presentation';

export const CHURCH_COVENANT_ITEM_ID = 'svc-church-covenant';
const CUSTOM_COVENANT_STORAGE_KEY = 'sanctuary.customCovenant.v1';

export function getDefaultChurchCovenantSlides(
  churchName = 'Redeemed Community Baptist Church'
): Slide[] {
  return [
    {
      id: 'cov-title',
      label: 'Title',
      isTitleSlide: true,
      heading: 'Church Covenant',
      lines: [churchName],
      elements: {
        showDivider: true,
        icon: 'cross',
        iconPosition: 'top',
      },
    },
    {
      id: 'cov-1',
      label: 'Part 1',
      heading: 'Church Covenant',
      lines: [
        'Having been led, as we believe, by the Spirit of God, to receive the Lord Jesus Christ as our Savior, and on the profession of our faith,',
        'having been baptized in the name of the Father, and of the Son, and of the Holy Ghost,',
        'we do now, in the presence of God, angels and this assembly, most solemnly and joyfully enter into covenant with one another, as one body in Christ.',
      ],
    },
    {
      id: 'cov-2a',
      label: 'Part 2a',
      heading: 'Church Covenant',
      lines: [
        'We engage therefore, by the aid of the Holy Spirit, to walk together in Christian love,',
        'to strive for the advancement of this Church, in knowledge, holiness, and comfort;',
        'to promote its prosperity and spirituality; to sustain its worship, ordinances, discipline and doctrines;',
      ],
    },
    {
      id: 'cov-2b',
      label: 'Part 2b',
      heading: 'Church Covenant',
      lines: [
        'to contribute cheerfully and regularly to the support of the ministry,',
        'to expenses of the Church, the relief of the poor and the spread of the gospel through all nations.',
      ],
    },
    {
      id: 'cov-3a',
      label: 'Part 3a',
      heading: 'Church Covenant',
      lines: [
        'We also engage, to maintain family and secret devotions; to religiously educate our children;',
        'to seek the salvation of our kindred and acquaintances; to walk circumspectly in the world;',
        'to be just in our dealings, faithful in our engagements, and exemplary in our deportment;',
      ],
    },
    {
      id: 'cov-3b',
      label: 'Part 3b',
      heading: 'Church Covenant',
      lines: [
        'to avoid all tattling, backbiting, and excessive anger,',
        'to abstain from substance abuse of all kinds,',
        'and to be zealous in our efforts to advance the kingdom of our Savior.',
      ],
    },
    {
      id: 'cov-4a',
      label: 'Part 4a',
      heading: 'Church Covenant',
      lines: [
        'We further engage, to watch over one another in brotherly love; to remember each other in prayer;',
        'to aid each other in sickness and distress;',
        'to cultivate Christian sympathy in feeling and courtesy in speech:',
      ],
    },
    {
      id: 'cov-4b',
      label: 'Part 4b',
      heading: 'Church Covenant',
      lines: [
        'to be slow to take offense, but always ready for reconciliation,',
        'and mindful of the rules of our Savior, to secure it without delay.',
      ],
    },
    {
      id: 'cov-5',
      label: 'Part 5',
      heading: 'Church Covenant',
      lines: [
        'We moreover engage that, when we remove from this place, we will, as soon as possible, unite with some other church where we can carry out the spirit of this covenant and principles of God’s Word.',
        'And now under Him, who brought again from the dead, Our Lord Jesus, be power and glory forever, Amen.',
      ],
    },
  ];
}

export function hasCustomChurchCovenant(): boolean {
  try {
    return typeof localStorage !== 'undefined' && Boolean(localStorage.getItem(CUSTOM_COVENANT_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function loadChurchCovenantSlides(
  churchName = 'Redeemed Community Baptist Church'
): Slide[] {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(CUSTOM_COVENANT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Slide[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    }
  } catch {
    // Ignore storage read errors and fall back to default slides
  }
  return getDefaultChurchCovenantSlides(churchName);
}

export function saveChurchCovenantSlides(slides: Slide[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CUSTOM_COVENANT_STORAGE_KEY, JSON.stringify(slides));
    }
  } catch {
    // Ignore storage write errors
  }
}

export function resetChurchCovenantSlides(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(CUSTOM_COVENANT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage remove errors
  }
}

export function buildChurchCovenantServiceItem(
  churchName = 'Redeemed Community Baptist Church'
): ServiceItem {
  const slides = loadChurchCovenantSlides(churchName);
  return {
    id: CHURCH_COVENANT_ITEM_ID,
    title: 'Church Covenant',
    subtitle: `${slides.length} readable slides · Built-in congregation reading`,
    type: 'welcome',
    slides,
  };
}
