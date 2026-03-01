import { Upload, Sparkles, MessageCircleQuestion, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function EmptyState({ onNewChat }) {
  return (
    <div className="flex-1 flex items-center justify-center p-6 relative overflow-hidden" data-testid="empty-state">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 empty-bg-pattern opacity-40 pointer-events-none" />

      <div className="max-w-lg text-center space-y-10 animate-fade-in-up relative z-10">
        {/* Logo mark */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
          <Eye className="h-8 w-8 text-primary-foreground" />
        </div>

        {/* Text */}
        <div className="space-y-3">
          <h1
            className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-foreground"
            style={{ fontFamily: 'Manrope, sans-serif' }}
            data-testid="hero-title"
          >
            Visual<span className="text-primary">AI</span>
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed md:text-lg max-w-md mx-auto">
            Upload any image and ask questions about it. Powered by advanced vision intelligence.
          </p>
        </div>

        {/* Feature steps */}
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <StepPill step="1" icon={<Upload className="h-3.5 w-3.5" />} label="Upload image" />
          <ChevronDot />
          <StepPill step="2" icon={<MessageCircleQuestion className="h-3.5 w-3.5" />} label="Ask anything" />
          <ChevronDot />
          <StepPill step="3" icon={<Sparkles className="h-3.5 w-3.5" />} label="Get insights" />
        </div>

        {/* CTA */}
        <div className="space-y-3">
          <Button
            size="lg"
            onClick={onNewChat}
            className="rounded-full px-10 h-12 gap-2.5 text-sm font-semibold shadow-lg shadow-primary/15 transition-all duration-300 hover:shadow-xl hover:shadow-primary/20 active:scale-95"
            data-testid="start-new-chat-btn"
          >
            <Upload className="h-4 w-4" />
            Start New Chat
          </Button>
          <p className="text-xs text-muted-foreground/60">
            Supports JPEG, PNG, WebP up to 10MB
          </p>
        </div>
      </div>
    </div>
  );
}

function StepPill({ step, icon, label }) {
  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      data-testid={`step-pill-${step}`}
    >
      <span className="flex items-center justify-center h-5 w-5 rounded-full bg-primary/10 text-primary">
        {icon}
      </span>
      <span className="font-medium text-foreground/80">{label}</span>
    </div>
  );
}

function ChevronDot() {
  return <div className="h-1.5 w-1.5 rounded-full bg-border hidden sm:block" />;
}
