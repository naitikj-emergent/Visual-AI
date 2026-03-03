import { Upload, Sparkles, MessageCircleQuestion, BookOpen, Code, Database, Calculator, Atom, FlaskConical, Leaf, Monitor, BookText, Landmark, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

const SUBJECT_ICONS = {
  general: BookOpen,
  dsa: Code,
  dbms: Database,
  mathematics: Calculator,
  physics: Atom,
  chemistry: FlaskConical,
  biology: Leaf,
  computer_science: Monitor,
  english: BookText,
  history: Landmark,
  economics: TrendingUp,
};

export default function EmptyState({ onNewChat, subjects }) {
  return (
    <div className="flex-1 flex items-center justify-center p-6 relative overflow-hidden" data-testid="empty-state">
      <div className="absolute inset-0 empty-bg-pattern opacity-40 pointer-events-none" />

      <div className="max-w-2xl text-center space-y-8 animate-fade-in-up relative z-10">
        {/* Logo */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
          <BookOpen className="h-8 w-8 text-primary-foreground" />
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
          <p className="text-base text-muted-foreground leading-relaxed md:text-lg max-w-lg mx-auto">
            An intelligent academic assistant designed to support learners across all disciplines. Select a subject, ask your question, and receive structured, comprehensive explanations.
          </p>
        </div>

        {/* Steps */}
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <StepPill icon={<BookOpen className="h-3.5 w-3.5" />} label="Select a subject" />
          <Dot />
          <StepPill icon={<MessageCircleQuestion className="h-3.5 w-3.5" />} label="Ask your question" />
          <Dot />
          <StepPill icon={<Sparkles className="h-3.5 w-3.5" />} label="Receive structured guidance" />
        </div>

        {/* Subject grid */}
        {subjects && subjects.length > 0 && (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-muted-foreground/70 uppercase tracking-widest">Choose Your Subject</p>
            <div className="flex flex-wrap justify-center gap-2">
              {subjects.map((sub) => {
                const Icon = SUBJECT_ICONS[sub.id] || BookOpen;
                return (
                  <button
                    key={sub.id}
                    onClick={() => onNewChat(sub.id)}
                    className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-2.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-primary/30 active:scale-95"
                    data-testid={`quick-start-${sub.id}`}
                  >
                    <Icon className="h-3.5 w-3.5 text-primary/70" />
                    <span className="text-xs font-semibold text-foreground/80">{sub.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Note */}
        <p className="text-xs text-muted-foreground/50">
          Supports text-based questions and image uploads (code, diagrams, documents, handwritten notes)
        </p>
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
