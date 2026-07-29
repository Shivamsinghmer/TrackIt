import Link from "next/link";
import { createClient } from "@/lib/server";
import { LogoutButton } from "@/components/logout-button";
import { Logo } from "@/components/logo";
import { ThemeToggleButton } from "@/components/ui/skiper-ui/skiper26";

export async function AppHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  return (
    <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-4 md:px-10">
      <Link href="/dashboard" aria-label="TrackIt Campus — dashboard">
        <Logo className="h-8" />
      </Link>
      <nav className="hidden items-center gap-6 text-sm text-muted-foreground sm:flex">
        <Link href="/items" className="hover:text-foreground">
          Search
        </Link>
        <Link href="/assistant" className="hover:text-foreground">
          Assistant
        </Link>
      </nav>
      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-muted-foreground lg:inline">
          {user?.email as string}
        </span>
        <ThemeToggleButton
          variant="circle-blur"
          start="top-right"
          className="size-8 border border-border bg-primary"
        />
        <LogoutButton />
      </div>
    </header>
  );
}
