const CHUNK = 100;
const PAGE = 1000;

type Result<T> = PromiseLike<{ data: T[] | null; error: unknown }>;

/**
 * Reads every row of a query. Supabase returns at most 1000 rows per request and silently
 * drops the rest, so totals would be wrong for a busy agency. The query must have a stable order.
 */
export async function selectAll<T>(run: (from: number, to: number) => Result<T>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await run(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if ((data ?? []).length < PAGE) return out;
  }
}

/** Same, for "id in (...)" filters: long id lists are split so the request address never gets too long. */
export async function selectIn<T>(ids: string[], run: (ids: string[], from: number, to: number) => Result<T>): Promise<T[]> {
  const unique = [...new Set(ids)];
  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += CHUNK) chunks.push(unique.slice(i, i + CHUNK));
  return (await Promise.all(chunks.map((c) => selectAll((from, to) => run(c, from, to))))).flat();
}
