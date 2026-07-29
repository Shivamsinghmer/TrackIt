import { ReportForm } from "@/components/report-form";
import { AppHeader } from "@/components/app-header";
import type { ItemType } from "@/lib/types";

export default async function NewItemPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const defaultType: ItemType = type === "found" ? "found" : "lost";

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader />
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-6 py-12">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold">Report an item</h1>
          <p className="text-sm text-muted-foreground">
            The more detail you give, the better the AI matching works.
          </p>
        </div>
        <ReportForm defaultType={defaultType} />
      </div>
    </div>
  );
}
