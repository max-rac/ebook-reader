'use client';

import React, { useState } from 'react';
import { XMLParser } from 'fast-xml-parser';

interface Fb2Chapter {
  title: string;
  paragraphs: string[];
}

interface Fb2BookData {
  title: string;
  author: string;
  chapters: Fb2Chapter[];
}

export default function Fb2Reader() {
  const [book, setBook] = useState<Fb2BookData | null>(null);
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
      alert('Wybrany plik nie jest poprawnym plikiem FB2!');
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
      let chapterTitle = `Rozdział ${index + 1}`;
      if (sec?.title) {
        // title.p may be string or array
        if (typeof sec.title.p === 'string') chapterTitle = sec.title.p;
        else if (Array.isArray(sec.title.p) && sec.title.p.length > 0) chapterTitle = sec.title.p[0];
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

    setBook({ title, author, chapters });
  };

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
          <header className="border-b-2 border-gray-100 pb-2">
            <h1 className="mb-2 text-2xl font-semibold">{book.title}</h1>
            <p className="text-gray-600 italic m-0">author: {book.author}</p>
          </header>

          <main className="mt-8">
            {book.chapters.map((chapter, cIndex) => (
              <section key={cIndex} className="mb-10">
                <h2 className="border-b border-gray-200 pb-1 text-xl font-medium">{chapter.title}</h2>
                {chapter.paragraphs.map((p, pIndex) => (
                  <p key={pIndex} className="mb-3">{p}</p>
                ))}
              </section>
            ))}
          </main>
        </article>
      )}
    </div>
  );
}