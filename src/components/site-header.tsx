import { Link } from "@tanstack/react-router";
import { Sparkles, Menu, User as UserIcon, LogOut, Shield } from "lucide-react";
import { useAuth, useIsAdmin } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet, SheetContent, SheetTrigger, SheetTitle, SheetHeader,
} from "@/components/ui/sheet";
import { useState } from "react";

const navLinks = [
  { to: "/", label: "Главная" },
  { to: "/catalog", label: "Каталог" },
  { to: "/categories", label: "Категории" },
  { to: "/map", label: "Карта" },
  { to: "/popular", label: "Популярное" },
];

export function SiteHeader() {
  const { user } = useAuth();
  const { data: isAdmin } = useIsAdmin(user?.id);
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 backdrop-blur-xl bg-background/70">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 group">
          <Sparkles className="h-6 w-6 text-gold transition-transform group-hover:rotate-12" />
          <span className="font-display text-lg font-semibold text-glow">Мифы&nbsp;и&nbsp;Легенды</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="px-3 py-2 text-sm text-muted-foreground hover:text-gold transition-colors rounded-md"
              activeProps={{ className: "text-gold" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full border border-gold/30">
                  <UserIcon className="h-4 w-4 text-gold" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem asChild><Link to="/favorites">⭐ Избранное</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/profile">Профиль</Link></DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin"><Shield className="h-4 w-4 mr-2 inline" />Админ-панель</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => supabase.auth.signOut()}>
                  <LogOut className="h-4 w-4 mr-2" /> Выйти
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="outline" size="sm" className="border-gold/50 text-gold hover:bg-gold/10">
              <Link to="/auth">Войти</Link>
            </Button>
          )}

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon"><Menu /></Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader><SheetTitle className="font-display text-gold">Меню</SheetTitle></SheetHeader>
              <nav className="mt-6 flex flex-col gap-1">
                {navLinks.map((l) => (
                  <Link key={l.to} to={l.to} onClick={() => setOpen(false)}
                    className="px-3 py-3 rounded-md hover:bg-accent text-foreground"
                    activeProps={{ className: "bg-accent text-gold" }}>
                    {l.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}