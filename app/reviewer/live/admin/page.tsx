import Link from "next/link";
import { hostedConfig } from "../../../../lib/hostedReview";
import ReviewSession from "../ReviewSession";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "SettleBridge · Controlled LLM evaluation",
  robots: { index: false, follow: false },
};
export default function LiveReviewer() {
  return hostedConfig() ? (
    <ReviewSession />
  ) : (
    <main className="reviewer-page">
      <h1>Private inference administration</h1>
      <p>
        Live evaluation is disabled or not fully configured. No provider request
        can be made here.
      </p>
      <Link href="/reviewer">Research evidence</Link> ·{" "}
      <Link href="/">Public prototype</Link>
    </main>
  );
}
