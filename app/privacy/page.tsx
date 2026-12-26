import { Policy } from "@/components/policy";
import { pageMeta } from "@/lib/meta";
import { PageExtras } from "@/components/extras";
export const generateMetadata = () => pageMeta("privacy");
export default function Page() {
  return (
    <>
      <Policy slug="privacy" />
      <PageExtras slug="privacy" />
    </>
  );
}
