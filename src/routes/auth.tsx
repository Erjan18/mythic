import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Вход — Мифы и Легенды" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { if (data.user) navigate({ to: "/" }); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      if (s) navigate({ to: "/" });
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get("email")), password: String(f.get("password")),
    });
    setLoading(false);
    if (error) toast.error(error.message);
    else toast.success("Добро пожаловать!");
  }

  async function signUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const username = String(f.get("username"));
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: String(f.get("email")),
      password: String(f.get("password")),
      options: { data: { username }, emailRedirectTo: window.location.origin },
    });
    setLoading(false);
    if (error) toast.error(error.message);
    else toast.success("Аккаунт создан! Добро пожаловать!");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-mystic">
      <Card className="w-full max-w-md p-8 bg-card/80 backdrop-blur border-gold/30 shadow-glow">
        <Link to="/" className="flex items-center justify-center gap-2 mb-6">
          <Sparkles className="h-7 w-7 text-gold" />
          <span className="font-display text-2xl text-glow">Мифы и Легенды</span>
        </Link>

        <Tabs defaultValue="signin">
          <TabsList className="grid w-full grid-cols-2 bg-background/40">
            <TabsTrigger value="signin">Войти</TabsTrigger>
            <TabsTrigger value="signup">Регистрация</TabsTrigger>
          </TabsList>

          <TabsContent value="signin">
            <form onSubmit={signIn} className="space-y-4 mt-4">
              <div><Label>Email</Label><Input name="email" type="email" required /></div>
              <div><Label>Пароль</Label><Input name="password" type="password" required minLength={6} /></div>
              <Button disabled={loading} className="w-full bg-gradient-purple-gold text-background font-semibold">
                Войти
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form onSubmit={signUp} className="space-y-4 mt-4">
              <div><Label>Имя пользователя</Label><Input name="username" required minLength={3} maxLength={30} /></div>
              <div><Label>Email</Label><Input name="email" type="email" required /></div>
              <div><Label>Пароль</Label><Input name="password" type="password" required minLength={6} /></div>
              <Button disabled={loading} className="w-full bg-gradient-purple-gold text-background font-semibold">
                Создать аккаунт
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <Link to="/" className="mt-6 block text-center text-sm text-muted-foreground hover:text-gold">← На главную</Link>
      </Card>
    </div>
  );
}