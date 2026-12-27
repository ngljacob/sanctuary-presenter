import { ServiceItem, SongLeaderCue } from '../types/presentation';

function isTitleLike(label: string, isTitleSlide?: boolean): boolean {
  if (isTitleSlide) return true;
  return /^(title|cover|end title)$/i.test(label.trim());
}

function isChorusLike(label: string): boolean {
  return /\b(chorus|refrain)\b/i.test(label.trim());
}

function isVerseLike(label: string, isTitleSlide?: boolean): boolean {
  if (isTitleLike(label, isTitleSlide)) return false;
  if (isChorusLike(label)) return false;
  if (/\b(bridge|tag|ending|outro|coda)\b/i.test(label.trim())) return false;
  return true;
}

/**
 * Computes a clean, glanceable Monitor-only cue for the church song leader during hymns:
 * - On Title / V1: announces total verse count (e.g. "3 VERSES ONLY" or "4 VERSES + CHORUS")
 * - Before last verse: gives a "NEXT: LAST VERSE" heads-up
 * - On the last verse: displays a prominent "LAST VERSE (3 OF 3)" signal
 * - On the final chorus / last slide: displays "FINAL CHORUS · WRAP UP"
 *
 * Strictly rendered on the Monitor only — never on the Congregation TV.
 */
export function computeSongLeaderCue(
  item: ServiceItem,
  slideIndex: number,
  nextProgramLabel?: string
): SongLeaderCue | undefined {
  if (item.type !== 'hymn' || item.slides.length === 0) return undefined;

  const safeIdx = Math.max(0, Math.min(slideIndex, item.slides.length - 1));
  const current = item.slides[safeIdx];
  const nextSlide = item.slides[safeIdx + 1];

  const verseIndices: number[] = [];
  let hasChorus = false;

  item.slides.forEach((sl, idx) => {
    if (isChorusLike(sl.label)) hasChorus = true;
    if (isVerseLike(sl.label, sl.isTitleSlide)) verseIndices.push(idx);
  });

  const totalVerses = verseIndices.length;
  if (totalVerses === 0) return undefined;

  const lastVerseIndex = verseIndices[verseIndices.length - 1];
  const currentVersePos = verseIndices.indexOf(safeIdx); // 0-based or -1
  const isFinalSlide = safeIdx === item.slides.length - 1;
  const totalSummary =
    totalVerses === 1
      ? hasChorus
        ? '1 VERSE + CHORUS'
        : '1 VERSE ONLY'
      : hasChorus
        ? `${totalVerses} VERSES + CHORUS`
        : `${totalVerses} VERSES ONLY`;

  const nextProgramNote = nextProgramLabel ? ` · Next: ${nextProgramLabel}` : '';

  // 1. Opening Title slide -> tell song leader how many verses we're singing
  if (isTitleLike(current.label, current.isTitleSlide) && safeIdx === 0) {
    return {
      tone: 'info',
      badge: totalSummary,
      detail: `Song Leader Cue · Starting ${nextSlide ? nextSlide.label : 'V1'} next`,
    };
  }

  // 2. Final Chorus / Ending slide AFTER the last verse
  if (safeIdx > lastVerseIndex && isFinalSlide) {
    return {
      tone: 'ending',
      badge: isChorusLike(current.label)
        ? 'FINAL CHORUS · LAST SLIDE'
        : 'FINAL SLIDE · WRAP UP',
      detail: `End of hymn${nextProgramNote}`,
    };
  }

  // 3. Last Verse!
  if (safeIdx === lastVerseIndex) {
    const hasTrailingChorus =
      !isFinalSlide && nextSlide && isChorusLike(nextSlide.label);
    return {
      tone: 'last-verse',
      badge:
        totalVerses === 1
          ? 'ONLY VERSE · FINAL'
          : `LAST VERSE (${totalVerses} OF ${totalVerses})`,
      detail: hasTrailingChorus
        ? 'Final Chorus next — then wrap up'
        : isFinalSlide
          ? `Final slide · Wrap up${nextProgramNote}`
          : `Next: ${nextSlide?.label ?? 'End'}`,
    };
  }

  // 4. Slide right BEFORE the Last Verse -> advance heads-up!
  if (safeIdx + 1 === lastVerseIndex && totalVerses >= 2) {
    return {
      tone: 'heads-up',
      badge: `NEXT: LAST VERSE (V${totalVerses} OF ${totalVerses})`,
      detail: `${current.label} · Get ready to lead the final verse`,
    };
  }

  // 5. Verse 1 -> remind total verses + what's next
  if (currentVersePos === 0) {
    return {
      tone: 'info',
      badge: `${totalSummary} · VERSE 1`,
      detail: nextSlide ? `Next: ${nextSlide.label}` : '',
    };
  }

  // 6. Middle verses / middle chorus
  if (currentVersePos > 0) {
    const remainingVerses = totalVerses - (currentVersePos + 1);
    return {
      tone: 'neutral',
      badge: `VERSE ${currentVersePos + 1} OF ${totalVerses}`,
      detail: `${remainingVerses} verse${remainingVerses === 1 ? '' : 's'} left${
        nextSlide ? ` · Next: ${nextSlide.label}` : ''
      }`,
    };
  }

  return {
    tone: 'neutral',
    badge: current.label.toUpperCase(),
    detail: nextSlide ? `Next: ${nextSlide.label}` : totalSummary,
  };
}
