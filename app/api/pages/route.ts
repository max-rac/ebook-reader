import { isPagesPayload } from '../../helpers/validation';

export async function POST(request: Request) {
    const body: unknown = await request.json();

    if (!isPagesPayload(body)) {
        return Response.json(
            { error: 'Expected pages to be an array of strings.' },
            { status: 400 },
        );
    }

    console.log('Received pages:', body.pages);
    return Response.json({ received: true });
}
