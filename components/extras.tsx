import { Blocks } from "./blocks";
import { getExtras } from "@/lib/blocks";

/**
 * Sections, posts, galleries and other blocks an editor adds to a designed
 * page in the CMS. The page's own text keeps its design above; these follow.
 * `shows` names the categories the design already lists, so a category block
 * for them on the page is not drawn a second time.
 */
export async function PageExtras({
  slug,
  shows = [],
  skip = [],
}: {
  slug: string;
  shows?: string[];
  /** Block types the page already draws itself, such as its form. */
  skip?: string[];
}) {
  const blocks = await getExtras(slug, shows, skip);
  if (!blocks.length) return null;
  return (
    <section className="cms-extras">
      <div className="wrap section">
        <Blocks blocks={blocks} />
      </div>
    </section>
  );
}
