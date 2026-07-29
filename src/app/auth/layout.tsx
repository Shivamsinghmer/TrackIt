import { BrandMark, Wordmark } from "@/components/brand-mark";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="flex flex-col justify-between bg-primary px-8 py-10 text-primary-foreground md:w-[42%] md:px-14 md:py-16">
        <div className="flex items-center gap-2">
          <BrandMark className="size-6" />
          <Wordmark className="text-lg font-semibold" />
        </div>
        <div className="mt-10 flex max-w-sm flex-col gap-3 md:mt-0">
          <p className="text-2xl leading-snug font-medium text-balance">
            Lost something on campus? We&apos;ll help you get it back.
          </p>
          <p className="text-sm text-primary-foreground/75">
            Report it, and AI matches it against everything already turned
            in — photo and description both.
          </p>
        </div>
        <p className="hidden text-sm text-primary-foreground/60 md:block">
          CSJMU Hackathon 2026
        </p>
      </aside>
      <main className="flex flex-1 items-center justify-center px-6 py-12 md:px-12">
        {children}
      </main>
    </div>
  );
}
