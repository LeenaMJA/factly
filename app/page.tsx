import Factly from "./Factly";
import { readFeed, session } from "./server";
export const dynamic = "force-dynamic";
export default async function Home() {
  return <Factly initial={await readFeed(await session())} now={Date.now()} />;
}
