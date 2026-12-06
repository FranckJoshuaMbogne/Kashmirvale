import { createFileRoute } from "@tanstack/react-router";
import { Toaster } from "sonner";

import { AIPlanner } from "@/components/AIPlanner";
import { Destinations } from "@/components/Destinations";
import { Experiences } from "@/components/Experiences";
import { Footer } from "@/components/Footer";
import { Hero, TrustBar } from "@/components/Hero";
import { About, InstagramStrip, ThemeCards, TopTrips, WhyUs } from "@/components/HomeSections";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { Navbar } from "@/components/Navbar";
import { Packages } from "@/components/Packages";
import { Faq } from "@/components/Faq";
import { QuickEnquiry } from "@/components/QuickEnquiry";
import { Reviews } from "@/components/Reviews";
import { useFeatureFlags } from "@/lib/settings";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KashmirVale — Kashmir Tours, India & International Trips" },
      {
        name: "description",
        content:
          "Kashmir tours planned by locals — houseboats, Gulmarg, Pahalgam — plus trips across India, international holidays and pilgrimages, with an AI trip planner.",
      },
      { property: "og:title", content: "KashmirVale — AI-Powered Kashmir Tours" },
      {
        property: "og:description",
        content:
          "Snow peaks, mirror lakes and tulip valleys — let AI craft your perfect Kashmir journey.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: flags } = useFeatureFlags();
  return (
    <main className="overflow-x-hidden">
      <Navbar />
      <Hero />
      <TrustBar />
      <TopTrips />
      <ThemeCards />
      <Destinations />
      <InstagramStrip />
      {flags.packages && <Packages />}
      <Experiences />
      <WhyUs />
      {flags.ai_planner && <AIPlanner />}
      {flags.reviews && <Reviews />}
      <About />
      <Faq />
      {flags.enquiry_form && <QuickEnquiry />}
      <div className="pt-8">
        <Footer />
      </div>
      <FloatingWhatsApp />
      <Toaster position="top-center" richColors />
    </main>
  );
}
