import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/categories/")({
  head: () => ({
    meta: [{ title: "Категории — Мифы и Легенды" },
      { name: "description", content: "Все категории мифологии: кыргызский фольклор, эпосы, мифические существа, мировая мифология." }],
  }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const { data } = useQuery({
    queryKey: ["all-categories"],
    queryFn: async () => {
      const { data: cats } = await supabase.from("categories").select("*").order("sort_order");
      const { data: counts } = await supabase.from("legends").select("category_id");
      const map = new Map<string, number>();
      counts?.forEach((l) => l.category_id && map.set(l.category_id, (map.get(l.category_id) ?? 0) + 1));
      return (cats ?? []).map((c) => ({ ...c, count: map.get(c.id) ?? 0 }));
    },
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="container mx-auto px-4 py-12 flex-1">
        <h1 className="font-display text-4xl md:text-5xl text-gold-glow">Категории</h1>
        <p className="mt-3 text-muted-foreground">Каждая категория — врата в свой мир.</p>
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.map((c) => (
            <Link key={c.id} to="/categories/$slug" params={{ slug: c.slug }}
              className="group relative overflow-hidden rounded-xl p-8 border border-border/60 bg-card/40 backdrop-blur hover:border-gold/60 hover:shadow-glow transition-all">
              <Sparkles className="h-8 w-8 text-gold mb-4 group-hover:rotate-12 transition" />
              <h2 className="font-display text-2xl group-hover:text-gold transition">{c.name}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{c.description}</p>
              <div className="mt-4 text-xs text-gold">{c.count} {c.count === 1 ? "легенда" : "легенд"}</div>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}