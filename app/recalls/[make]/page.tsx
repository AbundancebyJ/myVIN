import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { VinTool } from "@/components/VinTool";
import { clientCatalog, makesIn, modelsIn } from "@/lib/data";
import { makePath, modelPath } from "@/lib/slug";

type Params = { make: string };
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return makesIn().map((m) => ({ make: m.slug }));
}

function load(make: string) {
  const name = makesIn().find((m) => m.slug === make)?.name;
  return name ? { name, models: modelsIn(make) } : null;
}

const yearSpan = (years: { year: number }[]) => {
  const ys = years.map((y) => y.year);
  return `${Math.min(...ys)}–${Math.max(...ys)}`;
};

function faqs(name: string, models: string[]) {
  return [
    {
      q: `How do I check ${name} recalls by VIN?`,
      a: `Enter the 17-character VIN above. The report shows every NHTSA recall campaign for that ${name}'s model and year, plus owner complaints and crash-test ratings. To confirm whether a specific vehicle's recalls were already repaired, also check the VIN at nhtsa.gov/recalls or with a ${name} dealer.`,
    },
    {
      q: `Where is the VIN on a ${name}?`,
      a: `Look through the windshield at the lower driver's-side corner of the dashboard, or on the sticker inside the driver's door jamb. It is also on the title, registration and insurance card.`,
    },
    {
      q: `Which ${name} models can I compare by year?`,
      a: `Year-by-year recall and complaint comparisons are available for the ${name} ${models.join(", ")}. For any other ${name}, enter the VIN for a full report.`,
    },
    {
      q: `Are ${name} recall repairs free?`,
      a: `Generally yes. US law requires manufacturers to remedy safety recalls free of charge at authorized dealers, whoever owns the car now; the free-remedy requirement does not apply to vehicles first sold more than 15 years before the recall.`,
    },
  ];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const d = load((await params).make);
  if (!d) return {};
  return {
    title: `${d.name} Recall Check by VIN or Model`,
    description: `Free ${d.name} recall check: enter a VIN for open NHTSA recall campaigns, owner complaints and crash ratings, or compare recalls by year for the ${d.models.map((m) => m.name).join(", ")}.`,
    alternates: { canonical: makePath(d.name) },
  };
}

export default async function MakeHub({ params }: { params: Promise<Params> }) {
  const d = load((await params).make);
  if (!d) notFound();
  const { name, models } = d;
  const qa = faqs(name, models.map((m) => m.name));
  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Recalls", path: "/recalls/" },
          { name, path: makePath(name) },
        ]}
      />
      <header className="page-head">
        <h1>{name} Recall Check</h1>
        <p className="lede">
          Check any {name} for recalls by VIN, or compare recall campaigns and owner complaints across model years. Free,
          from NHTSA data.
        </p>
      </header>

      <section aria-labelledby="vin-h">
        <h2 id="vin-h" className="sr-only">
          Check a {name} by VIN
        </h2>
        <VinTool catalog={clientCatalog()} compact />
      </section>

      <section className="page-section" aria-labelledby="models-h">
        <h2 id="models-h">{name} recalls by model and year</h2>
        <ul className="link-grid">
          {models.map((m) => (
            <li key={m.slug}>
              <Link href={modelPath(m.make, m.name)}>
                <strong>
                  {name} {m.name}
                </strong>
                <span>
                  {yearSpan(m.years)} · {m.years.length} model years compared
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="page-section" aria-labelledby="make-faq-h">
        <h2 id="make-faq-h">{name} recall check: common questions</h2>
        <dl className="faq">
          {qa.map((f) => (
            <div key={f.q}>
              <dt>{f.q}</dt>
              <dd>{f.a}</dd>
            </div>
          ))}
        </dl>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: qa.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }}
        />
      </section>
    </>
  );
}
