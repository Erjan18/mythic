import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LegendCard, type LegendCardData } from "@/components/legend-card";
import { Heart } from "lucide-react";

export const Route = createFileRoute("/_authenticated/favorites")({
  component: FavoritesPage,
});

function FavoritesPage() {
  const { user } = Route.useRouteContext();
  const { data } = useQuery({
    queryKey: ["favorites-list", user.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("favorites")
        .select("legends(id,slug,title,description,image_url,era,region,views_count)")
        .eq("user_id", user.id);
      return (data?.map((r: any) => r.legends).filter(Boolean) ?? []) as LegendCardData[];
    },
  });
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="container mx-auto px-4 py-12 flex-1">
        <h1 className="font-display text-4xl md:text-5xl text-gold-glow flex items-center gap-3">
          <Heart className="h-9 w-9 text-gold fill-gold" /> Избранное
        </h1>
        {!data?.length ? (
          <p className="mt-10 text-center text-muted-foreground">Пока пусто. Откройте легенду и добавьте её в избранное.</p>
        ) : (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.map((l) => <LegendCard key={l.id} legend={l} />)}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}