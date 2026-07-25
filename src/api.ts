export interface DeckSummary {
  slug: string;
  name: string;
  emoji: string;
  description: string;
  wordCount: number;
}

export interface ApiWord {
  text: string;
  proper: boolean;
  difficulty: number;
}

export interface DeckDetail {
  slug: string;
  name: string;
  emoji: string;
  words: ApiWord[];
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url} responded ${response.status}`);
  }
  return (await response.json()) as T;
}

export const fetchDecks = () =>
  getJson<{ decks: DeckSummary[] }>('/api/decks').then((r) => r.decks);

export const fetchDeck = (slug: string, difficulties?: number[]) => {
  const query =
    difficulties && difficulties.length > 0 && difficulties.length < 3
      ? `?difficulty=${difficulties.join(',')}`
      : '';
  return getJson<DeckDetail>(`/api/decks/${encodeURIComponent(slug)}${query}`);
};
