import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock } from "lucide-react";

export const Route = createFileRoute("/_authenticated/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useQuery({
    queryKey: ["profile", user.id],
    queryFn: async () => (await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle()).data,
  });
  const { data: history } = useQuery({
    queryKey: ["history", user.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("view_history")
        .select("viewed_at, legends(slug, title, image_url)")
        .eq("user_id", user.id)
        .order("viewed_at", { ascending: false })
        .limit(20);
      return data ?? [];
    },
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="container mx-auto px-4 py-12 flex-1 max-w-3xl">
        <Card className="p-8 bg-card/60 border-gold/30">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded-full bg-gradient-purple-gold flex items-center justify-center font-display text-3xl text-background shadow-glow">
              {profile?.username?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div>
              <h1 className="font-display text-3xl text-gold-glow">{profile?.username}</h1>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <Button onClick={() => supabase.auth.signOut()} variant="outline" className="mt-6 border-destructive/50 text-destructive">
            Выйти из аккаунта
          </Button>
        </Card>

        <Card className="p-8 mt-8 bg-card/60 border-gold/30">
          <h2 className="font-display text-2xl text-gold mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5" /> История просмотров
          </h2>
          {!history?.length ? <p className="text-muted-foreground">История пуста.</p> : (
            <ul className="space-y-3">
              {history.map((h: any, i) => h.legends && (
                <li key={i} className="flex items-center gap-3 group">
                  <img src={h.legends.image_url || "https://images.unsplash.com/photo-1518770660439-4636190af475?w=100"}
                    alt="" className="h-12 w-12 rounded object-cover" />
                  <Link to="/catalog/$slug" params={{ slug: h.legends.slug }}
                    className="flex-1 group-hover:text-gold transition">{h.legends.title}</Link>
                  <span className="text-xs text-muted-foreground">{new Date(h.viewed_at).toLocaleDateString("ru-RU")}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}