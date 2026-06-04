import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { useIsAdmin } from "@/lib/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Shield, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminPage,
});

function AdminPage() {
  const { user } = Route.useRouteContext();
  const { data: isAdmin, isLoading } = useIsAdmin(user.id);

  if (isLoading) return null;
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="container mx-auto px-4 py-24 flex-1 text-center">
          <Shield className="h-12 w-12 text-destructive mx-auto" />
          <h1 className="font-display text-3xl mt-4">Доступ запрещён</h1>
          <p className="text-muted-foreground mt-2">Эта страница только для администраторов.</p>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="container mx-auto px-4 py-12 flex-1">
        <h1 className="font-display text-4xl text-gold-glow flex items-center gap-3">
          <Shield className="h-8 w-8 text-gold" /> Админ-панель
        </h1>
        <Tabs defaultValue="legends" className="mt-8">
          <TabsList>
            <TabsTrigger value="legends">Легенды</TabsTrigger>
            <TabsTrigger value="new">Добавить</TabsTrigger>
            <TabsTrigger value="comments">Комментарии</TabsTrigger>
            <TabsTrigger value="users">Пользователи</TabsTrigger>
          </TabsList>
          <TabsContent value="legends">
            <LegendsAdmin />
          </TabsContent>
          <TabsContent value="new">
            <NewLegend />
          </TabsContent>
          <TabsContent value="comments">
            <CommentsAdmin />
          </TabsContent>
          <TabsContent value="users">
            <UsersAdmin />
          </TabsContent>
        </Tabs>
      </main>
      <SiteFooter />
    </div>
  );
}

