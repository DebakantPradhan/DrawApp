import Link from "next/link";
import { Button } from "@repo/ui/button";

export default function LandingPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-background text-center px-4 gap-6">
      <h1 className="text-5xl font-bold text-foreground">DrawApp</h1>
      <p className="text-muted-foreground max-w-md">
        Collaborative whiteboarding, real-time, no friction.
      </p>
      <div className="flex gap-4">
        <Link href="/signin">
          <Button size="lg">Sign in</Button>
        </Link>
        <Link href="/signup">
          <Button size="lg" variant="outline">Sign up</Button>
        </Link>
      </div>
    </main>
  );
}