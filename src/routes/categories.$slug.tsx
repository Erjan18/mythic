import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LegendCard, type LegendCardData } from "@/components/legend-card";

export const Route = createFileRoute("/categories/$slug")({
  component: CategoryPage,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { data } = useQuery({
    queryKey: ["category", slug],
    queryFn: async () => {
      const { data: cat } = await supabase.from("categories").select("*").eq("slug", slug).maybeSingle();
      if (!cat) return null;
      const { data: legends } = await supabase
        .from("legends")
        .select("id,slug,title,description,image_url,era,region,views_count")
        .eq("category_id", cat.id)
        .order("created_at", { ascending: false });
      return { cat, legends: (legends ?? []) as LegendCardData[] };
    },
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="container mx-auto px-4 py-12 flex-1">
        {data && (
          <>
            <Link to="/categories" className="text-sm text-gold hover:underline">← Все категории</Link>
            <h1 className="font-display text-4xl md:text-5xl text-gold-glow mt-4">{data.cat.name}</h1>
            <p className="mt-3 text-muted-foreground max-w-2xl">{data.cat.description}</p>
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.legends.map((l) => <LegendCard key={l.id} legend={l} />)}
              {data.legends.length === 0 && (
                <p className="col-span-full text-muted-foreground py-12 text-center">В этой категории пока нет легенд.</p>
              )}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}