"use client";

import { useEffect, useMemo, useRef, useState } from 'react';

type SearchResult = {
  chapter: number;
  verse: number;
  arabic?: string;
  translation: string;
  surahName?: string;
  score: number;
};

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const controllerRef = useRef<AbortController | null>(null);

  const disabled = useMemo(() => query.trim().length < 2 || loading, [query, loading]);

  async function onSearch(e?: React.FormEvent) {
    e?.preventDefault();
    if (disabled) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
      setResults(data.results as SearchResult[]);
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      setError(err.message ?? 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const handler = setTimeout(() => {
      if (query.trim().length >= 3) {
        onSearch().catch(() => {});
      }
    }, 350);
    return () => clearTimeout(handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  return (
    <div className="panel">
      <form onSubmit={onSearch} className="searchBar">
        <input
          autoFocus
          type="text"
          placeholder="Ask a question (e.g., What is patience?)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={disabled}>
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {error && <div className="error">{error}</div>}

      <div className="results">
        {results.length === 0 && !loading && (
          <p className="muted">Results will appear here.</p>
        )}
        {results.map((r) => (
          <article key={`${r.chapter}:${r.verse}:${r.translation.slice(0,12)}`} className="card">
            <div className="ayahHeader">
              <span className="badge">{r.surahName ?? `Surah ${r.chapter}`}</span>
              <span className="small">Ayah {r.verse}</span>
              <span className="score">Score {r.score.toFixed(2)}</span>
            </div>
            {r.arabic && <p className="arabic" dir="rtl">{r.arabic}</p>}
            <p className="translation">{highlight(r.translation, query)}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function highlight(text: string, q: string) {
  if (!q.trim()) return text;
  const terms = Array.from(new Set(q.toLowerCase().split(/[^a-zA-Z]+/).filter(Boolean)));
  if (terms.length === 0) return text;
  let result: (string | JSX.Element)[] = [text];
  for (const term of terms) {
    const next: (string | JSX.Element)[] = [];
    for (const chunk of result) {
      if (typeof chunk !== 'string') { next.push(chunk); continue; }
      const parts = chunk.split(new RegExp(`(${escapeRegExp(term)})`, 'ig'));
      for (let i = 0; i < parts.length; i++) {
        if (i % 2 === 1) next.push(<mark key={`${term}-${i}`}>{parts[i]}</mark>);
        else next.push(parts[i]);
      }
    }
    result = next;
  }
  return <>{result}</>;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
