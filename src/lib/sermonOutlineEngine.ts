import {
  BibleBook,
  BibleVersionId,
  buildPassageSlides,
  lookupOfflinePassage,
  parseBibleReference,
} from './bibleEngine';
import {
  SermonElementIcon,
  Slide,
  SlideFontFamily,
  ThemeId,
} from '../types/presentation';

export type SermonStylePackId =
  | 'editorial-gold'
  | 'pastel-grace'
  | 'cinematic-sanctuary'
  | 'modern-sunlight'
  | 'classic-scripture'
  | 'vintage-burgundy'
  | 'bold-coral-editorial'
  | 'watercolor-faith';

export interface SermonStylePack {
  id: SermonStylePackId;
  name: string;
  description: string;
  swatch: string;
  coverTheme: ThemeId;
  dividerTheme: ThemeId;
  bodyTheme: ThemeId;
  scriptureTheme: ThemeId;
  quoteTheme: ThemeId;
  closingTheme: ThemeId;
  headingFont: SlideFontFamily;
  bodyFont: SlideFontFamily;
}

export const SERMON_STYLE_PACKS: SermonStylePack[] = [
  {
    id: 'editorial-gold',
    name: 'Editorial Gold',
    description: 'Antique gold frames, serif titles & warm sanctuary elegance',
    swatch: 'linear-gradient(135deg, #f7f1e3 0%, #d4af37 55%, #2c241b 100%)',
    coverTheme: 'botanical-gold-frame',
    dividerTheme: 'sanctuary-cross-glow',
    bodyTheme: 'sanctuary-linen',
    scriptureTheme: 'cathedral-arch',
    quoteTheme: 'botanical-gold-frame',
    closingTheme: 'sanctuary-cross-glow',
    headingFont: 'georgia',
    bodyFont: 'source-sans',
  },
  {
    id: 'pastel-grace',
    name: 'Pastel Grace',
    description: 'Soft rose quartz, oat botanical & airy periwinkle warmth',
    swatch: 'linear-gradient(135deg, #fde2eb 0%, #f3efe4 55%, #dcd6f7 100%)',
    coverTheme: 'pastel-rose-quartz',
    dividerTheme: 'pastel-periwinkle-cloud',
    bodyTheme: 'pastel-matcha-oat',
    scriptureTheme: 'grace-ivory',
    quoteTheme: 'pastel-rose-quartz',
    closingTheme: 'pastel-periwinkle-cloud',
    headingFont: 'lora',
    bodyFont: 'inter',
  },
  {
    id: 'cinematic-sanctuary',
    name: 'Dark Cinematic',
    description: 'High-contrast twilight indigo, starlight & glowing gold',
    swatch: 'linear-gradient(135deg, #111827 0%, #312e81 55%, #d9a441 100%)',
    coverTheme: 'sanctuary-cross-glow',
    dividerTheme: 'aurora-praise',
    bodyTheme: 'starlight',
    scriptureTheme: 'still-waters',
    quoteTheme: 'sanctuary-cross-glow',
    closingTheme: 'aurora-praise',
    headingFont: 'georgia',
    bodyFont: 'atkinson',
  },
  {
    id: 'modern-sunlight',
    name: 'Modern Sunlight',
    description: 'Luminous morning beams, stained glass prism & clean lines',
    swatch: 'linear-gradient(135deg, #fef3c7 0%, #fbbf24 50%, #7dd3fc 100%)',
    coverTheme: 'morning-sunbeams',
    dividerTheme: 'stained-glass-prism',
    bodyTheme: 'grace-ivory',
    scriptureTheme: 'pastel-sky',
    quoteTheme: 'golden-hour',
    closingTheme: 'morning-sunbeams',
    headingFont: 'inter',
    bodyFont: 'source-sans',
  },
  {
    id: 'classic-scripture',
    name: 'Classic Cathedral',
    description: 'Timeless church arches, evergreen & reverent Calvary tones',
    swatch: 'linear-gradient(135deg, #1b4332 0%, #3b1d2a 55%, #f5efe6 100%)',
    coverTheme: 'cathedral-arch',
    dividerTheme: 'calvary',
    bodyTheme: 'grace-ivory',
    scriptureTheme: 'evergreen',
    quoteTheme: 'cathedral-arch',
    closingTheme: 'calvary',
    headingFont: 'garamond',
    bodyFont: 'lora',
  },
  {
    id: 'vintage-burgundy',
    name: 'Vintage Burgundy Gold',
    description: 'Deep velvet burgundy with ornate gold frames & classic serif elegance',
    swatch: 'linear-gradient(135deg, #4a0f14 0%, #7f1d2d 55%, #e0b96e 100%)',
    coverTheme: 'christmas-crimson',
    dividerTheme: 'calvary',
    bodyTheme: 'botanical-gold-frame',
    scriptureTheme: 'christmas-crimson',
    quoteTheme: 'calvary',
    closingTheme: 'christmas-crimson',
    headingFont: 'georgia',
    bodyFont: 'lora',
  },
  {
    id: 'bold-coral-editorial',
    name: 'Bold Peach & Coral',
    description: 'Modern warm peach canvas with punchy bold typography & high-energy emphasis',
    swatch: 'linear-gradient(135deg, #ffefe8 0%, #f25c30 60%, #18181b 100%)',
    coverTheme: 'pastel-peach',
    dividerTheme: 'golden-hour',
    bodyTheme: 'pastel-peach',
    scriptureTheme: 'grace-ivory',
    quoteTheme: 'pastel-peach',
    closingTheme: 'golden-hour',
    headingFont: 'inter',
    bodyFont: 'inter',
  },
  {
    id: 'watercolor-faith',
    name: 'Watercolor Meadow',
    description: 'Warm parchment, botanical sage & sepia golden-hour harmony',
    swatch: 'linear-gradient(135deg, #f9f5ee 0%, #c9a678 55%, #563c24 100%)',
    coverTheme: 'sanctuary-linen',
    dividerTheme: 'botanical-olive',
    bodyTheme: 'pastel-matcha-oat',
    scriptureTheme: 'sanctuary-linen',
    quoteTheme: 'botanical-gold-frame',
    closingTheme: 'botanical-olive',
    headingFont: 'palatino',
    bodyFont: 'source-sans',
  },
];

