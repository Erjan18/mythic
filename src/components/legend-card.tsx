import { Link } from "@tanstack/react-router";
import { MapPin, Eye } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface LegendCardData {
  id: string;
  slug: string;
  title: string;
  description: string;
  image_url: string | null;
  era: string | null;
  region: string | null;
  views_count: number;
}

const FALLBACK = "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80";

export function LegendCard({ legend }: { legend: LegendCardData }) {
  return (
    <Link to="/catalog/$slug" params={{ slug: legend.slug }} className="group block">
      <Card className="overflow-hidden border-border/60 bg-card/60 backdrop-blur-sm transition-all duration-500 hover:border-gold/60 hover:shadow-glow hover:-translate-y-1 h-full flex flex-col p-0">
        <div className="relative aspect-[4/3] overflow-hidden">
          <img
            src={legend.image_url || FALLBACK}
            alt={legend.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-overlay" />
          {legend.era && (
            <Badge className="absolute top-3 right-3 bg-background/70 border-gold/40 text-gold">
              {legend.era}
            </Badge>
          )}
        </div>
        <div className="p-5 flex-1 flex flex-col">
          <h3 className="font-display text-lg text-foreground group-hover:text-gold transition-colors line-clamp-2">
            {legend.title}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground line-clamp-3 flex-1">{legend.description}</p>
          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            {legend.region && (
              <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{legend.region}</span>
            )}
            <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{legend.views_count}</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}