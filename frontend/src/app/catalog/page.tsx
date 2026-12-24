import Studio from "../../Studio";
export const revalidate = 120;
export default async function Page() {
  const data = await fetch(
    (process.env.API_URL || "http://127.0.0.1:5000") + "/api/catalog",
    { next: { revalidate: 120 } },
  )
    .then((r) => (r.ok ? r.json() : undefined))
    .catch(() => undefined);
  return <Studio path="catalog" catalog={data} />;
}
