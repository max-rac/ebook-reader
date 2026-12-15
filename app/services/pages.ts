export async function sendPages(pages: string[]): Promise<void> {
    const response = await fetch('/api/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pages }),
    });

    if (!response.ok) {
        throw new Error(`Failed to send pages: ${response.status} ${response.statusText}`);
    }
}
