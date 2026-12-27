export interface ParagraphPayload {
    paragraph: string;
}

export const MAX_PARAGRAPH_LENGTH = 5000;

export function isParagraphPayload(value: unknown): value is ParagraphPayload {
    return (
        typeof value === 'object' &&
        value !== null &&
        'paragraph' in value &&
        typeof value.paragraph === 'string' &&
        value.paragraph.trim().length > 0 &&
        value.paragraph.length <= MAX_PARAGRAPH_LENGTH
    );
}
