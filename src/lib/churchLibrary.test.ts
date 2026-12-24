import { describe, expect, it } from 'vitest';
import { INITIAL_SERVICE_ITEMS, RESOURCE_LIBRARY } from '../data/sampleService';
import {
  createEmptyChurchLibrary,
  isUntouchedSampleItem,
  recordItemInLibrary,
  recordServiceItemsInLibrary,
} from './churchLibrary';

describe('Dynamic Church Library (Hymns, Slides, Media)', () => {
  it('starts completely empty with no fake starter items', () => {
    expect(RESOURCE_LIBRARY.hymns).toEqual([]);
    expect(RESOURCE_LIBRARY.slides).toEqual([]);
    expect(RESOURCE_LIBRARY.media).toEqual([]);

    // Untouched sample items are ignored so the library stays clean until the user adds their own
    const afterDefaults = recordServiceItemsInLibrary(
      INITIAL_SERVICE_ITEMS,
      createEmptyChurchLibrary()
    );
    expect(afterDefaults.hymns.length).toBe(0);
    expect(afterDefaults.slides.length).toBe(0);
    expect(afterDefaults.media.length).toBe(0);
  });

  it('automatically files user-added hymns, choir songs, slides, and videos into their respective libraries', () => {
    let lib = createEmptyChurchLibrary();

    lib = recordItemInLibrary(
      {
        id: 'custom-choir',
        title: 'Choir: Season of Light',
        type: 'choir',
        choirVideoUrl: 'sanctuary-media://local/?path=season.mp4',
        choirVideoFileName: 'Season of Light.mp4',
        slides: [{ id: 's1', label: 'V1', lines: ['Open your eyes'] }],
      },
      lib
    );

    lib = recordItemInLibrary(
      {
        id: 'custom-sermon',
        title: 'Sunday Sermon PPT',
        type: 'sermon',
        slides: [{ id: 'p1', label: 'Slide 1', heading: 'Faith', lines: ['Hebrews 11:1'] }],
      },
      lib
    );

    expect(lib.hymns.length).toBe(1);
    expect(lib.hymns[0].title).toBe('Choir: Season of Light');
    expect(lib.media.length).toBe(1);
    expect(lib.media[0].videoFileName).toBe('Season of Light.mp4');
    expect(lib.slides.length).toBe(1);
    expect(lib.slides[0].title).toBe('Sunday Sermon PPT');
    expect(isUntouchedSampleItem(lib.hymns[0])).toBe(false);
  });
});