export interface PhotoSuggestion {
  topic: string;
  prompt: string;
  recommendedIcon: SermonElementIcon;
}

export interface GeneratedSermonSlide {
  slide: Slide;
  role: 'cover' | 'divider' | 'points' | 'scripture' | 'quote' | 'application';
  photoSuggestion?: PhotoSuggestion;
}

export interface GenerateSermonOptions {
  rawOutline: string;
  stylePackId: SermonStylePackId;
  churchName?: string;
  overrideTitle?: string;
  overrideSeries?: string;
  overridePreacher?: string;
  overrideScripture?: string;
  autoFetchVerses?: boolean;
  primaryVersion?: BibleVersionId;
  secondaryVersion?: BibleVersionId | null;
  primaryBooks?: BibleBook[] | null;
  secondaryBooks?: BibleBook[] | null;
}

interface VisualKeywordRule {
  keywords: RegExp;
  topic: string;
  prompt: string;
  icon: SermonElementIcon;
}

const VISUAL_RULES: VisualKeywordRule[] = [
  {
    keywords: /\b(cross|calvary|blood|grace|salvation|redeem|forgiv|sacrifice|crucif|savior|saviour|gospel)\b/i,
    topic: 'Cross & Grace',
    prompt: 'Wooden cross silhouette at sunset or warm glowing light',
    icon: 'cross',
  },
  {
    keywords: /\b(bible|word|scripture|truth|teach|law|command|lamp|wisdom|study)\b/i,
    topic: 'Open Bible & Truth',
    prompt: 'Open Bible on a wooden table with warm natural light',
    icon: 'bible',
  },
  {
    keywords: /\b(spirit|peace|dove|rest|comfort|gentle|quiet|still|calm|meditat)\b/i,
    topic: 'Peace & Holy Spirit',
    prompt: 'Soft clouds, white dove, or calm morning sky',
    icon: 'dove',
  },
  {
    keywords: /\b(king|crown|glory|victory|reign|throne|majesty|heaven|eternal|triumph)\b/i,
    topic: 'Victory & Glory',
    prompt: 'Golden sky rays over mountain peaks or royal crown emblem',
    icon: 'crown',
  },
  {
    keywords: /\b(love|heart|family|compassion|mercy|fellowship|brother|sister|unity|marriage|children)\b/i,
    topic: 'Love & Fellowship',
    prompt: 'Warm church fellowship, family hands, or congregation in worship',
    icon: 'heart',
  },
  {
    keywords: /\b(light|dawn|morning|hope|joy|new|resurrect|shine|sunrise|awake|bright)\b/i,
    topic: 'Light & New Hope',
    prompt: 'Golden sunrise breaking through clouds or open horizon',
    icon: 'sunburst',
  },
  {
    keywords: /\b(grow|fruit|harvest|seed|vine|branch|mission|nations|serve|steward|blessing)\b/i,
    topic: 'Growth & Harvest',
    prompt: 'Olive branch, golden wheat field, or flourishing vineyard',
    icon: 'olive',
  },
  {
    keywords: /\b(storm|water|river|sea|anchor|trial|fear|trust|walk|faith|strength|shield)\b/i,
    topic: 'Faith in the Storm',
    prompt: 'Calm waters after a storm or sunlit ocean waves',
    icon: 'waves',
  },
];

