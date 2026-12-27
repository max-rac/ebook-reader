import { describe, expect, it } from 'vitest';
import { isParagraphPayload, MAX_PARAGRAPH_LENGTH } from './validation';

describe('isParagraphPayload', () => {
    it('accepts a non-empty paragraph within the limit', () => {
        expect(isParagraphPayload({ paragraph: 'Hello' })).toBe(true);
    });

    it('rejects invalid, empty, and oversized paragraphs', () => {
        expect(isParagraphPayload(null)).toBe(false);
        expect(isParagraphPayload({ paragraph: '' })).toBe(false);
        expect(isParagraphPayload({ paragraph: '   ' })).toBe(false);
        expect(isParagraphPayload({ paragraph: 'x'.repeat(MAX_PARAGRAPH_LENGTH + 1) })).toBe(false);
    });
});
