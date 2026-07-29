import Link from "next/link";
import { createClient } from "@/lib/server";
import { LogoutButton } from "@/components/logout-button";
import { BrandMark, Wordmark } from "@/components/brand-mark";

export async function AppHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  return (
    <header className="flex items-center justify-between border-b border-border px-6 py-4 md:px-10">
      <Link href="/dashboard" className="flex items-center gap-2 text-primary">
        <BrandMark className="size-5" />
        <Wordmark className="text-base font-semibold text-foreground" />
      </Link>
      <nav className="hidden items-center gap-6 text-sm text-muted-foreground sm:flex">
        <Link href="/items" className="hover:text-foreground">
          Search
        </Link>
        <Link href="/assistant" className="hover:text-foreground">
          Assistant
        </Link>
      </nav>
      <div className="flex items-center gap-4">
        <span className="hidden text-sm text-muted-foreground sm:inline">
          {user?.email as string}
        </span>
        <LogoutButton />
      </div>
    </header>
  );
}
