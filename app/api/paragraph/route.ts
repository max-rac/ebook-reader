import { isParagraphPayload, MAX_PARAGRAPH_LENGTH } from '../../helpers/validation';

export async function POST(request: Request) {
    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
    }

    if (
        typeof body === 'object' &&
        body !== null &&
        'paragraph' in body &&
        typeof body.paragraph === 'string' &&
        body.paragraph.length > MAX_PARAGRAPH_LENGTH
    ) {
        return Response.json(
            { error: `Paragraph must be ${MAX_PARAGRAPH_LENGTH} characters or fewer.` },
            { status: 413 },
        );
    }

    if (!isParagraphPayload(body)) {
        return Response.json({ error: 'Paragraph must be a non-empty string.' }, { status: 400 });
    }

    return Response.json({ received: true });
}
