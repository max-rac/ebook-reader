'use client';

import React, { useState } from 'react';
import { buildPagesFromChapters, parseFb2Book, type Fb2BookData } from '../helpers/book';
import { sendParagraph } from '../services/paragraph';

export default function Fb2Reader() {
    const [book, setBook] = useState<Fb2BookData | null>(null);
    const [pageIndex, setPageIndex] = useState<number>(0);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [paragraphStatus, setParagraphStatus] = useState<
        Record<string, 'loading' | 'success' | 'error'>
    >({});

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        event.target.value = '';
        setError(null);

        if (file.size > 10 * 1024 * 1024) {
            setError('This file is too large. Please select an FB2 file smaller than 10 MB.');
            return;
        }

        setLoading(true);
        try {
            const xmlString = await file.text();
            if (!xmlString.trim()) {
                throw new Error('The selected file is empty.');
            }

            const parsedBook = parseFb2Book(xmlString);
            const pages = buildPagesFromChapters(parsedBook.chapters, 1800);
            setBook({ ...parsedBook, pages });
            setPageIndex(0);
        } catch (uploadError) {
            setError(
                uploadError instanceof Error
                    ? uploadError.message
                    : 'Could not read the selected FB2 file.',
            );
        } finally {
            setLoading(false);
        }
    };

    const handleNextPage = () => {
        if (!book?.pages) return;

        const nextPageIndex = Math.min(book.pages.length - 1, pageIndex + 1);
        if (nextPageIndex === pageIndex) return;

        setPageIndex(nextPageIndex);
    };

    const handlePreviousPage = () => {
        setPageIndex((index) => Math.max(0, index - 1));
    };

    const handleSendParagraph = (paragraph: string) => {
        setParagraphStatus((status) => ({ ...status, [paragraph]: 'loading' }));

        void sendParagraph(paragraph)
            .then(() => {
                setParagraphStatus((status) => ({ ...status, [paragraph]: 'success' }));
            })
            .catch((sendError: unknown) => {
                setParagraphStatus((status) => ({ ...status, [paragraph]: 'error' }));
                setError(
                    sendError instanceof Error
                        ? sendError.message
                        : 'Could not send the selected paragraph.',
                );
            });
    };

    return (
        <div className="max-w-3xl mx-auto p-5">
            <div className="mb-5">
                <label htmlFor="fb2-upload" className="block mb-2 font-bold">
                    Upload .fb2 file:
                </label>
                <input
                    id="fb2-upload"
                    type="file"
                    accept=".fb2,.xml"
                    onChange={handleFileUpload}
                    disabled={loading}
                    className="px-2 py-1 border border-gray-300 rounded"
                />
            </div>

            {loading && (
                <p className="text-gray-600" role="status">
                    Parsing...
                </p>
            )}

            {error && (
                <p
                    className="mb-4 rounded border border-red-300 bg-red-50 px-3 py-2 text-red-700"
                    role="alert"
                >
                    {error}
                </p>
            )}

            {book && (
                <article
                    className="leading-relaxed text-lg"
                    tabIndex={0}
                    onKeyDown={(event) => {
                        if (event.key === 'ArrowLeft') handlePreviousPage();
                        if (event.key === 'ArrowRight') handleNextPage();
                    }}
                >
                    <header className="border-b-2 border-gray-100 pb-2 flex items-center justify-between">
                        <div>
                            <h1 className="mb-2 text-2xl font-semibold">{book.title}</h1>
                            <p className="text-gray-600 italic m-0">Author: {book.author}</p>
                        </div>
                        <div className="text-sm text-gray-500" aria-live="polite">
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
                                                        disabled={
                                                            paragraphStatus[paragraph] === 'loading'
                                                        }
                                                        aria-label={
                                                            paragraphStatus[paragraph] === 'error'
                                                                ? 'Retry sending paragraph'
                                                                : 'Send paragraph to AI'
                                                        }
                                                    >
                                                        {paragraphStatus[paragraph] === 'loading'
                                                            ? 'Sending'
                                                            : paragraphStatus[paragraph] ===
                                                                'success'
                                                              ? 'Sent'
                                                              : paragraphStatus[paragraph] ===
                                                                  'error'
                                                                ? 'Retry'
                                                                : 'AI'}
                                                    </button>
                                                </div>
                                            );
                                        })}
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        aria-label="Previous page"
                                        className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
                                        onClick={handlePreviousPage}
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
