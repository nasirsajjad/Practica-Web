import { cookies } from "next/headers";
import Studio from "../../Studio";
export default async function Page({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  const cookie = (await cookies()).toString();
  const get = async (url: string) => {
    if (!cookie) return;
    try {
      const r = await fetch(
        (process.env.API_URL || "http://127.0.0.1:5000") + "/api/" + url,
        { headers: { cookie }, cache: "no-store" },
      );
      if (r.ok) return await r.json();
    } catch {}
  };
  const [user, records, record] = await Promise.all([
    get("me"),
    path[0] === "admin" ? undefined : get("records"),
    path[1] && ["report", "workspace", "interview"].includes(path[0])
      ? get("records/" + encodeURIComponent(path[1]))
      : undefined,
  ]);
  return (
    <Studio
      path={path.join("/")}
      user={user}
      records={records}
      record={record}
    />
  );
}
