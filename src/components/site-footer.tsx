export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 mt-20 py-10 bg-background/40 backdrop-blur-sm">
      <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
        <p className="font-display text-gold">Мифы и Легенды</p>
        <p className="mt-2">Интерактивная платформа о фольклоре и мифологии народов мира.</p>
        <p className="mt-4 text-xs opacity-60">© {new Date().getFullYear()} — Сохраним наследие предков.</p>
      </div>
    </footer>
  );
}