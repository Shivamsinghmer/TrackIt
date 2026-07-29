import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Both artworks ship and CSS picks one. Swapping via `useTheme()` instead would
 * render the wrong logo on the server pass and flash on hydration.
 *
 * Only the light variant carries the accessible name; the dark one is marked
 * decorative so screen readers don't announce the brand twice.
 */
export function Logo({ className }: { className?: string }) {
  const dims = { width: 552, height: 452 };
  return (
    <>
      <Image
        {...dims}
        src="/logo-light.png"
        alt="TrackIt Campus"
        priority
        className={cn("w-auto dark:hidden", className)}
      />
      <Image
        {...dims}
        src="/logo-dark.png"
        alt=""
        aria-hidden
        priority
        className={cn("hidden w-auto dark:block", className)}
      />
    </>
  );
}
