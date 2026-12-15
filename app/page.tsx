import Factly from "./Factly";
import Join from "./Join";
import { readFeed, session } from "./server";
export const dynamic = "force-dynamic";
export default async function Home() {
  const s = await session();
  if (!s) return <Join authenticated={false} />;
  if (s.kind === "register")
    return <Join authenticated previous={s.previous} />;
  return <Factly initial={await readFeed(s.profile)} now={Date.now()} />;
}
