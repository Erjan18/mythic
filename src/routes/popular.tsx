import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LegendCard, type LegendCardData } from "@/components/legend-card";
import { Star } from "lucide-react";

export const Route = createFileRoute("/popular")({
  head: () => ({
    meta: [{ title: "Популярные легенды — Мифы и Легенды" },
      { name: "description", content: "Самые читаемые легенды и мифы платформы." }],
  }),
  component: PopularPage,
});

function PopularPage() {
  const { data } = useQuery({
    queryKey: ["popular-all"],
    queryFn: async () => {
      const { data } = await supabase.from("legends")
        .select("id,slug,title,description,image_url,era,region,views_count")
        .order("views_count", { ascending: false });
      return (data ?? []) as LegendCardData[];
    },
  });
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="container mx-auto px-4 py-12 flex-1">
        <h1 className="font-display text-4xl md:text-5xl text-gold-glow flex items-center gap-3">
          <Star className="h-9 w-9 text-gold" /> Популярные легенды
        </h1>
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.map((l) => <LegendCard key={l.id} legend={l} />)}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}