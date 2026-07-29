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
  // Intrinsic size of the trimmed artwork. The source PNGs shipped with ~66%
  // vertical transparent padding, which made the mark look tiny at any height;
  // they've been cropped to their content box (originals kept as *.orig.png).
  const dims = { width: 481, height: 153 };
  return (
    <>
      <Image
        {...dims}
        src="/trackit-logo-light.png"
        alt="TrackIt Campus"
        priority
        className={cn("h-9 w-auto dark:hidden", className)}
      />
      <Image
        {...dims}
        src="/trackit-logo-dark.png"
        alt=""
        aria-hidden
        priority
        className={cn("hidden h-9 w-auto dark:block", className)}
      />
    </>
  );
}
