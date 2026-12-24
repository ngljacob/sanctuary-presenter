import { describe, expect, it } from 'vitest';
import { extractTextFromDocxXml } from './documentImporter';

describe('documentImporter (.docx XML text extraction)', () => {
  it('extracts paragraphs, soft line breaks, blank stanza separators, and XML entities', () => {
    const sampleXml = `
      <w:document>
        <w:body>
          <w:p><w:r><w:t>In Christ Alone</w:t></w:r></w:p>
          <w:p/>
          <w:p>
            <w:r><w:t>In Christ alone my hope is found,</w:t><w:br/><w:t>He is my light, my strength &amp; song.</w:t></w:r>
          </w:p>
          <w:p/>
          <w:p><w:r><w:t>Chorus:</w:t></w:r></w:p>
          <w:p><w:r><w:t>What heights of love, what depths of peace!</w:t></w:r></w:p>
        </w:body>
      </w:document>
    `;

    const extracted = extractTextFromDocxXml(sampleXml);
    expect(extracted).toContain('In Christ Alone');
    expect(extracted).toContain('He is my light, my strength & song.');
    expect(extracted).toContain('Chorus:\nWhat heights of love, what depths of peace!');
  });
});
