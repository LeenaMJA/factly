import Factly from "./Factly";
import Edition from "./appearance/Edition";
import Join from "./Join";
import { readFeed, session } from "./server";
export const dynamic = "force-dynamic";
export default async function Home() {
  const s = await session();
  if (!s)
    return (
      <Edition>
        <Join authenticated={false} />
      </Edition>
    );
  if (s.kind === "register")
    return (
      <Edition>
        <Join authenticated previous={s.previous} />
      </Edition>
    );
  return <Factly initial={await readFeed(s.profile)} now={Date.now()} />;
}
