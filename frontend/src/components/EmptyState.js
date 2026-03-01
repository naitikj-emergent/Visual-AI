import { Upload, Image, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function EmptyState({ onNewChat }) {
  return (
    <div className="flex-1 flex items-center justify-center p-6" data-testid="empty-state">
      <div className="max-w-md text-center space-y-8 animate-fade-in-up">
        {/* Hero icon */}
        <div className="mx-auto w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Image className="h-10 w-10 text-primary" />
        </div>

        {/* Text */}
        <div className="space-y-3">
          <h1
            className="text-4xl font-bold tracking-tight sm:text-5xl"
            style={{ fontFamily: 'Manrope, sans-serif' }}
            data-testid="hero-title"
          >
            VisualAI
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed md:text-lg max-w-sm mx-auto">
            Upload any image and ask questions about it. Powered by advanced vision AI.
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          <FeatureCard
            icon={<Upload className="h-4 w-4" />}
            title="Upload"
            desc="Drag & drop or click to upload"
          />
          <FeatureCard
            icon={<span className="text-sm font-bold">?</span>}
            title="Ask"
            desc="Type any question"
          />
          <FeatureCard
            icon={<ArrowRight className="h-4 w-4" />}
            title="Discover"
            desc="Get detailed AI insights"
          />
        </div>

        {/* CTA */}
        <Button
          size="lg"
          onClick={onNewChat}
          className="rounded-full px-8 gap-2 transition-all duration-200 active:scale-95"
          data-testid="start-new-chat-btn"
        >
          <Upload className="h-4 w-4" />
          Start New Chat
        </Button>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }) {
  return (
    <div className="rounded-lg border bg-card p-3 space-y-1.5" data-testid={`feature-card-${title.toLowerCase()}`}>
      <div className="h-8 w-8 rounded-md bg-muted flex items-center justify-center text-muted-foreground">
        {icon}
      </div>
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-muted-foreground">{desc}</p>
    </div>
  );
}
