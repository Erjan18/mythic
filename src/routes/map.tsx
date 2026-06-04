import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Card } from "@/components/ui/card";
import { MapPin, Sparkles } from "lucide-react";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [{ title: "Карта мифов — Мифы и Легенды" },
      { name: "description", content: "Интерактивная карта мест происхождения легенд и мифов мира." }],
  }),
  component: MapPage,
});

// More recognisable continent silhouettes (equirectangular, viewBox 1000x500)
const CONTINENTS = [
  // North America
  "M90,110 L210,90 L260,130 L255,200 L210,250 L150,260 L110,220 L80,170 Z",
  // Central America
  "M210,260 L255,265 L270,295 L245,310 L220,295 Z",
  // South America
  "M260,310 L320,300 L340,360 L310,440 L270,430 L255,370 Z",
  // Greenland
  "M295,70 L345,60 L355,100 L320,115 L290,95 Z",
  // Europe
  "M470,110 L555,100 L590,135 L555,170 L495,165 L470,140 Z",
  // Africa
  "M490,200 L585,195 L615,265 L585,360 L530,380 L495,330 L480,260 Z",
  // Middle East / Arabia
  "M595,210 L640,210 L655,255 L625,275 L600,250 Z",
  // Asia
  "M590,90 L820,95 L880,165 L830,220 L740,225 L660,205 L600,170 Z",
  // India
  "M680,225 L730,225 L720,290 L695,295 Z",
  // Southeast Asia
  "M780,235 L850,235 L870,285 L830,310 L795,285 Z",
  // Australia
  "M810,340 L900,335 L915,395 L860,415 L815,395 Z",
  // Antarctica strip
  "M40,470 L960,470 L960,495 L40,495 Z",
];

const REGION_LABELS = [
  { name: "С. Америка", x: 17, y: 28 },
  { name: "Ю. Америка", x: 30, y: 72 },
  { name: "Европа", x: 52, y: 25 },
  { name: "Африка", x: 55, y: 58 },
  { name: "Азия", x: 72, y: 28 },
  { name: "Австралия", x: 86, y: 76 },
];

function MapPage() {
  const [active, setActive] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const { data: legends } = useQuery({
    queryKey: ["map-legends"],
    queryFn: async () => {
      const { data } = await supabase
        .from("legends")
        .select("id,slug,title,description,region,latitude,longitude,image_url")
        .not("latitude", "is", null);
      return data ?? [];
    },
  });

  const project = (lat: number, lon: number) => ({
    left: ((lon + 180) / 360) * 100,
    top: ((90 - lat) / 180) * 100,
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="container mx-auto px-4 py-12 flex-1">
        <h1 className="font-display text-4xl md:text-5xl text-gold-glow">Карта мифов</h1>
        <p className="mt-3 text-muted-foreground">
          {legends?.length ?? 0} легенд на карте мира. Наведите на метку, чтобы узнать название.
        </p>

        <Card className="mt-8 relative overflow-hidden border-gold/30 bg-card/40 p-0">
          <div className="relative w-full aspect-[2/1] bg-[radial-gradient(ellipse_at_center,oklch(0.22_0.08_280),oklch(0.13_0.04_265))]">
            {/* Grid (parallels & meridians) */}
            <svg viewBox="0 0 1000 500" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
              <defs>
                <pattern id="grid" width="62.5" height="62.5" patternUnits="userSpaceOnUse">
                  <path d="M 62.5 0 L 0 0 0 62.5" fill="none" stroke="oklch(0.78 0.13 80)" strokeOpacity="0.08" strokeWidth="0.5" />
                </pattern>
                <radialGradient id="continentGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="oklch(0.42 0.07 285)" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="oklch(0.28 0.05 280)" stopOpacity="0.95" />
                </radialGradient>
              </defs>
              <rect width="1000" height="500" fill="url(#grid)" />
              {/* Equator */}
              <line x1="0" y1="250" x2="1000" y2="250" stroke="oklch(0.78 0.13 80)" strokeOpacity="0.18" strokeDasharray="4 4" />
              {/* Prime meridian */}
              <line x1="500" y1="0" x2="500" y2="500" stroke="oklch(0.78 0.13 80)" strokeOpacity="0.18" strokeDasharray="4 4" />

              {/* Continents */}
              {CONTINENTS.map((d, i) => (
                <path key={i} d={d}
                  fill="url(#continentGrad)"
                  stroke="oklch(0.78 0.13 80)" strokeOpacity="0.35" strokeWidth="0.8" />
              ))}
            </svg>

            {/* Region labels */}
            {REGION_LABELS.map((r) => (
              <span key={r.name}
                style={{ left: `${r.x}%`, top: `${r.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-[10px] md:text-xs uppercase tracking-widest text-gold/40 pointer-events-none font-display">
                {r.name}
              </span>
            ))}

            {/* Markers */}
            {legends?.map((l) => {
              const p = project(Number(l.latitude), Number(l.longitude));
              const isActive = active === l.id || hover === l.id;
              return (
                <Link key={l.id} to="/catalog/$slug" params={{ slug: l.slug }}
                  style={{ left: `${p.left}%`, top: `${p.top}%`, zIndex: isActive ? 20 : 10 }}
                  onMouseEnter={() => setHover(l.id)}
                  onMouseLeave={() => setHover(null)}
                  onClick={(e) => { e.preventDefault(); setActive(active === l.id ? null : l.id); }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group">
                  <span className="relative flex h-3 w-3 md:h-4 md:w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-50" />
                    <span className={`relative inline-flex rounded-full h-full w-full border-2 border-background shadow-gold-glow transition-transform ${isActive ? "scale-150 bg-gold" : "bg-gradient-purple-gold"}`} />
                  </span>
                  {isActive && (
                    <div className="absolute left-1/2 -translate-x-1/2 -top-2 -translate-y-full whitespace-nowrap rounded-md bg-background/95 border border-gold/50 px-3 py-1.5 text-xs shadow-glow">
                      <div className="font-display text-gold">{l.title}</div>
                      <div className="text-[10px] text-muted-foreground">{l.region}</div>
                    </div>
                  )}
                </Link>
              );
            })}

            {/* Legend */}
            <div className="absolute bottom-3 right-3 flex items-center gap-2 rounded-md bg-background/70 backdrop-blur px-3 py-1.5 text-xs border border-gold/30">
              <Sparkles className="h-3 w-3 text-gold" /> Место происхождения легенды
            </div>
          </div>
        </Card>

        <h2 className="font-display text-2xl text-gold mt-12 mb-4">Все локации</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {legends?.map((l) => (
            <Card key={l.id}
              onMouseEnter={() => setHover(l.id)}
              onMouseLeave={() => setHover(null)}
              className={`p-4 cursor-pointer transition-all border-border/60 bg-card/60 ${active === l.id || hover === l.id ? "border-gold shadow-glow" : "hover:border-gold/50"}`}
              onClick={() => setActive(l.id)}>
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-gold mt-1 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <Link to="/catalog/$slug" params={{ slug: l.slug }}
                    className="font-display text-foreground hover:text-gold transition block">{l.title}</Link>
                  <div className="text-xs text-muted-foreground">{l.region}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}