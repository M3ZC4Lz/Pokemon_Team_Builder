// Loads competitive notes from bundled knowledge JSON (offline).
// Files are served from /knowledge/*.json (copied from docs/knowledge).

type NoteRow = { id: string; competitive_note?: string | null };

const cache: Record<string, Promise<Record<string, string>>> = {};

function load(kind: 'moves' | 'abilities' | 'items'): Promise<Record<string, string>> {
  if (!cache[kind]) {
    cache[kind] = fetch(`/knowledge/${kind}.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: NoteRow[]) => {
        const out: Record<string, string> = {};
        for (const r of rows) {
          if (r.competitive_note) out[r.id] = r.competitive_note;
        }
        return out;
      })
      .catch(() => ({}));
  }
  return cache[kind];
}

export async function competitiveNote(
  kind: 'move' | 'ability' | 'item',
  id: string,
): Promise<string | null> {
  const file = kind === 'move' ? 'moves' : kind === 'ability' ? 'abilities' : 'items';
  const map = await load(file as any);
  return map[id] ?? null;
}
