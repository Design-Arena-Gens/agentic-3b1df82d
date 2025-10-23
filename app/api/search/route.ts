import { NextResponse } from 'next/server';
import { loadQuran, CombinedVerse } from '../../../lib/quran';

export const revalidate = 60 * 60 * 24; // 24h

function tokenize(q: string): string[] {
  return Array.from(new Set(q.toLowerCase().split(/[^a-zA-Z]+/).filter(Boolean)));
}

function scoreVerse(v: CombinedVerse, terms: string[], original: string): number {
  if (!v.translation) return 0;
  const text = v.translation.toLowerCase();
  let score = 0;
  if (text.includes(original.toLowerCase())) score += 5; // phrase bonus
  for (const term of terms) {
    const occurrences = text.split(term).length - 1;
    if (occurrences > 0) score += Math.min(occurrences, 3) * 1.5;
  }
  // slight bonus for shorter verses (more specific)
  score += Math.max(0, 2 - Math.log10(Math.max(10, v.translation.length)));
  return score;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') ?? '').trim();
  if (!q) return NextResponse.json({ results: [] });

  const { verses } = await loadQuran();
  const terms = tokenize(q);

  const scored = verses
    .map((v) => ({ v, s: scoreVerse(v, terms, q) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 30)
    .map(({ v, s }) => ({
      chapter: v.chapter,
      verse: v.verse,
      translation: v.translation,
      arabic: v.arabic,
      surahName: v.surahName,
      score: Number(s.toFixed(4)),
    }));

  return NextResponse.json({ results: scored });
}
