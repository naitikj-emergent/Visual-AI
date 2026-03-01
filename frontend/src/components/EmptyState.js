import { Upload, Sparkles, MessageCircleQuestion, Eye, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function EmptyState({ onNewChat, subjects }) {
  return (
    <div className="flex-1 flex items-center justify-center p-6 relative overflow-hidden" data-testid="empty-state">
      <div className="absolute inset-0 empty-bg-pattern opacity-40 pointer-events-none" />

      <div className="max-w-xl text-center space-y-10 animate-fade-in-up relative z-10">
        {/* Logo */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
          <Eye className="h-8 w-8 text-primary-foreground" />
        </div>

        {/* Title */}
        <div className="space-y-3">
          <h1
            className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-foreground"
            style={{ fontFamily: 'Manrope, sans-serif' }}
            data-testid="hero-title"
          >
            Visual<span className="text-primary">AI</span>
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed md:text-lg max-w-md mx-auto">
            Ask questions with or without an image. Pick a subject for expert answers.
          </p>
        </div>

        {/* Steps */}
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <StepPill icon={<GraduationCap className="h-3.5 w-3.5" />} label="Pick subject" />
          <Dot />
          <StepPill icon={<MessageCircleQuestion className="h-3.5 w-3.5" />} label="Ask anything" />
          <Dot />
          <StepPill icon={<Sparkles className="h-3.5 w-3.5" />} label="Get insights" />
        </div>

        {/* Subject quick-start grid */}
        {subjects && subjects.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground/70 uppercase tracking-widest">Quick Start by Subject</p>
            <div className="flex flex-wrap justify-center gap-2">
              {subjects.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => onNewChat(sub.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3.5 py-2 text-xs font-medium text-foreground/80 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-primary/30 hover:text-primary active:scale-95"
                  data-testid={`quick-start-${sub.id}`}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* CTA */}
        <div>
          <Button
            size="lg"
            onClick={() => onNewChat("general")}
            className="rounded-full px-10 h-12 gap-2.5 text-sm font-semibold shadow-lg shadow-primary/15 transition-all duration-300 hover:shadow-xl hover:shadow-primary/20 active:scale-95"
            data-testid="start-new-chat-btn"
          >
            <Upload className="h-4 w-4" />
            Start General Chat
          </Button>
        </div>
      </div>
    </div>
  );
}

function StepPill({ icon, label }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm shadow-sm">
      <span className="flex items-center justify-center h-5 w-5 rounded-full bg-primary/10 text-primary">{icon}</span>
      <span className="font-medium text-foreground/80">{label}</span>
    </div>
  );
}

function Dot() {
  return <div className="h-1.5 w-1.5 rounded-full bg-border hidden sm:block" />;
}