export function suggestVisualForText(text: string, fallbackIcon: SermonElementIcon = 'cross'): PhotoSuggestion {
  for (const rule of VISUAL_RULES) {
    if (rule.keywords.test(text)) {
      return {
        topic: rule.topic,
        prompt: rule.prompt,
        recommendedIcon: rule.icon,
      };
    }
  }
  return {
    topic: 'Worship Atmosphere',
    prompt: 'Warm church sanctuary, sunlit sky, or subtle scenic landscape',
    recommendedIcon: fallbackIcon,
  };
}

/**
 * Extracts inline Bible references from a line of outline text (e.g. "Read John 3:16-18" or "(Romans 8:28)").
 */
export function extractBibleRefFromLine(line: string): string | null {
  const regex =
    /\b((?:[1-3]\s*)?(?:Genesis|Gen|Exodus|Exod|Exo|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Judg|Ruth|Samuel|Sam|Kings|Kgs|Chronicles|Chron|Chr|Ezra|Nehemiah|Neh|Esther|Est|Job|Psalms?|Psa|Ps|Salmo|Proverbs|Prov|Ecclesiastes|Eccl|Song of Solomon|Isaiah|Isa|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek|Daniel|Dan|Hosea|Hos|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Zech|Malachi|Mal|Matthew|Matt|Mt|Mark|Mk|Luke|Lk|John|Jn|Juan|Acts|Romans|Rom|Corinthians|Cor|Galatians|Gal|Ephesians|Eph|Philippians|Phil|Colossians|Col|Thessalonians|Thess|Timothy|Tim|Titus|Philemon|Hebrews|Heb|James|Jas|Peter|Pet|Jude|Revelation|Rev|Bugna)\.?\s*\d+\s*[:.,]\s*\d+(?:\s*[-–]\s*\d+)?)\b/i;
  const match = line.match(regex);
  return match ? match[1].trim() : null;
}

function stripBulletPrefix(line: string): string {
  return line.replace(/^\s*(?:[•▪▫‣◦●○◆◇➤➔→\-*+]|(?:\(?[a-zA-Z]\)|[a-zA-Z]\.))\s+/, '').trim();
}

