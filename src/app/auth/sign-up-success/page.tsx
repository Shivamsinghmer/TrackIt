import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function SignUpSuccessPage() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-semibold">Check your email</h1>
        <p className="text-sm text-muted-foreground">
          We&apos;ve sent a confirmation link to your inbox. Click it to
          activate your account, then sign in.
        </p>
      </div>
      <Link
        href="/auth/login"
        className={cn(buttonVariants({ variant: "outline" }), "w-full")}
      >
        Back to sign in
      </Link>
    </div>
  );
}
