export interface Fb2Chapter {
    title: string;
    paragraphs: string[];
}

export interface Fb2BookData {
    title: string;
    author: string;
    chapters: Fb2Chapter[];
    pages?: string[];
}

export function chaptersToFullText(chapters: Fb2Chapter[]): string {
    return chapters.map((ch) => `${ch.title}\n\n${ch.paragraphs.join('\n\n')}`).join('\n\n');
}

export function buildPagesFromChapters(chapters: Fb2Chapter[], size = 1800): string[] {
    const text = chaptersToFullText(chapters);
    const pages: string[] = [];
    let i = 0;
    while (i < text.length) {
        let end = i + size;
        if (end >= text.length) {
            pages.push(text.slice(i).trim());
            break;
        }
        const slice = text.slice(i, end);
        const lastSpace = slice.lastIndexOf(' ');
        if (lastSpace > Math.floor(size * 0.6)) {
            pages.push(text.slice(i, i + lastSpace).trim());
            i = i + lastSpace + 1;
        } else {
            pages.push(slice.trim());
            i = end;
        }
    }
    return pages;
}
