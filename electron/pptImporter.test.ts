import { describe, expect, it } from 'vitest';
import { extractParagraphsFromPptxXml } from './pptImporter';

describe('pptImporter XML extraction fallback', () => {
  it('extracts decoded paragraphs cleanly from PowerPoint slide XML', () => {
    const sampleXml = `
      <p:sld>
        <p:cSld>
          <p:spTree>
            <p:sp>
              <p:txBody>
                <a:p><a:r><a:t>Walking in the Light</a:t></a:r></a:p>
                <a:p>
                  <a:r><a:t>1 John 1:5 </a:t></a:r>
                  <a:r><a:t>&amp; 7 &quot;God is light&quot;</a:t></a:r>
                </a:p>
              </p:txBody>
            </p:sp>
          </p:spTree>
        </p:cSld>
      </p:sld>
    `;

    const paragraphs = extractParagraphsFromPptxXml(sampleXml);
    expect(paragraphs).toEqual([
      'Walking in the Light',
      '1 John 1:5 & 7 "God is light"',
    ]);
  });
});