function isMajorHeadingLine(line: string): { isMajor: boolean; badge?: string; clean: string } {
  const trimmed = line.trim();
  // Roman numerals: I. / II. / III. / IV. / V.
  const romanMatch = trimmed.match(/^([IVX]{1,4})[.)]\s+(.+)$/);
  if (romanMatch) {
    return {
      isMajor: true,
      badge: `POINT ${romanMatch[1]}`,
      clean: romanMatch[2].trim(),
    };
  }
  // Numbered points: 1. / 2. / 3)
  const numMatch = trimmed.match(/^(\d{1,2})[.)]\s+(.+)$/);
  if (numMatch) {
    return {
      isMajor: true,
      badge: `POINT ${numMatch[1]}`,
      clean: numMatch[2].trim(),
    };
  }
  // Explicit "Point 1:" / "Part 2:" / "Step 1:"
  const pointMatch = trimmed.match(/^(Point|Part|Step|Principle|Truth)\s+(\d+|[IVX]+)\s*[:.-]\s*(.+)$/i);
  if (pointMatch) {
    return {
      isMajor: true,
      badge: `${pointMatch[1].toUpperCase()} ${pointMatch[2].toUpperCase()}`,
      clean: pointMatch[3].trim(),
    };
  }
  // Markdown headings (# / ##)
  const mdMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
  if (mdMatch) {
    return {
      isMajor: true,
      badge: 'KEY POINT',
      clean: mdMatch[1].trim(),
    };
  }
  return { isMajor: false, clean: trimmed };
}

