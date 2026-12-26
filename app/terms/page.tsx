import { Policy } from "@/components/policy";
import { pageMeta } from "@/lib/meta";
import { PageExtras } from "@/components/extras";
export const generateMetadata = () => pageMeta("terms");
export default function Page() {
  return (
    <>
      <Policy slug="terms" />
      <PageExtras slug="terms" />
    </>
  );
}
