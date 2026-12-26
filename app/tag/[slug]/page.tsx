import { Archive, archiveMeta, archiveParams, pageOf } from "@/components/archive";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};
export const generateStaticParams = () => archiveParams("tag");
export async function generateMetadata({ params, searchParams }: Props) {
  return archiveMeta("tag", (await params).slug, pageOf((await searchParams).page));
}
export default async function Page({ params, searchParams }: Props) {
  return (
    <Archive
      kind="tag"
      slug={(await params).slug}
      page={pageOf((await searchParams).page)}
    />
  );
}
