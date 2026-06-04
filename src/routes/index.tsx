import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LegendCard, type LegendCardData } from "@/components/legend-card";
import { Button } from "@/components/ui/button";
import { Sparkles, BookOpen, Map, Star } from "lucide-react";
import heroImg from "@/assets/hero-mystical.jpg";
import ornament from "@/assets/pattern-ornament.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Мифы и Легенды — Интерактивная платформа фольклора" },
      { name: "description", content: "Откройте мир кыргызских эпосов, мифических существ и легенд народов мира. Карта, аудио, иллюстрации." },
      { property: "og:title", content: "Мифы и Легенды" },
      { property: "og:description", content: "Интерактивная платформа фольклора и мифологии." },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: popular } = useQuery({
    queryKey: ["popular-legends-home"],
    queryFn: async () => {
      const { data } = await supabase
        .from("legends")
        .select("id,slug,title,description,image_url,era,region,views_count")
        .order("views_count", { ascending: false })
        .limit(6);
      return (data ?? []) as LegendCardData[];
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["categories-home"],
    queryFn: async () => {
      const { data } = await supabase.from("categories").select("*").order("sort_order");
      return data ?? [];
    },
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroImg} alt="" className="w-full h-full object-cover opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background/70 to-background" />
        </div>
        <div className="relative container mx-auto px-4 py-24 md:py-36 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold/40 bg-background/40 backdrop-blur text-sm text-gold animate-float">
            <Sparkles className="h-4 w-4" /> Хранилище древней мудрости
          </div>
          <h1 className="mt-6 font-display text-5xl md:text-7xl font-bold text-glow leading-tight">
            Мифы&nbsp;и&nbsp;Легенды
          </h1>
          <p className="mt-6 max-w-2xl mx-auto text-lg text-muted-foreground">
            Погрузитесь в мир кыргызского фольклора, древних эпосов и мифических существ. Слушайте, читайте и исследуйте легенды народов мира.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="bg-gradient-purple-gold text-background hover:opacity-90 shadow-glow font-semibold">
              <Link to="/catalog"><BookOpen className="h-4 w-4 mr-2" />Открыть каталог</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-gold/50 text-gold hover:bg-gold/10">
              <Link to="/map"><Map className="h-4 w-4 mr-2" />Карта мифов</Link>
            </Button>
          </div>
        </div>
        <div className="h-8 bg-cover bg-center opacity-60" style={{ backgroundImage: `url(${ornament})` }} />
      </section>

      {/* Categories */}
      <section className="container mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl md:text-4xl text-gold-glow">Категории</h2>
          <p className="mt-3 text-muted-foreground">Выберите своё направление в мире легенд</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {categories?.map((c) => (
            <Link key={c.id} to="/categories/$slug" params={{ slug: c.slug }}
              className="group p-6 rounded-xl border border-border/60 bg-card/40 backdrop-blur-sm hover:border-gold/50 hover:bg-card/70 hover:shadow-glow transition-all">
              <Sparkles className="h-6 w-6 text-gold mb-3 group-hover:rotate-12 transition-transform" />
              <div className="font-display text-foreground group-hover:text-gold transition-colors">{c.name}</div>
              <div className="mt-1 text-xs text-muted-foreground line-clamp-2">{c.description}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular */}
      <section className="container mx-auto px-4 pb-20">
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-display text-3xl md:text-4xl text-gold-glow flex items-center gap-3">
            <Star className="h-7 w-7 text-gold" /> Популярные легенды
          </h2>
          <Button asChild variant="ghost" className="text-gold hover:bg-gold/10">
            <Link to="/popular">Все →</Link>
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {popular?.map((l) => <LegendCard key={l.id} legend={l} />)}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
