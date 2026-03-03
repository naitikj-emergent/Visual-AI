import { Upload, Sparkles, MessageCircleQuestion, Eye, BookOpen, Database, Code } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function EmptyState({ onNewChat, subjects }) {
  const subjectIcons = {
    dsa: <Code className="h-5 w-5" />,
    dbms: <Database className="h-5 w-5" />,
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 relative overflow-hidden" data-testid="empty-state">
      <div className="absolute inset-0 empty-bg-pattern opacity-40 pointer-events-none" />

      <div className="max-w-xl text-center space-y-10 animate-fade-in-up relative z-10">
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
          <p className="text-base text-muted-foreground leading-relaxed md:text-lg max-w-md mx-auto">
            Your AI tutor for <strong className="text-foreground">DSA</strong> and <strong className="text-foreground">DBMS</strong>. Ask questions, upload code or diagrams, and get structured explanations.
          </p>
        </div>

        {/* Steps */}
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <StepPill icon={<BookOpen className="h-3.5 w-3.5" />} label="Pick DSA or DBMS" />
          <Dot />
          <StepPill icon={<MessageCircleQuestion className="h-3.5 w-3.5" />} label="Ask a question" />
          <Dot />
          <StepPill icon={<Sparkles className="h-3.5 w-3.5" />} label="Get structured answer" />
        </div>

        {/* Subject cards */}
        {subjects && subjects.length > 0 && (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-muted-foreground/70 uppercase tracking-widest">Choose your subject</p>
            <div className="flex justify-center gap-4 flex-wrap">
              {subjects.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => onNewChat(sub.id)}
                  className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-border bg-card px-8 py-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-primary/40 active:scale-95 min-w-[160px]"
                  data-testid={`quick-start-${sub.id}`}
                >
                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    {subjectIcons[sub.id] || <BookOpen className="h-5 w-5" />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">{sub.name}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{sub.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Supported formats note */}
        <p className="text-xs text-muted-foreground/50">
          Supports text questions + image uploads (code screenshots, diagrams, flowcharts)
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
