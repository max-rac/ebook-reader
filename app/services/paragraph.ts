export async function sendParagraph(paragraph: string): Promise<void> {
    const response = await fetch('/api/paragraph', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paragraph }),
    });

    if (!response.ok) {
        throw new Error(`Failed to send paragraph: ${response.status} ${response.statusText}`);
    }
}
