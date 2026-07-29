import Link from "next/link";
import { AnimatedFooter } from "@/components/ui/animated-footer";
import { EyeTracking } from "@/components/ui/eye-tracking";

/**
 * Closing sequence: a plain link bar (AnimatedFooter renders display words and
 * ASCII art only, no navigation), the footer itself, then the eyes as the last
 * beat — literal for a product about looking for things.
 */
export function LandingOutro() {
  return (
    <>
      <div className="border-t border-[#f4f1f2]/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-8 text-sm text-[#f4f1f2]/55 md:flex-row md:items-center md:justify-between md:px-12">
          <nav className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/auth/sign-up" className="hover:text-[#f4f1f2]">
              Get started
            </Link>
            <Link href="/auth/login" className="hover:text-[#f4f1f2]">
              Sign in
            </Link>
            <Link href="/items" className="hover:text-[#f4f1f2]">
              Search reports
            </Link>
            <Link href="/assistant" className="hover:text-[#f4f1f2]">
              Assistant
            </Link>
          </nav>
          <span>Built for the CSJMU Hackathon 2026.</span>
        </div>
      </div>

      <AnimatedFooter
        headingLines={["FINDIT", "CAMPUS"]}
        leftImage="/animated-footer/key.svg"
        rightImage="/animated-footer/magnifier.svg"
        background="#0b0809"
        textColor="#f4f1f2"
        charColor="#7a204a"
        hoverColor="#f075a8"
        hoverCharColor="#0b0809"
        cellSize={16}
        fontSize={14}
        columns={64}
      />

      <div className="flex flex-col items-center gap-4 border-t border-[#f4f1f2]/10 bg-[#0b0809] px-6 py-16">
        <EyeTracking
          eyeSize={84}
          gap={26}
          irisColor="#7a204a"
          irisColorSecondary="#ca5a89"
          pupilColor="#0b0809"
          scleraColor="#f4f1f2"
          variant="realistic"
        />
        <p className="font-heading text-sm tracking-[0.2em] text-[#f4f1f2]/40 uppercase">
          Still looking
        </p>
      </div>
    </>
  );
}