function LegendsAdmin() {
  const qc = useQueryClient();
  const [editId, setEditId] = useState<string | null>(null);
  const { data } = useQuery({
    queryKey: ["admin-legends"],
    queryFn: async () =>
      (await supabase.from("legends").select("id,title,slug,views_count").order("created_at", { ascending: false }))
        .data ?? [],
  });
  async function del(id: string) {
    if (!confirm("Удалить легенду?")) return;
    const { error } = await supabase.from("legends").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Удалено");
      qc.invalidateQueries();
    }
  }
  return (
    <Card className="p-6 bg-card/60 mt-4">
      <div className="space-y-2">
        {data?.map((l) => (
          <div key={l.id} className="flex items-center justify-between border-b border-border/60 py-2">
            <div>
              <div className="font-semibold">{l.title}</div>
              <div className="text-xs text-muted-foreground">
                /{l.slug} · {l.views_count} просмотров
              </div>
            </div>
            <div className="flex gap-1">
              <Button onClick={() => setEditId(l.id)} variant="ghost" size="icon" className="text-gold">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button onClick={() => del(l.id)} variant="ghost" size="icon" className="text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      {editId && <EditLegendDialog id={editId} onClose={() => setEditId(null)} />}
    </Card>
  );
}

function EditLegendDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { data: legend, isLoading } = useQuery({
    queryKey: ["edit-legend", id],
    queryFn: async () => (await supabase.from("legends").select("*").eq("id", id).maybeSingle()).data,
  });
  const { data: cats } = useQuery({
    queryKey: ["cats"],
    queryFn: async () => (await supabase.from("categories").select("*").order("sort_order")).data ?? [],
  });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    let image_url = String(f.get("image_url") || "") || legend?.image_url || null;
    const file = f.get("image_file") as File | null;
    if (file && file.size) {
      const path = `${Date.now()}-${file.name.replace(/\s/g, "_")}`;
      const { error: upErr } = await supabase.storage.from("legend-media").upload(path, file);
      if (upErr) {
        toast.error(upErr.message);
        setBusy(false);
        return;
      }
      const { data: signed } = await supabase.storage
        .from("legend-media")
        .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      image_url = signed?.signedUrl ?? null;
    }
    const payload = {
      title: String(f.get("title")),
      slug: String(f.get("slug")).toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      description: String(f.get("description")),
      full_text: String(f.get("full_text")),
      origin: String(f.get("origin") || "") || null,
      era: String(f.get("era") || "") || null,
      region: String(f.get("region") || "") || null,
      category_id: String(f.get("category_id") || "") || null,
      image_url,
      characters: String(f.get("characters") || "").split(",").map((s) => s.trim()).filter(Boolean),
      fun_facts: String(f.get("fun_facts") || "").split("\n").map((s) => s.trim()).filter(Boolean),
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from("legends").update(payload).eq("id", id);
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Сохранено");
      qc.invalidateQueries();
      onClose();
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-gold">Редактировать легенду</DialogTitle>
        </DialogHeader>
        {isLoading || !legend ? (
          <div className="py-12 text-center text-muted-foreground">Загрузка...</div>
        ) : (
          <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Название</Label>
              <Input name="title" required defaultValue={legend.title} />
            </div>
            <div>
              <Label>Slug</Label>
              <Input name="slug" required defaultValue={legend.slug} />
            </div>
            <div className="md:col-span-2">
              <Label>Короткое описание</Label>
              <Textarea name="description" required rows={2} defaultValue={legend.description} />
            </div>
            <div className="md:col-span-2">
              <Label>Полный текст</Label>
              <Textarea name="full_text" required rows={6} defaultValue={legend.full_text} />
            </div>
            <div>
              <Label>Происхождение</Label>
              <Input name="origin" defaultValue={legend.origin ?? ""} />
            </div>
            <div>
              <Label>Эпоха</Label>
              <Input name="era" defaultValue={legend.era ?? ""} />
            </div>
            <div>
              <Label>Регион</Label>
              <Input name="region" defaultValue={legend.region ?? ""} />
            </div>
            <div>
              <Label>Категория</Label>
              <select name="category_id" defaultValue={legend.category_id ?? ""}
                className="w-full h-9 rounded-md bg-input border border-border px-3 text-sm">
                <option value="">—</option>
                {cats?.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
              </select>
            </div>
            <div>
              <Label>Персонажи (через запятую)</Label>
              <Input name="characters" defaultValue={(legend.characters ?? []).join(", ")} />
            </div>
            <div>
              <Label>URL изображения</Label>
              <Input name="image_url" defaultValue={legend.image_url ?? ""} />
            </div>
            <div>
              <Label>или Загрузить новый файл</Label>
              <Input name="image_file" type="file" accept="image/*" />
            </div>
            <div className="md:col-span-2">
              <Label>Интересные факты (каждый с новой строки)</Label>
              <Textarea name="fun_facts" rows={3} defaultValue={(legend.fun_facts ?? []).join("\n")} />
            </div>
            <DialogFooter className="md:col-span-2">
              <Button type="button" variant="outline" onClick={onClose}>Отмена</Button>
              <Button disabled={busy} type="submit" className="bg-gradient-purple-gold text-background">
                Сохранить
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function NewLegend() {
  const qc = useQueryClient();
  const { data: cats } = useQuery({
    queryKey: ["cats"],
    queryFn: async () => (await supabase.from("categories").select("*").order("sort_order")).data ?? [],
  });
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);

    let image_url = String(f.get("image_url") || "") || null;
    const file = f.get("image_file") as File | null;
    if (file && file.size) {
      const path = `${Date.now()}-${file.name.replace(/\s/g, "_")}`;
      const { error: upErr } = await supabase.storage.from("legend-media").upload(path, file);
      if (upErr) {
        toast.error(upErr.message);
        setBusy(false);
        return;
      }
      const { data: signed } = await supabase.storage
        .from("legend-media")
        .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      image_url = signed?.signedUrl ?? null;
    }

    const payload = {
      title: String(f.get("title")),
      slug: String(f.get("slug"))
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "-"),
      description: String(f.get("description")),
      full_text: String(f.get("full_text")),
      origin: String(f.get("origin") || "") || null,
      era: String(f.get("era") || "") || null,
      region: String(f.get("region") || "") || null,
      category_id: String(f.get("category_id") || "") || null,
      image_url,
      characters: String(f.get("characters") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      fun_facts: String(f.get("fun_facts") || "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const { error } = await supabase.from("legends").insert(payload);
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Создано");
      qc.invalidateQueries();
      (e.target as HTMLFormElement).reset();
    }
  }

  return (
    <Card className="p-6 bg-card/60 mt-4">
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
        <div>
          <Label>Название</Label>
          <Input name="title" required />
        </div>
        <div>
          <Label>Slug (URL)</Label>
          <Input name="slug" required placeholder="manas" />
        </div>
        <div className="md:col-span-2">
          <Label>Короткое описание</Label>
          <Textarea name="description" required rows={2} />
        </div>
        <div className="md:col-span-2">
          <Label>Полный текст</Label>
          <Textarea name="full_text" required rows={6} />
        </div>
        <div>
          <Label>Происхождение</Label>
          <Input name="origin" />
        </div>
        <div>
          <Label>Эпоха</Label>
          <Input name="era" />
        </div>
        <div>
          <Label>Регион</Label>
          <Input name="region" />
        </div>
        <div>
          <Label>Категория</Label>
          <select name="category_id" className="w-full h-9 rounded-md bg-input border border-border px-3 text-sm">
            <option value="">—</option>
            {cats?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label>Персонажи (через запятую)</Label>
          <Input name="characters" />
        </div>
        <div>
          <Label>URL изображения</Label>
          <Input name="image_url" placeholder="https://..." />
        </div>
        <div>
          <Label>или Загрузить файл</Label>
          <Input name="image_file" type="file" accept="image/*" />
        </div>
        <div className="md:col-span-2">
          <Label>Интересные факты (каждый с новой строки)</Label>
          <Textarea name="fun_facts" rows={3} />
        </div>
        <Button disabled={busy} className="md:col-span-2 bg-gradient-purple-gold text-background">
          Создать легенду
        </Button>
      </form>
    </Card>
  );
}

function CommentsAdmin() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-comments"],
    queryFn: async () =>
      (
        await supabase
          .from("comments")
          .select("id, body, created_at, profiles(username), legends(title, slug)")
          .order("created_at", { ascending: false })
          .limit(50)
      ).data ?? [],
  });
  async function del(id: string) {
    await supabase.from("comments").delete().eq("id", id);
    qc.invalidateQueries();
  }
  return (
    <Card className="p-6 bg-card/60 mt-4 space-y-3">
      {data?.map((c: any) => (
        <div key={c.id} className="border-b border-border/60 pb-2 flex justify-between">
          <div>
            <div className="text-sm">
              <span className="text-gold">{c.profiles?.username}</span> on <em>{c.legends?.title}</em>
            </div>
            <p className="text-sm text-foreground/80">{c.body}</p>
          </div>
          <Button onClick={() => del(c.id)} variant="ghost" size="icon" className="text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
    </Card>
  );
}

function UsersAdmin() {
  const { data } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () =>
      (await supabase.from("profiles").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  return (
    <Card className="p-6 bg-card/60 mt-4">
      <p className="text-sm text-muted-foreground mb-4">
        Чтобы назначить роль admin, добавьте запись в таблицу user_roles в Lovable Cloud.
      </p>
      <div className="space-y-2">
        {data?.map((p) => (
          <div key={p.id} className="flex items-center justify-between border-b border-border/60 py-2">
            <span className="text-gold">{p.username}</span>
            <span className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString("ru-RU")}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
