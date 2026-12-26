import { isParagraphPayload } from '../../helpers/validation';

export async function POST(request: Request) {
    const body: unknown = await request.json();

    if (!isParagraphPayload(body)) {
        return Response.json({ error: 'Expected paragraph to be a string.' }, { status: 400 });
    }

    console.log('Received paragraph:', body.paragraph);
    return Response.json({ received: true });
}