function isApplicationHeading(line: string): boolean {
  return /^(application|conclusion|challenge|takeaway|altar call|response|closing|reflection|life application)\b/i.test(
    line.trim().replace(/^#+\s*/, '')
  );
}

function isQuoteLine(line: string): boolean {
  const t = line.trim();
  return (
    (t.startsWith('"') && t.endsWith('"') && t.length > 10) ||
    (t.startsWith('“') && t.endsWith('”') && t.length > 10) ||
    /^quote\s*:/i.test(t)
  );
}

export function generateCreativeSermonDeck(options: GenerateSermonOptions): {
  title: string;
  slides: GeneratedSermonSlide[];
} {
  const pack =
    SERMON_STYLE_PACKS.find((p) => p.id === options.stylePackId) ?? SERMON_STYLE_PACKS[0];

  const rawLines = options.rawOutline
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  let title = (options.overrideTitle ?? '').trim();
  let series = (options.overrideSeries ?? '').trim();
  let preacher = (options.overridePreacher ?? '').trim();
  let mainScripture = (options.overrideScripture ?? '').trim();

  const bodyLines: string[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = rawLines[i].trim();
    const titleMeta = trimmed.match(/^(?:title|sermon|message|topic)\s*:\s*(.+)$/i);
    if (titleMeta && !title) {
      title = titleMeta[1].trim();
      continue;
    }
    const seriesMeta = trimmed.match(/^series\s*:\s*(.+)$/i);
    if (seriesMeta && !series) {
      series = seriesMeta[1].trim();
      continue;
    }
    const preacherMeta = trimmed.match(/^(?:preacher|speaker|pastor|by)\s*:\s*(.+)$/i);
    if (preacherMeta && !preacher) {
      preacher = preacherMeta[1].trim();
      continue;
    }
    const textMeta = trimmed.match(/^(?:text|scripture|passage|bible|verse)\s*:\s*(.+)$/i);
    if (textMeta && !mainScripture) {
      mainScripture = textMeta[1].trim();
      continue;
    }

    // If first non-metadata line has no bullet/number prefix, treat it as the Sermon Title
    if (!title && bodyLines.length === 0) {
      const majorCheck = isMajorHeadingLine(trimmed);
      const isBullet = /^\s*[•▪▫‣◦●○◆◇➤➔→\-*+]\s+/.test(trimmed);
      if (!majorCheck.isMajor && !isBullet && !isQuoteLine(trimmed)) {
        title = trimmed.replace(/^#+\s*/, '');
        continue;
      }
    }

    bodyLines.push(trimmed);
  }

  if (!title) {
    title = 'Sunday Message';
  }

  const generated: GeneratedSermonSlide[] = [];
  const seenScriptures = new Set<string>();
  const nowId = Date.now();
  let slideCounter = 0;
  const nextId = (prefix: string) => `sermon-${prefix}-${nowId}-${++slideCounter}`;

  const pushAutoScripture = (refText: string) => {
    if (options.autoFetchVerses === false || !options.primaryBooks) return;
    const parsed = parseBibleReference(refText);
    if (!parsed) return;
    const key = `${parsed.bookIndex}:${parsed.chapter}:${parsed.startVerse ?? 0}-${parsed.endVerse ?? 0}`;
    if (seenScriptures.has(key)) return;
    seenScriptures.add(key);

    const primaryVersion = options.primaryVersion ?? 'kjv';
    const primaryPassage = lookupOfflinePassage(options.primaryBooks, parsed, primaryVersion);
    if (!primaryPassage || primaryPassage.verses.length === 0) return;

    const secondaryPassage =
      options.secondaryVersion &&
      options.secondaryVersion !== primaryVersion &&
      options.secondaryBooks
        ? lookupOfflinePassage(options.secondaryBooks, parsed, options.secondaryVersion)
        : null;

    // Limit very long whole-chapter references to first 6 verses so deck stays crisp
    const trimmedPrimary =
      primaryPassage.verses.length > 6
        ? { ...primaryPassage, verses: primaryPassage.verses.slice(0, 6) }
        : primaryPassage;
    const trimmedSecondary =
      secondaryPassage && secondaryPassage.verses.length > 6
        ? { ...secondaryPassage, verses: secondaryPassage.verses.slice(0, 6) }
        : secondaryPassage;

    const bibleSlides = buildPassageSlides(trimmedPrimary, trimmedSecondary, {
      layout: 'grouped',
    });

    for (const bSlide of bibleSlides) {
      generated.push({
        role: 'scripture',
        slide: {
          ...bSlide,
          id: nextId('bible'),
          themeId: pack.scriptureTheme,
          style: {
            fontFamily: pack.bodyFont,
            textShadow: true,
          },
          elements: {
            icon: 'bible',
            iconPosition: 'top',
            badgeText: 'SCRIPTURE',
            showDivider: true,
            showCalloutBox: !bSlide.dualColumns,
            showFrameBorder: pack.id === 'editorial-gold' || pack.id === 'classic-scripture',
          },
        },
      });
    }
  };

  // 1. Creative Title Cover Slide
  const coverVisual = suggestVisualForText(`${title} ${series} ${mainScripture}`, 'cross');
  const coverLines: string[] = [];
  if (mainScripture) coverLines.push(mainScripture);
  if (preacher) coverLines.push(preacher);
  if (coverLines.length === 0 && options.churchName) {
    coverLines.push(options.churchName);
  }

  generated.push({
    role: 'cover',
    photoSuggestion: coverVisual,
    slide: {
      id: nextId('cover'),
      label: 'Title',
      isTitleSlide: true,
      heading: title,
      lines: coverLines,
      themeId: pack.coverTheme,
      style: {
        fontFamily: pack.headingFont,
        textShadow: true,
      },
      elements: {
        icon: coverVisual.recommendedIcon,
        iconPosition: 'top',
        badgeText: series ? series.toUpperCase() : 'SUNDAY MESSAGE',
        showDivider: true,
        showFrameBorder: true,
      },
    },
  });

  // Auto-pull Main Scripture right after the cover slide if provided
  if (mainScripture) {
    const extractedMain = extractBibleRefFromLine(mainScripture) ?? mainScripture;
    pushAutoScripture(extractedMain);
  }

  // 2. Parse outline into structured sections (dividers, bullets, quotes, scriptures, application)
  let currentSectionTitle = title;
  let currentBadge = 'KEY POINTS';
  let bulletBuffer: string[] = [];
  let inApplication = false;

  const flushBullets = () => {
    if (bulletBuffer.length === 0) return;
    // Chunk bullets into readable slides of max 3 bullets per slide so text stays big on TV
    for (let i = 0; i < bulletBuffer.length; i += 3) {
      const chunk = bulletBuffer.slice(i, i + 3);
      const partLabel =
        bulletBuffer.length > 3
          ? `${currentBadge} (${Math.floor(i / 3) + 1})`
          : inApplication
            ? 'Application'
            : currentBadge;
      const visual = suggestVisualForText(`${currentSectionTitle} ${chunk.join(' ')}`, 'bible');

      generated.push({
        role: inApplication ? 'application' : 'points',
        photoSuggestion: i === 0 ? visual : undefined,
        slide: {
          id: nextId(inApplication ? 'app' : 'pts'),
          label: partLabel,
          heading: currentSectionTitle,
          lines: chunk.map((b) => `• ${b}`),
          themeId: inApplication ? pack.closingTheme : pack.bodyTheme,
          style: {
            fontFamily: pack.bodyFont,
            textAlign: 'left',
            textShadow: true,
          },
          elements: {
            icon: visual.recommendedIcon,
            iconPosition: 'corner',
            badgeText: inApplication ? 'APPLICATION' : currentBadge,
            showDivider: true,
            showCalloutBox: inApplication,
            showFrameBorder: pack.id === 'editorial-gold',
          },
        },
      });
    }
    bulletBuffer = [];
  };

  for (const rawLine of bodyLines) {
    const trimmed = rawLine.trim();

    if (isApplicationHeading(trimmed)) {
      flushBullets();
      inApplication = true;
      const cleaned = trimmed.replace(/^#+\s*/, '').replace(/:$/, '').trim();
      const parts = cleaned.split(':');
      currentSectionTitle = parts[0].trim() || 'Life Application';
      currentBadge = 'APPLICATION';
      if (parts[1]?.trim()) {
        bulletBuffer.push(parts.slice(1).join(':').trim());
      }
      continue;
    }

    if (isQuoteLine(trimmed)) {
      flushBullets();
      const cleanQuote = trimmed.replace(/^quote\s*:\s*/i, '').replace(/^[“"]|[”"]$/g, '').trim();
      const visual = suggestVisualForText(cleanQuote, 'dove');
      generated.push({
        role: 'quote',
        photoSuggestion: visual,
        slide: {
          id: nextId('quote'),
          label: 'Quote',
          heading: 'Key Takeaway',
          lines: [`“${cleanQuote}”`],
          themeId: pack.quoteTheme,
          style: {
            fontFamily: pack.headingFont,
            italic: true,
            textShadow: true,
          },
          elements: {
            icon: visual.recommendedIcon,
            iconPosition: 'watermark',
            badgeText: 'KEY THOUGHT',
            showDivider: true,
            showCalloutBox: true,
            showFrameBorder: true,
          },
        },
      });
      continue;
    }

    const major = isMajorHeadingLine(trimmed);
    if (major.isMajor) {
      flushBullets();
      inApplication = false;
      currentSectionTitle = major.clean;
      currentBadge = major.badge ?? 'KEY POINT';
      const pointVisual = suggestVisualForText(major.clean, 'sunburst');

      // Creative Section Divider Slide for every Major Point
      generated.push({
        role: 'divider',
        photoSuggestion: pointVisual,
        slide: {
          id: nextId('div'),
          label: currentBadge,
          isTitleSlide: true,
          heading: major.clean,
          lines: [],
          themeId: pack.dividerTheme,
          style: {
            fontFamily: pack.headingFont,
            textShadow: true,
          },
          elements: {
            icon: pointVisual.recommendedIcon,
            iconPosition: 'top',
            badgeText: currentBadge,
            showDivider: true,
            showFrameBorder: true,
          },
        },
      });

      const inlineRef = extractBibleRefFromLine(major.clean);
      if (inlineRef) {
        pushAutoScripture(inlineRef);
      }
      continue;
    }

    // Check if the line is purely a Bible reference (e.g. "Romans 8:28" or "- John 3:16")
    const stripped = stripBulletPrefix(trimmed);
    const parsedStandalone = parseBibleReference(stripped.replace(/^[(\[]|[)\]]$/g, ''));
    if (parsedStandalone && stripped.length <= 36) {
      flushBullets();
      pushAutoScripture(stripped);
      continue;
    }

    bulletBuffer.push(stripped);

    // If the bullet also mentions a Bible verse, flush after this bullet and show the verse slide!
    const embeddedRef = extractBibleRefFromLine(stripped);
    if (embeddedRef && options.autoFetchVerses !== false && options.primaryBooks) {
      flushBullets();
      pushAutoScripture(embeddedRef);
    }
  }

  flushBullets();

  return {
    title,
    slides: generated,
  };
}
