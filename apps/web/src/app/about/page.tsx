import type { Metadata } from "next";
import AboutArticle from "@/components/about-article";

export const metadata: Metadata = {
  title: "About",
  description: "Yurii Aksenov and Arina Borovikova. Why Dubai became Sand to City.",
};

export default function AboutPage() {
  return <AboutArticle />;
}
