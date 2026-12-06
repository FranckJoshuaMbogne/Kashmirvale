import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getPolicy, policies } from "@/lib/policies";
import { absoluteUrl } from "@/lib/seo";

export const Route = createFileRoute("/policies/$slug")({
  loader: ({ params }) => {
    const policy = getPolicy(params.slug);
    if (!policy) throw notFound();
    return { policy };
  },
  head: ({ loaderData, params }) => ({
    meta: [
      { title: `${loaderData?.policy.title ?? "Policy"} | KashmirVale` },
      { name: "description", content: loaderData?.policy.intro ?? "" },
    ],
    links: [{ rel: "canonical", href: absoluteUrl(`/policies/${params.slug}`) }],
  }),
  component: PolicyPage,
});

function PolicyPage() {
  const { policy } = Route.useLoaderData();
  return (
    <main className="bg-background">
      <Navbar />
      <section className="bg-muted pb-10 pt-32">
        <div className="mx-auto max-w-3xl px-5">
          <p className="eyebrow">Policies</p>
          <h1 className="mt-4 text-4xl font-bold sm:text-5xl">{policy.title}</h1>
          <p className="mt-4 text-muted-foreground">{policy.intro}</p>
        </div>
      </section>
      <article className="mx-auto max-w-3xl px-5 py-12">
        {policy.sections.map((s) => (
          <section key={s.h} className="mb-10">
            <h2 className="text-2xl font-bold">{s.h}</h2>
            {s.p.length > 2 ? (
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-muted-foreground">
                {s.p.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : (
              s.p.map((t) => (
                <p key={t} className="mt-3 leading-7 text-muted-foreground">
                  {t}
                </p>
              ))
            )}
          </section>
        ))}
        <nav
          aria-label="Other policies"
          className="mt-12 flex flex-wrap gap-2 border-t border-border pt-6"
        >
          {policies
            .filter((p) => p.slug !== policy.slug)
            .map((p) => (
              <Link key={p.slug} to="/policies/$slug" params={{ slug: p.slug }} className="chip">
                {p.title}
              </Link>
            ))}
        </nav>
      </article>
      <Footer />
    </main>
  );
}
