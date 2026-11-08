import type { Metadata } from "next";
import HowArticle from "@/components/how-article";

export const metadata: Metadata = {
  title: "How it works",
  description: "Coverage, resolution and what Sand to City can show across the UAE.",
};

export default function HowItWorks() {
  return <HowArticle />;
}
