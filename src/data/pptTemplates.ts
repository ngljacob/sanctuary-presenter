import { ServiceItem, ServiceItemType, Slide, SlideStyle, SlideVisualElements, ThemeId } from '../types/presentation';

export type PptTemplateCategory =
  | 'sermon'
  | 'welcome'
  | 'worship'
  | 'seasonal';

export interface PptTemplateDeck {
  id: string;
  name: string;
  category: PptTemplateCategory;
  description: string;
  tags: string[];
  itemType: ServiceItemType;
  defaultThemeId: ThemeId;
  slides: Array<Omit<Slide, 'id'>>;
}

export interface SingleSlideLayoutPreset {
  id: string;
  name: string;
  description: string;
  sampleHeading: string;
  sampleLines: string[];
  isTitleSlide?: boolean;
  themeId?: ThemeId;
  style: SlideStyle;
  elements: SlideVisualElements;
}

/**
 * 100% Offline Built-in Canva-Style Church Presentation Decks.
 * Every slide is fully editable (text, fonts, colors, elements, and backgrounds).
 */
export const PPT_TEMPLATE_DECKS: PptTemplateDeck[] = [
  {
    id: 'tpl-sermon-modern-series',
    name: 'Modern Sermon Series',
    category: 'sermon',
    description: 'Clean editorial 6-slide preaching deck with cover, key verse, 3 points, and prayer.',
    tags: ['Sermon', '6 Slides', 'Editorial'],
    itemType: 'sermon',
    defaultThemeId: 'starlight',
    slides: [
      {
        label: 'Title',
        heading: 'Walking in the Light',
        lines: ['Sunday Message · 1 John 1:5–7'],
        isTitleSlide: true,
        themeId: 'sanctuary-cross-glow',
        style: { fontFamily: 'lora', headingScale: 115, bodyScale: 95, textAlign: 'center', textShadow: true },
        elements: { icon: 'cross', iconPosition: 'top', badgeText: 'SUNDAY MESSAGE', showDivider: true, showFrameBorder: true },
      },
      {
        label: 'Key Verse',
        heading: '1 John 1:7',
        lines: [
          '“But if we walk in the light, as he is in the light,',
          'we have fellowship with one another,',
          'and the blood of Jesus his Son cleanses us from all sin.”',
        ],
        themeId: 'starlight',
        style: { fontFamily: 'lora', textAlign: 'center', italic: true, textShadow: true },
        elements: { icon: 'bible', iconPosition: 'watermark', badgeText: 'KEY VERSE', showCalloutBox: true, showDivider: true },
      },
      {
        label: 'Point 1',
        heading: 'God Is Light Without Darkness',
        lines: [
          'His truth exposes what holds us back and leads us into peace.',
          'We do not have to hide our struggles when we come to Christ.',
        ],
        themeId: 'starlight',
        style: { fontFamily: 'inter', textAlign: 'left', headingScale: 105 },
        elements: { badgeText: 'POINT 1', showDivider: true, showCalloutBox: true },
      },
      {
        label: 'Point 2',
        heading: 'True Fellowship Flows from Grace',
        lines: [
          'Walking in honesty brings real unity in the church family.',
          'Grace turns distant strangers into brothers and sisters.',
        ],
        themeId: 'starlight',
        style: { fontFamily: 'inter', textAlign: 'left', headingScale: 105 },
        elements: { badgeText: 'POINT 2', showDivider: true, showCalloutBox: true },
      },
      {
        label: 'Point 3',
        heading: 'Daily Cleansing & Renewal',
        lines: [
          'The blood of Jesus continually restores our hearts.',
          'Step forward this week in humility, forgiveness, and joy.',
        ],
        themeId: 'starlight',
        style: { fontFamily: 'inter', textAlign: 'left', headingScale: 105 },
        elements: { badgeText: 'POINT 3', showDivider: true, showCalloutBox: true },
      },
      {
        label: 'Application',
        heading: 'Reflection & Prayer',
        lines: [
          'Where is God inviting you to walk in greater honesty and trust this week?',
        ],
        themeId: 'botanical-gold-frame',
        style: { fontFamily: 'lora', textAlign: 'center' },
        elements: { icon: 'dove', iconPosition: 'top', badgeText: 'APPLICATION', showDivider: true, showFrameBorder: true },
      },
    ],
  },
  {
    id: 'tpl-sermon-pastel-grace',
    name: 'Pastel Grace & Peace',
    category: 'sermon',
    description: 'Warm, sunlit pastel presentation crafted for bright daytime sanctuary TVs.',
    tags: ['Pastel', '6 Slides', 'Daytime'],
    itemType: 'sermon',
    defaultThemeId: 'pastel-rose-quartz',
    slides: [
      {
        label: 'Title',
        heading: 'Anchored in Grace',
        lines: ['Morning Worship Message · Hebrews 6:19'],
        isTitleSlide: true,
        themeId: 'pastel-rose-quartz',
        style: { fontFamily: 'lora', headingScale: 115, textAlign: 'center' },
        elements: { icon: 'olive', iconPosition: 'top', badgeText: 'SUNDAY SERMON', showDivider: true, showFrameBorder: true },
      },
      {
        label: 'Scripture',
        heading: 'Hebrews 6:19',
        lines: [
          '“We have this hope as an anchor for the soul,',
          'firm and secure.”',
        ],
        themeId: 'pastel-matcha-oat',
        style: { fontFamily: 'lora', italic: true, textAlign: 'center' },
        elements: { badgeText: 'SCRIPTURE', showCalloutBox: true, showDivider: true },
      },
      {
        label: 'Point 1',
        heading: '1. Hope Beyond Circumstances',
        lines: ['God’s promises remain steady even when seasons change.'],
        themeId: 'pastel-periwinkle-cloud',
        style: { fontFamily: 'source-sans', textAlign: 'left' },
        elements: { badgeText: 'POINT 1', showDivider: true, showCalloutBox: true },
      },
      {
        label: 'Point 2',
        heading: '2. Peace That Guards the Heart',
        lines: ['Bring every anxiety to the Lord in prayer and thanksgiving.'],
        themeId: 'pastel-sage',
        style: { fontFamily: 'source-sans', textAlign: 'left' },
        elements: { badgeText: 'POINT 2', showDivider: true, showCalloutBox: true },
      },
      {
        label: 'Point 3',
        heading: '3. Strength to Encourage Others',
        lines: ['Share the comfort you have received with someone in need this week.'],
        themeId: 'pastel-peach',
        style: { fontFamily: 'source-sans', textAlign: 'left' },
        elements: { badgeText: 'POINT 3', showDivider: true, showCalloutBox: true },
      },
      {
        label: 'Closing',
        heading: 'Let Us Pray Together',
        lines: ['Lord, anchor our hearts in Your faithful love today.'],
        themeId: 'pastel-rose-quartz',
        style: { fontFamily: 'lora', textAlign: 'center' },
        elements: { icon: 'heart', iconPosition: 'top', badgeText: 'PRAYER', showFrameBorder: true },
      },
    ],
  },
  {
    id: 'tpl-sermon-expository',
    name: 'Classic Expository Teaching',
    category: 'sermon',
    description: 'Timeless ivory-and-gold parchment deck with double hairline borders for Bible study & sermons.',
    tags: ['Classic', '5 Slides', 'Bible Study'],
    itemType: 'sermon',
    defaultThemeId: 'botanical-gold-frame',
    slides: [
      {
        label: 'Title',
        heading: 'The Good Shepherd',
        lines: ['A Study in Psalm 23'],
        isTitleSlide: true,
        themeId: 'botanical-gold-frame',
        style: { fontFamily: 'garamond', headingScale: 120, textAlign: 'center' },
        elements: { icon: 'bible', iconPosition: 'top', badgeText: 'EXPOSITORY STUDY', showDivider: true, showFrameBorder: true },
      },
      {
        label: 'Context',
        heading: 'Historical Context',
        lines: [
          'Written by David, who knew firsthand the care of a shepherd.',
          'A song of quiet confidence in God’s daily provision and guidance.',
        ],
        themeId: 'sanctuary-linen',
        style: { fontFamily: 'georgia', textAlign: 'left' },
        elements: { badgeText: 'CONTEXT', showDivider: true, showCalloutBox: true },
      },
      {
        label: 'Exposition',
        heading: '“The LORD Is My Shepherd”',
        lines: [
          'Personal relationship — not just a shepherd, but MY shepherd.',
          'Complete provision — He leads beside still waters and restores the soul.',
        ],
        themeId: 'sanctuary-linen',
        style: { fontFamily: 'georgia', textAlign: 'left' },
        elements: { badgeText: 'VERSE STUDY', showDivider: true, showCalloutBox: true },
      },
      {
        label: 'Truth',
        heading: 'Central Truth',
        lines: ['Because the Lord walks with us, we need not fear any valley.'],
        themeId: 'botanical-gold-frame',
        style: { fontFamily: 'lora', italic: true, textAlign: 'center' },
        elements: { icon: 'waves', iconPosition: 'watermark', badgeText: 'KEY TRUTH', showCalloutBox: true, showFrameBorder: true },
      },
      {
        label: 'Response',
        heading: 'Living It Out This Week',
        lines: [
          '1. Begin each morning resting in Scripture.',
          '2. Trust the Shepherd’s timing in uncertain decisions.',
        ],
        themeId: 'sanctuary-linen',
        style: { fontFamily: 'source-sans', textAlign: 'left' },
        elements: { badgeText: 'APPLICATION', showDivider: true },
      },
    ],
  },
  {
    id: 'tpl-sermon-bold-stage',
    name: 'Bold Contemporary Preaching',
    category: 'sermon',
    description: 'High-contrast dark stage slides with bold modern display headings readable from the back row.',
    tags: ['High-Contrast', '5 Slides', 'Bold'],
    itemType: 'sermon',
    defaultThemeId: 'cathedral-arch',
    slides: [
      {
        label: 'Title',
        heading: 'UNSHAKABLE FAITH',
        lines: ['Standing Firm in Every Season · Romans 8'],
        isTitleSlide: true,
        themeId: 'cathedral-arch',
        style: { fontFamily: 'display', headingScale: 120, uppercase: true, textAlign: 'center', textShadow: true },
        elements: { icon: 'crown', iconPosition: 'top', badgeText: 'SERMON SERIES', showDivider: true },
      },
      {
        label: 'Big Idea',
        heading: 'GOD WORKS ALL THINGS FOR GOOD',
        lines: ['Not every moment feels easy, yet nothing is wasted in God’s hands.'],
        themeId: 'calvary',
        style: { fontFamily: 'display', textAlign: 'center', textShadow: true },
        elements: { badgeText: 'BIG IDEA', showCalloutBox: true, showDivider: true },
      },
      {
        label: 'Point 1',
        heading: '01 · REMEMBER WHO HOLDS YOU',
        lines: ['Your security rests on Christ’s finished work, not your own perfection.'],
        themeId: 'cathedral-arch',
        style: { fontFamily: 'inter', textAlign: 'left', bold: true },
        elements: { badgeText: 'POINT 1', showCalloutBox: true },
      },
      {
        label: 'Point 2',
        heading: '02 · PRAY WITH CONFIDENCE',
        lines: ['The Spirit intercedes for us even when words fall short.'],
        themeId: 'cathedral-arch',
        style: { fontFamily: 'inter', textAlign: 'left', bold: true },
        elements: { badgeText: 'POINT 2', showCalloutBox: true },
      },
      {
        label: 'Challenge',
        heading: 'STEP OUT IN FAITH TODAY',
        lines: ['“If God is for us, who can be against us?” — Romans 8:31'],
        themeId: 'calvary',
        style: { fontFamily: 'lora', textAlign: 'center', textShadow: true },
        elements: { icon: 'sunburst', iconPosition: 'watermark', badgeText: 'RESPONSE', showFrameBorder: true },
      },
    ],
  },
  {
    id: 'tpl-welcome-sunday',
    name: 'Sunday Welcome & Connect',
    category: 'welcome',
    description: 'Warm welcoming slides for guests, fellowship groups, and pre-service loops.',
    tags: ['Welcome', '4 Slides', 'Guests'],
    itemType: 'welcome',
    defaultThemeId: 'morning-sunbeams',
    slides: [
      {
        label: 'Welcome',
        heading: 'Welcome Home!',
        lines: ['We are so glad you are worshiping with us today.'],
        isTitleSlide: true,
        themeId: 'morning-sunbeams',
        style: { fontFamily: 'lora', headingScale: 120, textAlign: 'center' },
        elements: { icon: 'sunburst', iconPosition: 'top', badgeText: 'SUNDAY WORSHIP', showDivider: true, showFrameBorder: true },
      },
      {
        label: 'Guests',
        heading: 'First Time Here?',
        lines: [
          'Thank you for visiting our church family today!',
          'Please stop by the Welcome Desk after the service — we would love to meet you.',
        ],
        themeId: 'pastel-sky',
        style: { fontFamily: 'source-sans', textAlign: 'center' },
        elements: { icon: 'heart', iconPosition: 'top', badgeText: 'WELCOME GUESTS', showCalloutBox: true },
      },
      {
        label: 'Fellowship',
        heading: 'Grow Together in Community',
        lines: [
          'Sunday School · 9:00 AM',
          'Morning Worship · 10:00 AM',
          'Midweek Prayer & Bible Study · Wednesday 6:30 PM',
        ],
        themeId: 'pastel-matcha-oat',
        style: { fontFamily: 'inter', textAlign: 'left' },
        elements: { badgeText: 'WEEKLY SCHEDULE', showDivider: true, showCalloutBox: true },
      },
      {
        label: 'Prepare',
        heading: 'Prepare Your Heart for Worship',
        lines: ['Please silence your mobile phones as our service begins shortly.'],
        themeId: 'grace-ivory',
        style: { fontFamily: 'lora', italic: true, textAlign: 'center' },
        elements: { icon: 'dove', iconPosition: 'top', showFrameBorder: true },
      },
    ],
  },
  {
    id: 'tpl-announcements-weekly',
    name: 'Church Announcements Pack',
    category: 'welcome',
    description: 'Vibrant stained-glass & pastel announcement slides for church events and prayer nights.',
    tags: ['Announcements', '4 Slides', 'Events'],
    itemType: 'welcome',
    defaultThemeId: 'stained-glass-prism',
    slides: [
      {
        label: 'Cover',
        heading: 'Church Announcements',
        lines: ['What’s Happening in Our Church Family'],
        isTitleSlide: true,
        themeId: 'stained-glass-prism',
        style: { fontFamily: 'lora', headingScale: 115, textAlign: 'center' },
        elements: { badgeText: 'UPCOMING EVENTS', showDivider: true, showFrameBorder: true },
      },
      {
        label: 'Event 1',
        heading: 'Midweek Prayer & Bible Study',
        lines: [
          'Every Wednesday · 6:30 PM · Main Sanctuary',
          'Come join us as we pray for our church, families, and community.',
        ],
        themeId: 'pastel-periwinkle-cloud',
        style: { fontFamily: 'inter', textAlign: 'left' },
        elements: { icon: 'bible', iconPosition: 'corner', badgeText: 'THIS WEDNESDAY', showCalloutBox: true },
      },
      {
        label: 'Event 2',
        heading: 'Youth & Young Adults Fellowship',
        lines: [
          'Saturday · 4:00 PM · Fellowship Hall',
          'Worship, Scripture, games, and refreshments — bring a friend!',
        ],
        themeId: 'pastel-peach',
        style: { fontFamily: 'inter', textAlign: 'left' },
        elements: { icon: 'sunburst', iconPosition: 'corner', badgeText: 'FELLOWSHIP', showCalloutBox: true },
      },
      {
        label: 'Event 3',
        heading: 'Choir Rehearsal',
        lines: [
          'Immediately after Morning Service · Sanctuary',
          'New voices are always welcome to join the music ministry!',
        ],
        themeId: 'pastel-lavender',
        style: { fontFamily: 'inter', textAlign: 'left' },
        elements: { badgeText: 'MUSIC MINISTRY', showCalloutBox: true },
      },
    ],
  },
  {
    id: 'tpl-offering-moment',
    name: 'Tithes & Offering Slides',
    category: 'worship',
    description: 'Reverent 3-slide offering presentation with Scripture and offertory prayer.',
    tags: ['Offering', '3 Slides', 'Reverent'],
    itemType: 'welcome',
    defaultThemeId: 'botanical-gold-frame',
    slides: [
      {
        label: 'Title',
        heading: 'Tithes & Offerings',
        lines: ['Worshiping the Lord Through Cheerful Giving'],
        isTitleSlide: true,
        themeId: 'botanical-gold-frame',
        style: { fontFamily: 'lora', headingScale: 115, textAlign: 'center' },
        elements: { icon: 'heart', iconPosition: 'top', badgeText: 'GIVING', showDivider: true, showFrameBorder: true },
      },
      {
        label: 'Scripture',
        heading: '2 Corinthians 9:7',
        lines: [
          '“Each of you should give what you have decided in your heart to give,',
          'not reluctantly or under compulsion,',
          'for God loves a cheerful giver.”',
        ],
        themeId: 'sanctuary-linen',
        style: { fontFamily: 'lora', italic: true, textAlign: 'center' },
        elements: { badgeText: 'WORD OF GOD', showCalloutBox: true, showDivider: true },
      },
      {
        label: 'Prayer',
        heading: 'Offertory Prayer',
        lines: ['Let us dedicate our tithes and offerings to the glory of God.'],
        themeId: 'botanical-gold-frame',
        style: { fontFamily: 'lora', textAlign: 'center' },
        elements: { icon: 'olive', iconPosition: 'top', showFrameBorder: true },
      },
    ],
  },
  {
    id: 'tpl-communion-prayer',
    name: 'Communion & Prayer Service',
    category: 'worship',
    description: 'Deep, reverent indigo & crimson slides crafted for the Lord’s Supper and altar call.',
    tags: ['Communion', '4 Slides', 'Sacred'],
    itemType: 'sermon',
    defaultThemeId: 'sanctuary-cross-glow',
    slides: [
      {
        label: 'Reflection',
        heading: 'The Lord’s Supper',
        lines: ['“Do this in remembrance of Me.” — Luke 22:19'],
        isTitleSlide: true,
        themeId: 'sanctuary-cross-glow',
        style: { fontFamily: 'lora', headingScale: 115, textAlign: 'center', textShadow: true },
        elements: { icon: 'cross', iconPosition: 'top', badgeText: 'COMMUNION', showDivider: true, showFrameBorder: true },
      },
      {
        label: 'The Bread',
        heading: 'The Bread — His Body',
        lines: [
          '“This is my body, which is for you;',
          'do this in remembrance of me.”',
          '— 1 Corinthians 11:24',
        ],
        themeId: 'calvary',
        style: { fontFamily: 'lora', italic: true, textAlign: 'center', textShadow: true },
        elements: { badgeText: 'THE BREAD', showCalloutBox: true, showDivider: true },
      },
      {
        label: 'The Cup',
        heading: 'The Cup — The New Covenant',
        lines: [
          '“This cup is the new covenant in my blood;',
          'do this, whenever you drink it, in remembrance of me.”',
          '— 1 Corinthians 11:25',
        ],
        themeId: 'calvary',
        style: { fontFamily: 'lora', italic: true, textAlign: 'center', textShadow: true },
        elements: { badgeText: 'THE CUP', showCalloutBox: true, showDivider: true },
      },
      {
        label: 'Benediction',
        heading: 'Closing Prayer & Benediction',
        lines: [
          'The Lord bless you and keep you;',
          'the Lord make his face shine on you and be gracious to you.',
        ],
        themeId: 'sanctuary-cross-glow',
        style: { fontFamily: 'lora', textAlign: 'center', textShadow: true },
        elements: { icon: 'dove', iconPosition: 'top', badgeText: 'BENEDICTION', showFrameBorder: true },
      },
    ],
  },
  {
    id: 'tpl-christmas-service',
    name: 'Christmas & Advent Celebration',
    category: 'seasonal',
    description: 'Festive Crimson, Candlelight, Bethlehem Star & Winter Holly deck for Christmas services.',
    tags: ['Christmas', '5 Slides', 'Festive'],
    itemType: 'sermon',
    defaultThemeId: 'christmas-crimson',
    slides: [
      {
        label: 'Title',
        heading: 'Unto Us a Child Is Born',
        lines: ['Christmas Worship Service · Isaiah 9:6'],
        isTitleSlide: true,
        themeId: 'christmas-crimson',
        style: { fontFamily: 'lora', headingScale: 120, textAlign: 'center', textShadow: true },
        elements: { icon: 'sunburst', iconPosition: 'top', badgeText: 'CHRISTMAS SERVICE', showDivider: true, showFrameBorder: true },
      },
      {
        label: 'Scripture',
        heading: 'Luke 2:10–11',
        lines: [
          '“I bring you good news that will cause great joy for all the people.',
          'Today in the town of David a Savior has been born to you;',
          'he is the Messiah, the Lord.”',
        ],
        themeId: 'christmas-bethlehem',
        style: { fontFamily: 'lora', italic: true, textAlign: 'center', textShadow: true },
        elements: { badgeText: 'THE GOSPEL OF LUKE', showCalloutBox: true, showDivider: true },
      },
      {
        label: 'Message',
        heading: 'Emmanuel — God With Us',
        lines: [
          'Christ entered our darkness to bring eternal light, hope, and salvation.',
        ],
        themeId: 'christmas-candlelight',
        style: { fontFamily: 'lora', textAlign: 'center', textShadow: true },
        elements: { badgeText: 'CHRISTMAS MESSAGE', showCalloutBox: true, showDivider: true },
      },
      {
        label: 'Candlelight',
        heading: 'Silent Night · Candlelight Moment',
        lines: ['Let the light of Christ shine through our church and our homes.'],
        themeId: 'christmas-candlelight',
        style: { fontFamily: 'lora', italic: true, textAlign: 'center', textShadow: true },
        elements: { icon: 'cross', iconPosition: 'watermark', showFrameBorder: true },
      },
      {
        label: 'Greeting',
        heading: 'Merry Christmas!',
        lines: ['May the joy and peace of Christ fill your family this season.'],
        themeId: 'christmas-pastel-holly',
        style: { fontFamily: 'lora', headingScale: 120, textAlign: 'center' },
        elements: { icon: 'olive', iconPosition: 'top', badgeText: 'SEASON’S GREETINGS', showDivider: true, showFrameBorder: true },
      },
    ],
  },
  {
    id: 'tpl-easter-resurrection',
    name: 'Easter / Resurrection Sunday',
    category: 'seasonal',
    description: 'Dedicated Easter Sunrise, Empty Tomb, Risen King Purple & Pastel Lilies deck.',
    tags: ['Easter', '4 Slides', 'Celebration'],
    itemType: 'sermon',
    defaultThemeId: 'easter-resurrection-dawn',
    slides: [
      {
        label: 'Title',
        heading: 'He Is Risen!',
        lines: ['Resurrection Sunday Worship · Matthew 28:6'],
        isTitleSlide: true,
        themeId: 'easter-resurrection-dawn',
        style: { fontFamily: 'lora', headingScale: 125, textAlign: 'center' },
        elements: { icon: 'cross', iconPosition: 'top', badgeText: 'RESURRECTION SUNDAY', showDivider: true, showFrameBorder: true },
      },
      {
        label: 'Scripture',
        heading: 'Matthew 28:6',
        lines: [
          '“He is not here; he has risen, just as he said.',
          'Come and see the place where he lay.”',
        ],
        themeId: 'easter-empty-tomb',
        style: { fontFamily: 'lora', italic: true, textAlign: 'center', textShadow: true },
        elements: { badgeText: 'EMPTY TOMB', showCalloutBox: true, showDivider: true },
      },
      {
        label: 'Message',
        heading: 'Victory Over Sin & Death',
        lines: [
          'Because He lives, we have forgiveness today and eternal hope tomorrow.',
        ],
        themeId: 'easter-royal-crown',
        style: { fontFamily: 'lora', textAlign: 'center', textShadow: true },
        elements: { icon: 'crown', iconPosition: 'watermark', badgeText: 'EASTER MESSAGE', showCalloutBox: true },
      },
      {
        label: 'Blessing',
        heading: 'He Is Risen Indeed!',
        lines: ['Go in the joy and power of the risen Savior.'],
        themeId: 'easter-spring-lilies',
        style: { fontFamily: 'lora', headingScale: 115, textAlign: 'center' },
        elements: { icon: 'sunburst', iconPosition: 'top', showFrameBorder: true },
      },
    ],
  },
];

