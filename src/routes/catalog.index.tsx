import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LegendCard, type LegendCardData } from "@/components/legend-card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/catalog/")({
  head: () => ({
    meta: [
      { title: "Каталог легенд — Мифы и Легенды" },
      { name: "description", content: "Просматривайте весь каталог легенд, эпосов и мифов с поиском и фильтрами." },
    ],
  }),
  component: CatalogPage,
});

function CatalogPage() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await supabase.from("categories").select("*").order("sort_order")).data ?? [],
  });

  const { data: legends, isLoading } = useQuery({
    queryKey: ["legends", query, activeCategory],
    queryFn: async () => {
      let q = supabase.from("legends").select("id,slug,title,description,image_url,era,region,views_count,category_id");
      if (activeCategory) q = q.eq("category_id", activeCategory);
      if (query.trim()) q = q.or(`title.ilike.%${query}%,description.ilike.%${query}%,full_text.ilike.%${query}%`);
      const { data } = await q.order("created_at", { ascending: false });
      return (data ?? []) as LegendCardData[];
    },
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="container mx-auto px-4 py-12 flex-1">
        <h1 className="font-display text-4xl md:text-5xl text-gold-glow">Каталог легенд</h1>
        <p className="mt-3 text-muted-foreground">Найдите историю, которая откликнется вашей душе.</p>

        <div className="mt-8 relative max-w-2xl">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по названию, описанию, тексту..."
            className="pl-11 h-12 bg-card/60 border-gold/30 focus-visible:border-gold/70"
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button size="sm" variant={!activeCategory ? "default" : "outline"}
            className={!activeCategory ? "bg-gradient-purple-gold text-background" : "border-border"}
            onClick={() => setActiveCategory(null)}>Все</Button>
          {categories?.map((c) => (
            <Button key={c.id} size="sm"
              variant={activeCategory === c.id ? "default" : "outline"}
              className={activeCategory === c.id ? "bg-gradient-purple-gold text-background" : "border-border"}
              onClick={() => setActiveCategory(c.id)}>
              {c.name}
            </Button>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading && Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[4/3] rounded-lg bg-card/40 animate-pulse" />
          ))}
          {legends?.map((l) => <LegendCard key={l.id} legend={l} />)}
          {legends && legends.length === 0 && (
            <p className="col-span-full text-center text-muted-foreground py-12">Ничего не найдено.</p>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}