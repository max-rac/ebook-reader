import { describe, expect, it } from 'vitest';
import { buildPagesFromChapters, parseFb2Book } from './book';

describe('parseFb2Book', () => {
    it('parses metadata and nested sections', () => {
        const xml = `<?xml version="1.0" encoding="utf-8"?>
<FictionBook>
  <description><title-info>
    <book-title>Test Book</book-title>
    <author><first-name>Jane</first-name><middle-name>Q.</middle-name><last-name>Doe</last-name></author>
  </title-info></description>
  <body>
    <section><title><p>Opening</p></title><p>First paragraph.</p>
      <section><title><p>Nested</p></title><p>Nested paragraph.</p></section>
    </section>
  </body>
</FictionBook>`;

        expect(parseFb2Book(xml)).toEqual({
            title: 'Test Book',
            author: 'Jane Q. Doe',
            chapters: [
                { title: 'Opening', paragraphs: ['First paragraph.'] },
                { title: 'Nested', paragraphs: ['Nested paragraph.'] },
            ],
        });
    });

    it('uses fallback metadata and rejects unreadable books', () => {
        expect(
            parseFb2Book(
                '<FictionBook><description /><body><section><p>Hello</p></section></body></FictionBook>',
            ).title,
        ).toBe('No title');
        expect(() => parseFb2Book('<html />')).toThrow('not a valid FB2 file');
    });
});

describe('buildPagesFromChapters', () => {
    it('does not split paragraphs across pages', () => {
        const pages = buildPagesFromChapters(
            [
                {
                    title: 'One',
                    paragraphs: ['A short paragraph.', 'A much longer paragraph stays together.'],
                },
            ],
            25,
        );

        expect(pages).toEqual([
            'One\n\nA short paragraph.',
            'A much longer paragraph stays together.',
        ]);
    });

    it('returns no pages for empty input or invalid size', () => {
        expect(buildPagesFromChapters([])).toEqual([]);
        expect(buildPagesFromChapters([{ title: 'Chapter', paragraphs: ['Text'] }], 0)).toEqual([]);
    });
});
