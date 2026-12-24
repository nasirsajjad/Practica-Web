import { Catalog } from "./db";
import { check } from "./auth";
import { createHash } from "crypto";
export async function refreshSources() {
  const endpoint = process.env.SEARCH_URL;
  check(endpoint && process.env.SEARCH_KEY, 503, "Configure search first");
  let added = 0;
  for (const item of await Catalog.find({ kind: "sources", published: true })) {
    if (!item.field || !item.source || !item.license) continue;
    const host = new URL(item.source).hostname;
    const url = new URL(endpoint);
    url.searchParams.set("q", "site:" + host + " " + item.title);
    const r = await fetch(url, {
      headers: { "X-Subscription-Token": process.env.SEARCH_KEY },
      signal: AbortSignal.timeout(10000),
    });
    check(r.ok, 502, "Search provider unavailable");
    const json: any = await r.json();
    for (const hit of (json.web?.results || []).slice(0, 8)) {
      const ref = new URL(hit.url);
      if (
        ref.protocol !== "https:" ||
        ref.hostname !== host ||
        typeof hit.title !== "string"
      )
        continue;
      const topic = hit.title.replace(/<[^>]*>/g, "").slice(0, 160);
      const title =
        "In the context of " +
        item.field +
        ", assess the evidence you would need to evaluate “" +
        topic +
        "”. How would you check for bias?";
      const slug = createHash("sha256")
        .update(title.toLowerCase())
        .digest("hex");
      const result = await Catalog.updateOne(
        { slug },
        {
          $setOnInsert: {
            slug,
            kind: "questions",
            field: item.field,
            title,
            source: ref.href,
            license: item.license,
            difficulty: "Analytical",
            published: false,
          },
        },
        { upsert: true },
      );
      added += result.upsertedCount;
    }
  }
  return { added };
}
