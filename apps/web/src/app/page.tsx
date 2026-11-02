import Link from "next/link";
import Explorer from "@/components/explorer";
import { ATTRIBUTION } from "@/lib/site";

export default function Home() {
  return (
    <main className="relative flex-1">
      <h1 className="sr-only">Sand to City: how Dubai grew, seen from space</h1>
      <Explorer />
      <footer className="absolute bottom-1 left-0 right-0 px-4 text-center text-[10px] text-white/70">
        {ATTRIBUTION} ·{" "}
        <Link href="/how-it-works" className="underline">
          How it works
        </Link>
      </footer>
    </main>
  );
}
