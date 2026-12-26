export interface ParagraphPayload {
    paragraph: string;
}

export function isParagraphPayload(value: unknown): value is ParagraphPayload {
    return (
        typeof value === 'object' &&
        value !== null &&
        'paragraph' in value &&
        typeof value.paragraph === 'string'
    );
}
