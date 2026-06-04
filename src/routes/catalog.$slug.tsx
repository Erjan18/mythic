import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LegendCard, type LegendCardData } from "@/components/legend-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Heart, MapPin, Calendar, Users, Star, Sparkles, Volume2, Play, Pause } from "lucide-react";
import { useAuth } from "@/lib/use-auth";
import { toast } from "sonner";

export const Route = createFileRoute("/catalog/$slug")({
  component: LegendDetail,
});

function LegendDetail() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [comment, setComment] = useState("");
  const [playing, setPlaying] = useState(false);

  const { data: legend, isLoading } = useQuery({
    queryKey: ["legend", slug],
    queryFn: async () => {
      const { data } = await supabase
        .from("legends")
        .select("*, categories(name, slug)")
        .eq("slug", slug)
        .maybeSingle();
      return data;
    },
  });

  const legendId: string | undefined = legend?.id ?? undefined;

  // Increment views + history
  useEffect(() => {
    if (!legendId) return;
    supabase.rpc("increment_legend_views", { legend_uuid: legendId });
    if (user) {
      supabase.from("view_history").insert({ user_id: user.id, legend_id: legendId });
    }
  }, [legendId, user]);

  const { data: comments, refetch: refetchComments } = useQuery({
    queryKey: ["comments", legendId],
    enabled: !!legendId,
    queryFn: async () => {
      const { data } = await supabase
        .from("comments")
        .select("id, body, created_at, user_id, profiles(username, avatar_url)")
        .eq("legend_id", legendId!)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const { data: ratings } = useQuery({
    queryKey: ["ratings", legendId],
    enabled: !!legendId,
    queryFn: async () => {
      const { data } = await supabase.from("ratings").select("rating, user_id").eq("legend_id", legendId!);
      return data ?? [];
    },
  });

  const { data: isFav } = useQuery({
    queryKey: ["fav", legendId, user?.id],
    enabled: !!legendId && !!user?.id,
    queryFn: async () => {
      const { data } = await supabase.from("favorites")
        .select("legend_id").eq("legend_id", legendId!).eq("user_id", user!.id).maybeSingle();
      return !!data;
    },
  });

  const { data: similar } = useQuery({
    queryKey: ["similar", legendId],
    enabled: !!legendId && !!legend?.category_id,
    queryFn: async () => {
      const { data } = await supabase.from("legends")
        .select("id,slug,title,description,image_url,era,region,views_count")
        .eq("category_id", legend!.category_id!)
        .neq("id", legendId!).limit(3);
      return (data ?? []) as LegendCardData[];
    },
  });

  const avgRating = ratings && ratings.length
    ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length : 0;
  const myRating = ratings?.find((r) => r.user_id === user?.id)?.rating ?? 0;

  async function toggleFav() {
    if (!user) return toast.error("Войдите, чтобы добавлять в избранное");
    if (!legendId) return;
    if (isFav) {
      await supabase.from("favorites").delete().eq("legend_id", legendId).eq("user_id", user.id);
      toast.success("Удалено из избранного");
    } else {
      await supabase.from("favorites").insert({ legend_id: legendId, user_id: user.id });
      toast.success("Добавлено в избранное");
    }
    qc.invalidateQueries({ queryKey: ["fav", legendId] });
    qc.invalidateQueries({ queryKey: ["favorites-list"] });
  }

  async function setRating(v: number) {
    if (!user) return toast.error("Войдите, чтобы оценивать");
    if (!legendId) return;
    await supabase.from("ratings").upsert({ legend_id: legendId, user_id: user.id, rating: v });
    qc.invalidateQueries({ queryKey: ["ratings", legendId] });
  }

  async function addComment() {
    if (!user) return toast.error("Войдите, чтобы комментировать");
    if (!legendId) return;
    if (!comment.trim()) return;
    await supabase.from("comments").insert({ legend_id: legendId, user_id: user.id, body: comment.trim() });
    setComment("");
    refetchComments();
  }

  function playTTS() {
    if (!legend) return;
    if (playing) { speechSynthesis.cancel(); setPlaying(false); return; }
    const u = new SpeechSynthesisUtterance(`${legend.title}. ${legend.full_text}`);
    u.lang = "ru-RU"; u.rate = 0.95;
    u.onend = () => setPlaying(false);
    speechSynthesis.speak(u);
    setPlaying(true);
  }

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Sparkles className="h-8 w-8 text-gold animate-pulse" /></div>;
  }
  if (!legend) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="container mx-auto px-4 py-24 text-center flex-1">
          <h1 className="font-display text-3xl text-gold">Легенда не найдена</h1>
          <Button asChild className="mt-6"><Link to="/catalog">← В каталог</Link></Button>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const heroImg = legend.image_url || "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1600&q=80";

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <div className="relative h-[60vh] min-h-[420px] overflow-hidden">
        <img src={heroImg} alt={legend.title} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-overlay" />
        <div className="absolute inset-0 flex items-end">
          <div className="container mx-auto px-4 pb-12">
            {legend.categories && (
              <Badge className="bg-gold/20 text-gold border-gold/40 mb-4">{legend.categories.name}</Badge>
            )}
            <h1 className="font-display text-4xl md:text-6xl text-glow max-w-4xl">{legend.title}</h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-3xl">{legend.description}</p>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-12 grid lg:grid-cols-3 gap-10 flex-1">
        <article className="lg:col-span-2 space-y-8">
          <div className="flex flex-wrap gap-2">
            <Button onClick={toggleFav} variant={isFav ? "default" : "outline"}
              className={isFav ? "bg-gradient-purple-gold text-background" : "border-gold/40"}>
              <Heart className={`h-4 w-4 mr-2 ${isFav ? "fill-current" : ""}`} />
              {isFav ? "В избранном" : "В избранное"}
            </Button>
            <Button onClick={playTTS} variant="outline" className="border-gold/40 text-gold hover:bg-gold/10">
              {playing ? <Pause className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />}
              {playing ? "Стоп" : "Озвучить"}
            </Button>
          </div>

          <Card className="p-6 bg-card/60 border-gold/20">
            <h2 className="font-display text-2xl text-gold mb-4">История</h2>
            <div className="prose prose-invert max-w-none text-foreground/90 leading-relaxed whitespace-pre-line">
              {legend.full_text}
            </div>
          </Card>

          {legend.fun_facts && legend.fun_facts.length > 0 && (
            <Card className="p-6 bg-card/60 border-gold/20">
              <h2 className="font-display text-2xl text-gold mb-4 flex items-center gap-2">
                <Sparkles className="h-5 w-5" /> Интересные факты
              </h2>
              <ul className="space-y-2">
                {legend.fun_facts.map((f: string, i: number) => (
                  <li key={i} className="flex gap-3"><span className="text-gold">✦</span>{f}</li>
                ))}
              </ul>
            </Card>
          )}

          {/* Comments */}
          <Card className="p-6 bg-card/60 border-gold/20">
            <h2 className="font-display text-2xl text-gold mb-4">Комментарии ({comments?.length ?? 0})</h2>
            {user ? (
              <div className="space-y-2 mb-6">
                <Textarea value={comment} onChange={(e) => setComment(e.target.value)}
                  placeholder="Поделитесь мыслями..." className="bg-background/60 border-border" />
                <Button onClick={addComment} className="bg-gradient-purple-gold text-background">Отправить</Button>
              </div>
            ) : (
              <p className="mb-4 text-muted-foreground"><Link to="/auth" className="text-gold underline">Войдите</Link>, чтобы комментировать.</p>
            )}
            <div className="space-y-4">
              {comments?.map((c: any) => (
                <div key={c.id} className="border-l-2 border-gold/30 pl-4">
                  <div className="text-sm font-semibold text-gold">{c.profiles?.username ?? "Гость"}</div>
                  <div className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString("ru-RU")}</div>
                  <p className="mt-1 text-foreground/90">{c.body}</p>
                </div>
              ))}
            </div>
          </Card>
        </article>

        <aside className="space-y-6">
          <Card className="p-6 bg-card/60 border-gold/20 space-y-3">
            <div className="font-display text-xl text-gold">Детали</div>
            {legend.origin && <Info icon={<Sparkles className="h-4 w-4" />} label="Происхождение" value={legend.origin} />}
            {legend.era && <Info icon={<Calendar className="h-4 w-4" />} label="Эпоха" value={legend.era} />}
            {legend.region && <Info icon={<MapPin className="h-4 w-4" />} label="Регион" value={legend.region} />}
          {legend.characters && legend.characters.length > 0 && (
              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2"><Users className="h-4 w-4" />Персонажи</div>
                <div className="flex flex-wrap gap-1">
                  {(legend.characters as string[]).map((c) => (
                    <Badge key={c} variant="outline" className="border-gold/30 text-foreground">{c}</Badge>
                  ))}
                </div>
              </div>
            )}
          </Card>

          <Card className="p-6 bg-card/60 border-gold/20">
            <div className="font-display text-xl text-gold mb-3">Рейтинг</div>
            <div className="flex items-center gap-2 mb-3">
              <Star className="h-6 w-6 text-gold fill-gold" />
              <span className="text-2xl font-display">{avgRating.toFixed(1)}</span>
              <span className="text-sm text-muted-foreground">({ratings?.length ?? 0})</span>
            </div>
            <div className="text-sm text-muted-foreground mb-2">Ваша оценка:</div>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => setRating(n)}
                  className="transition-transform hover:scale-125">
                  <Star className={`h-6 w-6 ${n <= myRating ? "text-gold fill-gold" : "text-muted-foreground"}`} />
                </button>
              ))}
            </div>
          </Card>

          {similar && similar.length > 0 && (
            <Card className="p-6 bg-card/60 border-gold/20">
              <div className="font-display text-xl text-gold mb-3">Похожие легенды</div>
              <div className="space-y-3">
                {similar.map((s) => (
                  <Link key={s.id} to="/catalog/$slug" params={{ slug: s.slug }}
                    className="block group">
                    <div className="text-sm font-semibold group-hover:text-gold">{s.title}</div>
                    <div className="text-xs text-muted-foreground line-clamp-2">{s.description}</div>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </aside>
      </main>
      <SiteFooter />
    </div>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">{icon}{label}</div>
      <div className="ml-6 text-foreground">{value}</div>
    </div>
  );
}