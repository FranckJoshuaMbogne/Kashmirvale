import { ArrowRight, CreditCard, Headphones, MapPin, Play, Sparkles, Wallet } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";

import heroImg from "@/assets/hero-kashmir.jpg";
import { resolveImage } from "@/lib/catalog";
import { whatsappLink } from "@/lib/contact";
import { formatINR } from "@/lib/products";
import { useFeatureFlags } from "@/lib/settings";
import { useContact, useDestinations, useSectionStyles } from "@/lib/site-content";
import { WhatsAppIcon } from "@/components/brand/SectionHeading";

const fadeUp = (delay: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
});

export function Hero() {
  const { data: content } = useSectionStyles();
  const { data: contact } = useContact();
  const { data: flags } = useFeatureFlags();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);
  const wa = whatsappLink(contact);
  const overlay = Math.max(0, Math.min(100, content.hero_overlay_opacity)) / 100;
  const primaryHref = wa ?? (flags.ai_planner ? "#planner" : "#enquiry");

  return (
    <section
      ref={ref}
      id="top"
      className="relative flex min-h-[100svh] items-end overflow-hidden pt-[4.5rem]"
    >
      <motion.div style={{ y }} className="absolute inset-0">
        <HeroMedia
          image={resolveImage(content.hero_image) || heroImg}
          media={content.hero_media}
          video={content.hero_video_url}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(90deg, oklch(0.17 0.07 290 / ${overlay + 0.15}) 0%, oklch(0.17 0.07 290 / ${overlay * 0.6}) 55%, oklch(0.17 0.07 290 / ${overlay * 0.25}) 100%), linear-gradient(0deg, oklch(0.17 0.07 290 / 0.55) 0%, transparent 40%)`,
          }}
        />
      </motion.div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-16 pt-24 sm:px-6 sm:pb-20">
        <motion.p
          {...fadeUp(0.1)}
          className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-white backdrop-blur-md"
        >
          <span className="size-1.5 rounded-full bg-saffron" /> {content.hero_badge}
        </motion.p>

        <motion.h1
          {...fadeUp(0.2)}
          className="mt-6 max-w-4xl text-[2.9rem] font-extrabold leading-[0.98] tracking-[-0.03em] text-white sm:text-7xl lg:text-[5.5rem]"
        >
          {content.hero_title}
          <br />
          <span className="font-[family-name:var(--font-italic)] font-semibold italic tracking-[-0.01em] text-saffron">
            {content.hero_highlight}
          </span>
        </motion.h1>

        <motion.p
          {...fadeUp(0.35)}
          className="mt-6 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg"
        >
          {content.hero_subtitle}
        </motion.p>

        <motion.div {...fadeUp(0.5)} className="mt-9 flex flex-wrap items-center gap-3">
          <a
            href={primaryHref}
            {...(wa ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="btn-whatsapp group px-7 py-3.5 text-base"
          >
            {wa ? <WhatsAppIcon /> : null} Plan My Trip{" "}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </a>
          <a
            href="#destinations"
            className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3.5 font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/10"
          >
            <Play className="size-4 fill-white" /> See destinations
          </a>
          {flags.ai_planner && (
            <a
              href="#planner"
              className="inline-flex items-center gap-2 px-2 py-3.5 text-sm font-semibold text-white/90 underline-offset-4 hover:underline"
            >
              <Sparkles className="size-4 text-saffron" /> Try the AI planner
            </a>
          )}
        </motion.div>

        <motion.div
          {...fadeUp(0.65)}
          className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/80"
        >
          <span className="inline-flex items-center gap-2">
            <MapPin className="size-4 text-saffron" /> Srinagar-based team
          </span>
          <span className="hidden h-4 w-px bg-white/30 sm:block" />
          <span>Houseboats · Gulmarg · Pahalgam</span>
          <span className="hidden h-4 w-px bg-white/30 sm:block" />
          <span>UPI, cards & PayPal</span>
        </motion.div>
      </div>
    </section>
  );
}

/** Four reassurance tiles under the hero, like the reference site's stats strip. */
export function TrustBar() {
  const { data: destinations } = useDestinations();
  const priced = destinations.filter((d) => d.price > 0).map((d) => d.price);
  const from = priced.length ? Math.min(...priced) : 0;
  const items = [
    { icon: Headphones, title: "Local support", sub: "Before & during your trip" },
    {
      icon: Wallet,
      title: "Budget-friendly",
      sub: from ? `Day trips from ${formatINR(from)}` : "Plans for every budget",
    },
    { icon: Sparkles, title: "AI trip planner", sub: "Your itinerary in seconds" },
    { icon: CreditCard, title: "Easy payments", sub: "UPI, cards & PayPal" },
  ];
  return (
    <section aria-label="Why book with us" className="border-y border-border bg-muted">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-8 sm:px-6 lg:grid-cols-4">
        {items.map(({ icon: Icon, title, sub }) => (
          <div key={title} className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-link shadow-soft">
              <Icon className="size-5" />
            </span>
            <span>
              <span className="block font-display text-base font-bold sm:text-lg">{title}</span>
              <span className="block text-sm text-muted-foreground">{sub}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function youTubeId(url: string) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

/** Hero background: photo, or a muted looping video (file or YouTube) with the photo as poster. */
function HeroMedia({ image, media, video }: { image: string; media: string; video: string }) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const img = (
    <img
      src={image}
      alt="Shikara boats drifting across a misty Dal Lake at sunrise in Kashmir"
      width={1920}
      height={1280}
      fetchPriority="high"
      className="size-full object-cover"
    />
  );
  if (media !== "video" || !video || reduced) return img;
  const yt = youTubeId(video);
  if (yt) {
    return (
      <div className="relative size-full overflow-hidden">
        {img}
        <iframe
          title="Background video"
          src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&loop=1&playlist=${yt}&controls=0&showinfo=0&modestbranding=1&playsinline=1&rel=0`}
          allow="autoplay; encrypted-media"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-[177.78vh] min-w-full -translate-x-1/2 -translate-y-1/2"
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>
    );
  }
  return (
    <video
      src={video}
      poster={image}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      className="size-full object-cover"
    />
  );
}
