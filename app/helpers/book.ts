import { XMLParser } from 'fast-xml-parser';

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

type XmlValue = string | number | boolean | XmlValue[] | { [key: string]: XmlValue };
type XmlObject = { [key: string]: XmlValue };

function isXmlObject(value: XmlValue | undefined): value is XmlObject {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asArray(value: XmlValue | undefined): XmlValue[] {
    if (value === undefined) return [];
    return Array.isArray(value) ? value : [value];
}

function extractText(value: XmlValue | undefined): string {
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (Array.isArray(value)) return value.map(extractText).filter(Boolean).join(' ').trim();
    if (!value) return '';

    const directText = value['#text'];
    const textParts = [];

    if (typeof directText === 'string' || typeof directText === 'number') {
        textParts.push(String(directText).trim());
    }

    textParts.push(
        ...Object.entries(value)
            .filter(([key]) => key !== '#text' && !key.startsWith('@_'))
            .map(([, nestedValue]) => extractText(nestedValue))
            .filter(Boolean),
    );

    return textParts.filter(Boolean).join(' ').trim();
}

function collectSections(value: XmlValue | undefined): XmlObject[] {
    const sections: XmlObject[] = [];

    for (const section of asArray(value)) {
        if (isXmlObject(section)) {
            sections.push(section);
            sections.push(...collectSections(section.section));
        }
    }

    return sections;
}

export function parseFb2Book(xmlString: string): Fb2BookData {
    const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '@_',
    });
    const parsedXml = parser.parse(xmlString) as XmlValue;

    if (!parsedXml || typeof parsedXml !== 'object' || Array.isArray(parsedXml)) {
        throw new Error('Selected file is not a valid FB2 file.');
    }

    const fictionBook = parsedXml.FictionBook;
    if (!fictionBook || typeof fictionBook !== 'object' || Array.isArray(fictionBook)) {
        throw new Error('Selected file is not a valid FB2 file.');
    }

    const description =
        fictionBook.description &&
        typeof fictionBook.description === 'object' &&
        !Array.isArray(fictionBook.description)
            ? fictionBook.description
            : undefined;
    const titleInfo =
        description?.['title-info'] &&
        typeof description['title-info'] === 'object' &&
        !Array.isArray(description['title-info'])
            ? description['title-info']
            : undefined;

    const title = extractText(titleInfo?.['book-title']) || 'No title';

    const authors = asArray(titleInfo?.author);
    const firstAuthor = authors.find(
        (author) => typeof author === 'object' && author !== null && !Array.isArray(author),
    );
    const author =
        firstAuthor && typeof firstAuthor === 'object' && !Array.isArray(firstAuthor)
            ? [
                  extractText(firstAuthor['first-name']),
                  extractText(firstAuthor['middle-name']),
                  extractText(firstAuthor['last-name']),
              ]
                  .filter(Boolean)
                  .join(' ')
            : 'Unknown author';

    const bodies = asArray(fictionBook.body);
    const rawSections = bodies.flatMap((body) =>
        typeof body === 'object' && body !== null && !Array.isArray(body)
            ? collectSections(body.section)
            : [],
    );

    const chapters: Fb2Chapter[] = rawSections.map((section, index) => {
        const titleText = extractText(section.title);
        const paragraphs = asArray(section.p)
            .map(extractText)
            .filter((paragraph) => paragraph.length > 0);

        return {
            title: titleText || `Chapter ${index + 1}`,
            paragraphs,
        };
    });

    if (chapters.length === 0) {
        throw new Error('This FB2 file does not contain any readable sections.');
    }

    return {
        title,
        author: author || 'Unknown author',
        chapters,
    };
}

export function chaptersToFullText(chapters: Fb2Chapter[]): string {
    return chapters.map((ch) => `${ch.title}\n\n${ch.paragraphs.join('\n\n')}`).join('\n\n');
}

export function buildPagesFromChapters(chapters: Fb2Chapter[], size = 1800): string[] {
    if (chapters.length === 0 || size <= 0) return [];

    const units = chapters.flatMap((chapter) => [chapter.title, ...chapter.paragraphs]);
    const pages: string[] = [];
    let currentPage: string[] = [];
    let currentLength = 0;

    for (const unit of units) {
        const normalizedUnit = unit.trim();
        if (!normalizedUnit) continue;

        const separatorLength = currentPage.length > 0 ? 2 : 0;
        if (currentLength + separatorLength + normalizedUnit.length > size) {
            if (currentPage.length > 0) {
                pages.push(currentPage.join('\n\n'));
                currentPage = [];
                currentLength = 0;
            }
        }

        currentPage.push(normalizedUnit);
        currentLength += (currentPage.length > 1 ? 2 : 0) + normalizedUnit.length;
    }

    if (currentPage.length > 0) {
        pages.push(currentPage.join('\n\n'));
    }

    return pages;
}
