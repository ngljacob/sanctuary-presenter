import { describe, expect, it } from 'vitest';
import {
  buildLiveSnapshot,
  createInitialPresentationState,
  presentationReducer,
} from './presentationReducer';

describe('presentationReducer (Stage 1 core behavior)', () => {
  it('separates single-click preview from going live', () => {
    let initial = createInitialPresentationState();
    const messageItem = initial.items.find((i) => i.id === 'svc-message')!;
    initial = presentationReducer(initial, {
      type: 'UPDATE_ITEM',
      itemId: messageItem.id,
      patch: {
        slides: [
          { id: 'm1', label: 'Title', heading: 'Sunday Message', lines: [] },
          { id: 'm2', label: 'Point 1', lines: ['First point'] },
        ],
      },
    });

    // Single click selects item / previews slide without changing live TV
    const previewed = presentationReducer(initial, {
      type: 'PREVIEW_SLIDE',
      itemId: messageItem.id,
      slideIndex: 1,
    });

    expect(previewed.selectedItemId).toBe(messageItem.id);
    expect(previewed.previewSlideIndex).toBe(1);
    expect(previewed.liveTv?.itemId).toBe(initial.items[0].id);

    // Enter / Send Live pushes the previewed slide to TV
    const wentLive = presentationReducer(previewed, { type: 'SEND_PREVIEW_LIVE' });
    expect(wentLive.liveTv).toEqual({ itemId: messageItem.id, slideIndex: 1 });
  });

  it('advances smoothly across slides and returns to Church Logo past the end slide', () => {
    let state = createInitialPresentationState();
    const messageId = 'svc-message';
    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: messageId,
      patch: {
        slides: [
          { id: 'm1', label: 'Title', heading: 'Sunday Message', lines: [] },
          { id: 'm2', label: 'Point 1', lines: ['First point'] },
          { id: 'm3', label: 'Point 2', lines: ['Second point'] },
        ],
      },
    });
    state = presentationReducer(state, {
      type: 'GO_LIVE',
      itemId: messageId,
      slideIndex: 0,
    });

    // Step to last slide (end slide) of Message
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({
      itemId: messageId,
      slideIndex: 2,
    });
    expect(state.emergency).toBe('none');

    // Pressing NEXT past the last slide of Message seamlessly advances to the next Church Program part (Offertory Prayer)
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.emergency).toBe('none');
    expect(state.liveTv?.itemId).toBe('program:prog-offertory-prayer');

    // PREV_SLIDE steps back from Offertory Prayer to the last slide of Message
    state = presentationReducer(state, { type: 'PREV_SLIDE' });
    expect(state.emergency).toBe('none');
    expect(state.liveTv).toEqual({
      itemId: messageId,
      slideIndex: 0,
    });
  });

  it('NEXT_SERVICE_ITEM (Advance) jumps directly to the next program part without finishing current slides', () => {
    let state = createInitialPresentationState();
    const messageId = 'svc-message';
    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: messageId,
      patch: {
        slides: [
          { id: 'm1', label: 'Title', heading: 'Sunday Message', lines: [] },
          { id: 'm2', label: 'Point 1', lines: ['First point'] },
          { id: 'm3', label: 'Point 2', lines: ['Second point'] },
        ],
      },
    });

    // Go live on Message slide 0
    state = presentationReducer(state, { type: 'GO_LIVE', itemId: messageId, slideIndex: 0 });
    expect(state.liveTv).toEqual({ itemId: messageId, slideIndex: 0 });

    // Right arrow (NEXT_SLIDE) moves slide-by-slide inside Message
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: messageId, slideIndex: 1 });

    // Clicking Advance (NEXT_SERVICE_ITEM) jumps straight to the next program part (Offertory Prayer) without finishing Message
    state = presentationReducer(state, { type: 'NEXT_SERVICE_ITEM' });
    expect(state.liveTv).toEqual({ itemId: 'program:prog-offertory-prayer', slideIndex: 0 });
  });

  it('routes TV and Monitor independently in Separate mode and syncs in Same mode', () => {
    let state = createInitialPresentationState();
    const itemA = state.items[0];
    const itemB = state.items.find((i) => i.id === 'svc-message')!;

    state = presentationReducer(state, { type: 'SET_MODE', mode: 'separate' });
    state = presentationReducer(state, { type: 'SET_SEPARATE_TARGET', target: 'monitor' });
    state = presentationReducer(state, {
      type: 'GO_LIVE',
      itemId: itemB.id,
      slideIndex: 0,
    });

    const snapshotSeparate = buildLiveSnapshot(state);
    expect(snapshotSeparate.tvSlide?.itemId).toBe(itemA.id);
    expect(snapshotSeparate.monitorSlide?.itemId).toBe(itemB.id);

    // Switching back to Same immediately brings Monitor back in sync with TV
    state = presentationReducer(state, { type: 'SET_MODE', mode: 'same' });
    const snapshotSame = buildLiveSnapshot(state);
    expect(snapshotSame.tvSlide?.itemId).toBe(itemA.id);
    expect(snapshotSame.monitorSlide?.itemId).toBe(itemA.id);
  });

  it('toggles Black, Logo, and Clear Text emergency overrides cleanly', () => {
    let state = createInitialPresentationState();

    state = presentationReducer(state, { type: 'TOGGLE_EMERGENCY', emergency: 'black' });
    expect(state.emergency).toBe('black');

    // Switching directly from Black to Logo replaces Black cleanly
    state = presentationReducer(state, { type: 'TOGGLE_EMERGENCY', emergency: 'logo' });
    expect(state.emergency).toBe('logo');

    // Pressing Logo again restores live view
    state = presentationReducer(state, { type: 'TOGGLE_EMERGENCY', emergency: 'logo' });
    expect(state.emergency).toBe('none');

    state = presentationReducer(state, { type: 'TOGGLE_EMERGENCY', emergency: 'clear-text' });
    expect(state.emergency).toBe('clear-text');
  });

  it('toggles Subtle Motion mode and syncs it into live snapshots', () => {
    let state = createInitialPresentationState();
    expect(state.subtleMotion).toBe(true);
    expect(buildLiveSnapshot(state).subtleMotion).toBe(true);

    state = presentationReducer(state, { type: 'TOGGLE_SUBTLE_MOTION' });
    expect(state.subtleMotion).toBe(false);
    expect(buildLiveSnapshot(state).subtleMotion).toBe(false);

    state = presentationReducer(state, { type: 'SET_SUBTLE_MOTION', enabled: true });
    expect(state.subtleMotion).toBe(true);
    expect(buildLiveSnapshot(state).subtleMotion).toBe(true);
  });

  it('reorders service items safely', () => {
    const initial = createInitialPresentationState();
    const firstId = initial.items[0].id;
    const secondId = initial.items[1].id;

    const moved = presentationReducer(initial, {
      type: 'MOVE_ITEM',
      fromIndex: 0,
      toIndex: 1,
    });

    expect(moved.items[0].id).toBe(secondId);
    expect(moved.items[1].id).toBe(firstId);
  });

  it('displays custom holding words for unlinked program parts like Silent Meditation', () => {
    let state = createInitialPresentationState();
    const meditation = state.program.find((p) => p.name === 'Silent Meditation');
    expect(meditation).toBeDefined();
    expect(meditation!.linkedItemId).toBeNull();

    // Selecting Silent Meditation previews its holding card without changing live TV
    state = presentationReducer(state, {
      type: 'SELECT_PROGRAM_PART',
      partId: meditation!.id,
    });
    expect(state.selectedProgramPartId).toBe(meditation!.id);
    expect(state.selectedItemId).toBe(`program:${meditation!.id}`);

    // Sending live displays its holding words as a program-card with church name footer
    state = presentationReducer(state, {
      type: 'GO_LIVE_PROGRAM_PART',
      partId: meditation!.id,
    });
    let snap = buildLiveSnapshot(state);
    expect(snap.tvSlide?.itemType).toBe('program-card');
    expect(snap.tvSlide?.slide.heading).toBe('Silent Meditation');
    expect(snap.tvSlide?.slide.footer).toBe(state.churchName);

    // Editing the holding words updates the live output immediately
    state = presentationReducer(state, {
      type: 'UPDATE_PROGRAM_PART',
      partId: meditation!.id,
      patch: { fallbackHeading: 'Quiet Reflection & Prayer' },
    });
    snap = buildLiveSnapshot(state);
    expect(snap.tvSlide?.slide.heading).toBe('Quiet Reflection & Prayer');
  });

  it('attaches videos, auto-switches Choir mode, and follows the 12-part church program', () => {
    let state = createInitialPresentationState();
    expect(state.program.map((p) => p.name)).toEqual([
      'Opening Song',
      'Silent Meditation',
      'Opening Prayer',
      'Hymn 1',
      'Hymn 2',
      'Responsive Reading',
      'Pastoral Prayer',
      'Choir',
      'Message',
      'Offertory Prayer',
      'Offering',
      'Praise God',
      'Hymn 3',
      'Closing Prayer',
    ]);

    const meditation = state.program.find((p) => p.name === 'Silent Meditation')!;
    const openingPrayer = state.program.find((p) => p.name === 'Opening Prayer')!;
    const choirPart = state.program.find((p) => p.name === 'Choir')!;

    // Go live on Silent Meditation -> NEXT advances to Opening Prayer
    state = presentationReducer(state, {
      type: 'GO_LIVE_PROGRAM_PART',
      partId: meditation.id,
    });
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv?.itemId).toBe(`program:${openingPrayer.id}`);

    // Attach a Choir Notes Video and send Choir live -> auto-activates Choir mode & playback
    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: choirPart.linkedItemId!,
      patch: {
        choirVideoUrl: 'sanctuary-media://local/?path=choir.mp4',
        choirVideoFileName: 'choir.mp4',
      },
    });
    state = presentationReducer(state, {
      type: 'GO_LIVE_PROGRAM_PART',
      partId: choirPart.id,
    });
    const snap = buildLiveSnapshot(state);
    expect(snap.mode).toBe('choir');
    expect(snap.isPlaying).toBe(true);
    expect(snap.tvSlide?.choirVideoUrl).toBe('sanctuary-media://local/?path=choir.mp4');

    // Unlinking Hymn 1 falls back to its holding words when selected
    const hymn1 = state.program.find((p) => p.name === 'Hymn 1')!;
    state = presentationReducer(state, {
      type: 'SELECT_PROGRAM_PART',
      partId: hymn1.id,
    });
    state = presentationReducer(state, {
      type: 'UPDATE_PROGRAM_PART',
      partId: hymn1.id,
      patch: { linkedItemId: null },
    });
    expect(state.selectedItemId).toBe(`program:${hymn1.id}`);
  });

  it('stores custom church logo picture settings in live output snapshots', () => {
    let state = createInitialPresentationState();
    state = presentationReducer(state, {
      type: 'SET_LOGO_SETTINGS',
      patch: {
        logoImageUrl: 'sanctuary-media://local/?path=church-logo.png',
        logoImageName: 'church-logo.png',
        logoDisplayMode: 'fullscreen',
        useLogoOnProgramCards: false,
      },
    });

    const snap = buildLiveSnapshot(state);
    expect(snap.logoImageUrl).toBe('sanctuary-media://local/?path=church-logo.png');
    expect(snap.logoDisplayMode).toBe('fullscreen');
    expect(snap.useLogoOnProgramCards).toBe(false);
  });

  it('supports per-slide, per-item, and per-program-card Pastel/Creative theme overrides', () => {
    let state = createInitialPresentationState();
    const messageItem = state.items.find((i) => i.id === 'svc-message')!;
    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: messageItem.id,
      patch: {
        slides: [
          { id: 'm1', label: 'Title', heading: 'Message', lines: [] },
          { id: 'm2', label: 'Point 1', lines: ['First point'] },
        ],
      },
    });

    // Set item-level theme to Pastel Sage and slide 1 to Pastel Peach
    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: messageItem.id,
      patch: { themeId: 'pastel-sage' },
    });
    state = presentationReducer(state, {
      type: 'SET_SLIDE_THEME',
      itemId: messageItem.id,
      slideIndex: 1,
      themeId: 'pastel-peach',
    });

    // Slide 0 inherits item theme (pastel-sage); Slide 1 uses its own override (pastel-peach)
    state = presentationReducer(state, { type: 'GO_LIVE', itemId: messageItem.id, slideIndex: 0 });
    expect(buildLiveSnapshot(state).tvSlide?.itemThemeId).toBe('pastel-sage');
    expect(buildLiveSnapshot(state).tvSlide?.slide.themeId).toBeUndefined();

    state = presentationReducer(state, { type: 'GO_LIVE', itemId: messageItem.id, slideIndex: 1 });
    expect(buildLiveSnapshot(state).tvSlide?.slide.themeId).toBe('pastel-peach');
  });

  it('clears Logo override automatically when sending a video/slide back live and honors cued start time', () => {
    let state = createInitialPresentationState();
    const opening = state.items[0];

    // Attach video and cue its start time privately to 1:30 (90s) while LOGO is on screen
    state = presentationReducer(state, { type: 'TOGGLE_EMERGENCY', emergency: 'logo' });
    expect(state.emergency).toBe('logo');

    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: opening.id,
      patch: {
        videoUrl: 'sanctuary-media://local/?path=opening.mp4',
        videoFileName: 'opening.mp4',
        videoStartTime: 90,
      },
    });
    expect(state.emergency).toBe('logo'); // Private prep does not leak to viewers!

    // Sending live immediately clears LOGO and seeks straight to the 90s cue point
    state = presentationReducer(state, {
      type: 'GO_LIVE',
      itemId: opening.id,
      slideIndex: 0,
    });
    expect(state.emergency).toBe('none');
    expect(state.isPlaying).toBe(true);
    expect(state.videoSeek?.time).toBe(90);

    // Live scrubbing updates seek time and increments sequence
    const prevSeq = state.videoSeek!.seq;
    state = presentationReducer(state, { type: 'SEEK_VIDEO', time: 145 });
    expect(state.videoSeek?.time).toBe(145);
    expect(state.videoSeek?.seq).toBeGreaterThan(prevSeq);
  });

  it('supports private slide editing, reordering, deletion, and viewer screen adjustments', () => {
    let state = createInitialPresentationState();
    const msg = state.items.find((i) => i.id === 'svc-message')!;
    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: msg.id,
      patch: {
        slides: [
          { id: 'm1', label: 'Title', heading: 'Initial Title', lines: [] },
          { id: 'm2', label: 'Point 1', lines: ['First point'] },
        ],
      },
    });
    const originalCount = 2;

    state = presentationReducer(state, {
      type: 'UPDATE_SLIDE',
      itemId: msg.id,
      slideIndex: 0,
      patch: { heading: 'Updated Sermon Title' },
    });
    expect(state.items.find((i) => i.id === msg.id)!.slides[0].heading).toBe(
      'Updated Sermon Title'
    );

    state = presentationReducer(state, {
      type: 'ADD_SLIDE_TO_ITEM',
      itemId: msg.id,
      afterIndex: 0,
      slide: { id: 'inserted-1', label: 'Extra', lines: ['Added verse'] },
    });
    expect(state.items.find((i) => i.id === msg.id)!.slides.length).toBe(originalCount + 1);

    state = presentationReducer(state, {
      type: 'DELETE_SLIDE_FROM_ITEM',
      itemId: msg.id,
      slideIndex: 1,
    });
    expect(state.items.find((i) => i.id === msg.id)!.slides.length).toBe(originalCount);

    state = presentationReducer(state, {
      type: 'SET_VIEWER_ADJUST',
      patch: { textScale: 120, verticalAlign: 'bottom', bgDim: 25 },
    });
    const snap = buildLiveSnapshot(state);
    expect(snap.viewerAdjust.textScale).toBe(120);
    expect(snap.viewerAdjust.verticalAlign).toBe('bottom');
    expect(snap.viewerAdjust.bgDim).toBe(25);
  });

  it('automatically turns off Black screen when switching screen mode or pressing Play', () => {
    let state = createInitialPresentationState();
    state = presentationReducer(state, { type: 'TOGGLE_EMERGENCY', emergency: 'black' });
    expect(state.emergency).toBe('black');

    // Clicking a screen mode turns off Black and lets that screen go live
    state = presentationReducer(state, { type: 'SET_MODE', mode: 'choir' });
    expect(state.mode).toBe('choir');
    expect(state.emergency).toBe('none');

    // Pressing Play while on Black also turns off Black automatically
    state = presentationReducer(state, { type: 'TOGGLE_EMERGENCY', emergency: 'black' });
    expect(state.emergency).toBe('black');
    state = presentationReducer(state, { type: 'TOGGLE_PLAY' });
    expect(state.isPlaying).toBe(true);
    expect(state.emergency).toBe('none');
  });

  it('goes to Church Logo when pressing Next past the final program part (Closing Prayer) and stays on Logo', () => {
    let state = createInitialPresentationState();
    const lastProgramPart = state.program[state.program.length - 1];
    state = presentationReducer(state, {
      type: 'GO_LIVE',
      itemId: `program:${lastProgramPart.id}`,
      slideIndex: 0,
    });
    expect(state.emergency).toBe('none');

    // First NEXT past Closing Prayer transitions to Logo
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.emergency).toBe('logo');
    expect(buildLiveSnapshot(state).emergency).toBe('logo');

    // Repeated NEXT / Advance clicks keep it cleanly on Logo
    for (let i = 0; i < 5; i++) {
      state = presentationReducer(state, { type: 'NEXT_SLIDE' });
      expect(state.emergency).toBe('logo');
    }
    state = presentationReducer(state, { type: 'NEXT_SERVICE_ITEM' });
    expect(state.emergency).toBe('logo');

    // Pressing Previous from end-of-service Logo returns cleanly to Closing Prayer
    state = presentationReducer(state, { type: 'PREV_SLIDE' });
    expect(state.emergency).toBe('none');
    expect(state.liveTv?.itemId).toBe(`program:${lastProgramPart.id}`);
  });

  it('Choir Allow Clicker mode advances only TV slides while keeping Choir Monitor video and music playing continuously', () => {
    let state = createInitialPresentationState();
    const choir = state.items.find((i) => i.id === 'svc-choir')!;
    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: choir.id,
      patch: {
        choirVideoUrl: 'sanctuary-media://local/?path=choir.mp4',
        choirVideoFileName: 'choir.mp4',
        slides: [
          { id: 'c-title', label: 'Title', isTitleSlide: true, heading: 'Season of Light', lines: [] },
          { id: 'c-v1', label: 'V1', lines: ['Open your eyes'] },
          { id: 'c-v2', label: 'V2', lines: ['See the Light'] },
        ],
      },
    });

    // Start Choir live (video & music begin playing)
    state = presentationReducer(state, { type: 'GO_LIVE', itemId: choir.id, slideIndex: 0 });
    expect(state.mode).toBe('choir');
    expect(state.isPlaying).toBe(true);

    // Enable Allow Clicker
    state = presentationReducer(state, { type: 'TOGGLE_CHOIR_CLICKER' });
    expect(state.choirClickerEnabled).toBe(true);

    // Advance TV slides via clicker -> slides advance, video & music keep playing uninterrupted
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: choir.id, slideIndex: 1 });
    expect(state.isPlaying).toBe(true);

    // Pressing Previous steps back inside Choir slides while music/video keep playing
    state = presentationReducer(state, { type: 'PREV_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: choir.id, slideIndex: 0 });
    expect(state.isPlaying).toBe(true);

    // Advance to the final Choir End Title slide
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: choir.id, slideIndex: 2 });
    expect(state.isPlaying).toBe(true);
    expect(state.mode).toBe('choir');

    // Pressing Next past the final Choir Title slide proceeds cleanly to the next service part (Message)!
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv?.itemId).toBe('svc-message');
    expect(state.liveTv?.slideIndex).toBe(0);
  });

  it('automatically returns to the exact Message PPT slide after presenting a mid-sermon added Bible verse', () => {
    let state = createInitialPresentationState();
    const messageId = 'svc-message';
    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: messageId,
      patch: {
        title: 'Message: Faith in Action',
        slides: [
          { id: 'm1', label: 'Slide 1', heading: 'Faith in Action', lines: [] },
          { id: 'm2', label: 'Slide 2', heading: 'Point 1', lines: ['Trust God'] },
          { id: 'm3', label: 'Slide 3', heading: 'Point 2', lines: ['Walk by faith'] },
          { id: 'm4', label: 'Slide 4', heading: 'Point 3', lines: ['Stand firm'] },
        ],
      },
    });

    // Pastor is live on Message Slide 3 (index 2)
    state = presentationReducer(state, { type: 'GO_LIVE', itemId: messageId, slideIndex: 2 });
    expect(state.liveTv).toEqual({ itemId: messageId, slideIndex: 2 });

    // Operator adds a random 2-slide Bible verse mid-sermon and sends it live
    state = presentationReducer(state, {
      type: 'ADD_ITEM',
      item: {
        id: 'quick-verse-1',
        title: 'Romans 8:28–29 (KJV)',
        type: 'scripture',
        slides: [
          { id: 'v1', label: '8:28', heading: 'Romans 8:28', lines: ['28 And we know...'] },
          { id: 'v2', label: '8:29', heading: 'Romans 8:29', lines: ['29 For whom he did foreknow...'] },
        ],
      },
      selectImmediately: true,
      goLiveImmediately: true,
    });
    expect(state.liveTv).toEqual({ itemId: 'quick-verse-1', slideIndex: 0 });
    expect(state.resumeAfterInterrupt).toEqual({
      interruptItemId: 'quick-verse-1',
      returnRef: { itemId: messageId, slideIndex: 2 },
    });

    // Next advances to 8:29
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: 'quick-verse-1', slideIndex: 1 });

    // All slides of the added verse are done -> Next automatically jumps back to Message Slide 3!
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: messageId, slideIndex: 2 });
    expect(state.resumeAfterInterrupt).toBeNull();

    // And pressing Next from Message Slide 3 continues normally to Slide 4!
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: messageId, slideIndex: 3 });

    // Chaining TWO verses back-to-back during Message Slide 4 still returns to Message Slide 4!
    state = presentationReducer(state, {
      type: 'ADD_ITEM',
      item: {
        id: 'quick-verse-2',
        title: 'Psalm 23:1 (KJV)',
        type: 'scripture',
        slides: [{ id: 'p1', label: '23:1', heading: 'Psalm 23:1', lines: ['1 The LORD is my shepherd'] }],
      },
      goLiveImmediately: true,
    });
    state = presentationReducer(state, {
      type: 'ADD_ITEM',
      item: {
        id: 'quick-verse-3',
        title: 'Isaiah 41:10 (KJV)',
        type: 'scripture',
        slides: [{ id: 'i1', label: '41:10', heading: 'Isaiah 41:10', lines: ['10 Fear thou not'] }],
      },
      goLiveImmediately: true,
    });
    expect(state.resumeAfterInterrupt).toEqual({
      interruptItemId: 'quick-verse-3',
      returnRef: { itemId: messageId, slideIndex: 3 },
    });

    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: messageId, slideIndex: 3 });
    expect(state.resumeAfterInterrupt).toBeNull();
  });

  it('Responsive Reading advances forward to Pastoral Prayer on Next and steps back to Hymn 2 on Prev', () => {
    let state = createInitialPresentationState();
    // Populate Hymn 2 and Responsive Reading with slides
    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: 'svc-hymn-2',
      patch: {
        slides: [{ id: 'h2-1', label: 'V1', lines: ['Hymn 2 verse 1'] }],
      },
    });
    state = presentationReducer(state, {
      type: 'UPDATE_ITEM',
      itemId: 'svc-responsive-reading',
      patch: {
        title: 'Responsive Reading: Psalm 23:1-2 (KJV)',
        slides: [
          { id: 'rr-1', label: '23:1', heading: 'Psalm 23:1', lines: ['The LORD is my shepherd'], readerRole: 'leader' },
          { id: 'rr-2', label: '23:2', heading: 'Psalm 23:2', lines: ['He maketh me to lie down'], readerRole: 'all' },
        ],
      },
    });

    // Go live on Hymn 2, then press Next -> enters Responsive Reading slide 1 (NOT a mid-sermon interrupt!)
    state = presentationReducer(state, { type: 'GO_LIVE', itemId: 'svc-hymn-2', slideIndex: 0 });
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: 'svc-responsive-reading', slideIndex: 0 });
    expect(state.resumeAfterInterrupt).toBeNull();

    // Press Next -> Responsive Reading slide 2
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: 'svc-responsive-reading', slideIndex: 1 });

    // Press Next after last Responsive Reading slide -> moves FORWARD to Pastoral Prayer (never back to Hymn 2!)
    state = presentationReducer(state, { type: 'NEXT_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: 'program:prog-pastoral-prayer', slideIndex: 0 });

    // Press Prev from Pastoral Prayer -> steps back to Responsive Reading
    state = presentationReducer(state, { type: 'PREV_SLIDE' });
    expect(state.liveTv?.itemId).toBe('svc-responsive-reading');

    // Step Prev back to Slide 0 and then Prev again -> steps back to Hymn 2
    state = presentationReducer(state, { type: 'GO_LIVE', itemId: 'svc-responsive-reading', slideIndex: 0 });
    state = presentationReducer(state, { type: 'PREV_SLIDE' });
    expect(state.liveTv).toEqual({ itemId: 'svc-hymn-2', slideIndex: 0 });
  });
});
