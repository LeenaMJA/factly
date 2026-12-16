import { session } from "../server";
import { redirect } from "next/navigation";
import { chatGPTSignInPath } from "../chatgpt-auth";
import Dashboard from "./Dashboard";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Owner dashboard • Factly",
  robots: { index: false, follow: false },
};
export default async function OwnerPage() {
  const s = await session();
  if (!s) redirect(chatGPTSignInPath("/dashboard"));
  if (s.kind !== "member" || !s.profile.editor) redirect("/");
  return <Dashboard />;
}
