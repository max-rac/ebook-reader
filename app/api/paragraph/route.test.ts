import { describe, expect, it } from 'vitest';
import { POST } from './route';

describe('POST /api/paragraph', () => {
    it('rejects malformed JSON', async () => {
        const response = await POST(
            new Request('http://localhost/api/paragraph', {
                method: 'POST',
                body: '{',
                headers: { 'Content-Type': 'application/json' },
            }),
        );

        expect(response.status).toBe(400);
    });

    it('rejects empty and oversized paragraphs', async () => {
        const emptyResponse = await POST(
            new Request('http://localhost/api/paragraph', {
                method: 'POST',
                body: JSON.stringify({ paragraph: '  ' }),
                headers: { 'Content-Type': 'application/json' },
            }),
        );
        expect(emptyResponse.status).toBe(400);

        const oversizedResponse = await POST(
            new Request('http://localhost/api/paragraph', {
                method: 'POST',
                body: JSON.stringify({ paragraph: 'x'.repeat(5001) }),
                headers: { 'Content-Type': 'application/json' },
            }),
        );
        expect(oversizedResponse.status).toBe(413);
    });

    it('accepts valid paragraphs', async () => {
        const response = await POST(
            new Request('http://localhost/api/paragraph', {
                method: 'POST',
                body: JSON.stringify({ paragraph: 'Hello reader' }),
                headers: { 'Content-Type': 'application/json' },
            }),
        );

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toEqual({ received: true });
    });
});
