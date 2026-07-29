import Link from "next/link";
import { createClient } from "@/lib/server";
import { Logo } from "@/components/logo";
import { UserMenu } from "@/components/user-menu";
import { ThemeToggleButton } from "@/components/ui/skiper-ui/skiper26";

export async function AppHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = (data?.claims?.email as string) ?? "";

  return (
    <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-4 md:px-10">
      <Link href="/dashboard" aria-label="TrackIt Campus — dashboard">
        <Logo className="h-10" />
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
        <ThemeToggleButton
          variant="circle"
          start="top-right"
          className="size-8 border border-border bg-primary"
        />
        {email && <UserMenu email={email} />}
      </div>
    </header>
  );
}