/**
 * 1-Click Single-Slide Canva Layouts inside the Inline Slide Designer.
 * Lets the operator restyle the current slide OR insert a freshly styled slide in one click.
 */
export const SINGLE_SLIDE_LAYOUT_PRESETS: SingleSlideLayoutPreset[] = [
  {
    id: 'layout-title-cover',
    name: 'Title Cover',
    description: 'Editorial framed cover with badge & divider',
    sampleHeading: 'Sermon Title',
    sampleLines: ['Subtitle or Scripture Reference'],
    isTitleSlide: true,
    style: { fontFamily: 'lora', headingScale: 118, bodyScale: 95, textAlign: 'center', textShadow: true },
    elements: { icon: 'cross', iconPosition: 'top', badgeText: 'SUNDAY MESSAGE', showDivider: true, showFrameBorder: true },
  },
  {
    id: 'layout-key-verse',
    name: 'Key Verse Card',
    description: 'Italic serif scripture inside a soft quote box',
    sampleHeading: 'John 3:16',
    sampleLines: ['“For God so loved the world that he gave his one and only Son...”'],
    style: { fontFamily: 'lora', headingScale: 100, bodyScale: 100, textAlign: 'center', italic: true, textShadow: true },
    elements: { icon: 'bible', iconPosition: 'watermark', badgeText: 'KEY VERSE', showDivider: true, showCalloutBox: true },
  },
  {
    id: 'layout-sermon-point',
    name: 'Sermon Point',
    description: 'Left-aligned modern teaching point with accent bar',
    sampleHeading: 'Main Point Heading',
    sampleLines: ['Add your supporting truth or takeaway here.'],
    style: { fontFamily: 'inter', headingScale: 105, bodyScale: 100, textAlign: 'left', bold: false },
    elements: { badgeText: 'POINT 1', showDivider: true, showCalloutBox: true },
  },
  {
    id: 'layout-bold-quote',
    name: 'Bold Statement',
    description: 'High-impact display text for memorable takeaways',
    sampleHeading: 'BIG IDEA',
    sampleLines: ['Write one unforgettable truth for the congregation.'],
    style: { fontFamily: 'display', headingScale: 115, bodyScale: 105, textAlign: 'center', uppercase: true, textShadow: true },
    elements: { badgeText: 'REMEMBER', showDivider: true, showFrameBorder: true },
  },
  {
    id: 'layout-announcement',
    name: 'Event / Info Card',
    description: 'Clean announcement layout with corner emblem',
    sampleHeading: 'Upcoming Church Event',
    sampleLines: ['Date & Time · Location', 'Short invitation or details here.'],
    style: { fontFamily: 'source-sans', headingScale: 105, bodyScale: 98, textAlign: 'left' },
    elements: { icon: 'sunburst', iconPosition: 'corner', badgeText: 'ANNOUNCEMENT', showCalloutBox: true },
  },
  {
    id: 'layout-prayer',
    name: 'Prayer / Reflection',
    description: 'Gentle framed layout for prayer and altar call',
    sampleHeading: 'Time of Prayer',
    sampleLines: ['Let us bow our heads and seek the Lord together.'],
    style: { fontFamily: 'lora', headingScale: 110, bodyScale: 98, textAlign: 'center', italic: true },
    elements: { icon: 'dove', iconPosition: 'top', badgeText: 'PRAYER', showDivider: true, showFrameBorder: true },
  },
];

export function instantiatePptTemplateDeck(
  template: PptTemplateDeck,
  options?: { customTitle?: string; customSubtitle?: string; idPrefix?: string }
): ServiceItem {
  const stamp = Date.now();
  const prefix = options?.idPrefix ?? `ppt-${template.id}-${stamp}`;
  const title = options?.customTitle?.trim() || template.name;
  const subtitle = options?.customSubtitle?.trim() || `${template.slides.length} slides · ${template.tags[0] ?? 'Template'}`;

  const slides: Slide[] = template.slides.map((s, idx) => ({
    ...s,
    id: `${prefix}-s${idx + 1}`,
    heading: idx === 0 && options?.customTitle?.trim() ? options.customTitle.trim() : s.heading,
    lines:
      idx === 0 && options?.customSubtitle?.trim()
        ? [options.customSubtitle.trim()]
        : [...s.lines],
    style: s.style ? { ...s.style } : undefined,
    elements: s.elements ? { ...s.elements } : undefined,
  }));

  return {
    id: prefix,
    title,
    subtitle,
    type: template.itemType,
    themeId: template.defaultThemeId,
    slides,
  };
}
