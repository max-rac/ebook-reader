'use client';

import React, { useState, useEffect } from 'react';
import { XMLParser } from 'fast-xml-parser';
import { buildPagesFromChapters, type Fb2Chapter, type Fb2BookData } from '../helpers/book';
import { sendParagraph } from '../services/paragraph';

export default function Fb2Reader() {
    const [book, setBook] = useState<Fb2BookData | null>(null);
    const [pageIndex, setPageIndex] = useState<number>(0);
    const [loading, setLoading] = useState<boolean>(false);

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setLoading(true);
        const reader = new FileReader();

        reader.readAsText(file, 'UTF-8');

        reader.onload = (e) => {
            const xmlString = e.target?.result as string;

            if (xmlString) {
                parseFb2ToHtml(xmlString);
            }
            setLoading(false);
        };
    };

    const parseFb2ToHtml = (xmlString: string) => {
        const parser = new XMLParser({
            ignoreAttributes: false,
            attributeNamePrefix: '@_',
        });

        const parsedXml = parser.parse(xmlString);
        const fictionBook = parsedXml?.FictionBook;

        if (!fictionBook) {
            alert('Selected file is not a valid FB2 file!');
            return;
        }

        const titleInfo = fictionBook.description?.['title-info'];
        const title = titleInfo?.['book-title'] || 'No title';

        const authorObj = titleInfo?.author;
        let author = 'Unknown author';
        if (authorObj) {
            const firstName = authorObj['first-name'] || '';
            const lastName = authorObj['last-name'] || '';
            author = `${firstName} ${lastName}`.trim();
        }

        const rawSections = Array.isArray(fictionBook.body?.section)
            ? fictionBook.body.section
            : [fictionBook.body?.section].filter(Boolean);

        const chapters: Fb2Chapter[] = rawSections.map((sec: any, index: number) => {
            let chapterTitle = `Chapter ${index + 1}`;
            if (sec?.title) {
                // title.p may be string or array
                if (typeof sec.title.p === 'string') chapterTitle = sec.title.p;
                else if (Array.isArray(sec.title.p) && sec.title.p.length > 0)
                    chapterTitle = sec.title.p[0];
            }

            const rawParagraphs = Array.isArray(sec.p) ? sec.p : [sec.p].filter(Boolean);
            const paragraphs = rawParagraphs
                .map((p: any) => (typeof p === 'string' ? p : ''))
                .filter((p: string) => p.trim().length > 0);

            return {
                title: chapterTitle,
                paragraphs,
            };
        });
        // Use shared helper to build pages
        const pages = buildPagesFromChapters(chapters, 1800);

        setBook({ title, author, chapters, pages });
        setPageIndex(0);
    };

    const handleNextPage = () => {
        if (!book?.pages) return;

        const nextPageIndex = Math.min(book.pages.length - 1, pageIndex + 1);
        if (nextPageIndex === pageIndex) return;

        setPageIndex(nextPageIndex);
    };

    const handleSendParagraph = (paragraph: string) => {
        void sendParagraph(paragraph).catch((error: unknown) => {
            console.error('Failed to send paragraph:', error);
        });
    };

    // Keep pageIndex within bounds when pages update
    useEffect(() => {
        if (!book?.pages) return;
        setPageIndex((i) => Math.max(0, Math.min(i, book.pages!.length - 1)));
    }, [book?.pages]);

    return (
        <div className="max-w-3xl mx-auto p-5">
            <div className="mb-5">
                <label className="block mb-2 font-bold">Upload .fb2 file:</label>
                <input
                    type="file"
                    accept=".fb2,.xml"
                    onChange={handleFileUpload}
                    className="px-2 py-1 border border-gray-300 rounded"
                />
            </div>

            {loading && <p className="text-gray-600">parsing...</p>}

            {book && (
                <article className="leading-relaxed text-lg">
                    <header className="border-b-2 border-gray-100 pb-2 flex items-center justify-between">
                        <div>
                            <h1 className="mb-2 text-2xl font-semibold">{book.title}</h1>
                            <p className="text-gray-600 italic m-0">Author: {book.author}</p>
                        </div>
                        <div className="text-sm text-gray-500">
                            {book.pages ? `${pageIndex + 1} / ${book.pages.length}` : ''}
                        </div>
                    </header>

                    <main className="mt-6">
                        {book.pages ? (
                            <div>
                                <div className="mb-4 space-y-3">
                                    {(book.pages[pageIndex] ?? '')
                                        .split(/\n\n+/)
                                        .map((paragraph) => paragraph.trim())
                                        .filter(Boolean)
                                        .map((paragraph, paragraphIndex) => {
                                            const isChapterTitle = book.chapters.some(
                                                (chapter) => chapter.title === paragraph,
                                            );

                                            return isChapterTitle ? (
                                                <p
                                                    key={paragraphIndex}
                                                    className="whitespace-pre-wrap"
                                                >
                                                    {paragraph}
                                                </p>
                                            ) : (
                                                <div
                                                    key={paragraphIndex}
                                                    className="flex items-start gap-3"
                                                >
                                                    <p className="min-w-0 flex-1 whitespace-pre-wrap">
                                                        {paragraph}
                                                    </p>
                                                    <button
                                                        type="button"
                                                        className="shrink-0 rounded bg-gray-200 px-2 py-1 text-sm"
                                                        onClick={() =>
                                                            handleSendParagraph(paragraph)
                                                        }
                                                    >
                                                        AI
                                                    </button>
                                                </div>
                                            );
                                        })}
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        aria-label="Previous page"
                                        className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
                                        onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
                                        disabled={pageIndex === 0}
                                    >
                                        Prev
                                    </button>
                                    <button
                                        aria-label="Next page"
                                        className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
                                        onClick={handleNextPage}
                                        disabled={
                                            book.pages ? pageIndex >= book.pages.length - 1 : true
                                        }
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div>
                                {book.chapters.map((chapter, cIndex) => (
                                    <section key={cIndex} className="mb-10">
                                        <h2 className="border-b border-gray-200 pb-1 text-xl font-medium">
                                            {chapter.title}
                                        </h2>
                                        {chapter.paragraphs.map((p, pIndex) => (
                                            <p key={pIndex} className="mb-3">
                                                {p}
                                            </p>
                                        ))}
                                    </section>
                                ))}
                            </div>
                        )}
                    </main>
                </article>
            )}
        </div>
    );
}
