export async function sendParagraph(paragraph: string): Promise<void> {
    const response = await fetch('/api/paragraph', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paragraph }),
    });

    if (!response.ok) {
        let detail = '';
        try {
            const body = (await response.json()) as { error?: unknown };
            if (typeof body.error === 'string') detail = body.error;
        } catch {}

        throw new Error(detail || `Failed to send paragraph: ${response.status}`);
    }
}
