export interface PagesPayload {
    pages: string[];
}

export function isPagesPayload(value: unknown): value is PagesPayload {
    return (
        typeof value === 'object' &&
        value !== null &&
        'pages' in value &&
        Array.isArray(value.pages) &&
        value.pages.every((page) => typeof page === 'string')
    );
}
