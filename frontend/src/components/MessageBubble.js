import { User, Bot } from "lucide-react";
import { cn } from "@/lib/utils";

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn("flex gap-3 animate-fade-in-up", isUser ? "justify-end" : "justify-start")}
      data-testid={`message-${message.id}`}
    >
      {!isUser && (
        <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
          <Bot className="h-3.5 w-3.5 text-primary" />
        </div>
      )}

      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          isUser
            ? "bg-primary text-primary-foreground rounded-tr-sm"
            : "bg-muted text-foreground rounded-tl-sm border border-border/50"
        )}
        data-testid={`message-bubble-${message.role}`}
      >
        <div className={cn(!isUser && "ai-message-content")}>
          {formatMessage(message.text)}
        </div>
      </div>

      {isUser && (
        <div className="h-7 w-7 rounded-full bg-foreground/10 flex items-center justify-center shrink-0 mt-0.5">
          <User className="h-3.5 w-3.5 text-foreground/70" />
        </div>
      )}
    </div>
  );
}

function formatMessage(text) {
  if (!text) return null;

  // Simple markdown-like formatting
  const lines = text.split("\n");
  return lines.map((line, i) => {
    if (line.startsWith("### ")) {
      return <h3 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h3>;
    }
    if (line.startsWith("## ")) {
      return <h2 key={i} className="font-semibold mt-2 mb-1">{line.slice(3)}</h2>;
    }
    if (line.startsWith("# ")) {
      return <h1 key={i} className="font-bold mt-2 mb-1">{line.slice(2)}</h1>;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      return <li key={i} className="ml-4 list-disc">{formatInlineText(line.slice(2))}</li>;
    }
    if (line.match(/^\d+\.\s/)) {
      return <li key={i} className="ml-4 list-decimal">{formatInlineText(line.replace(/^\d+\.\s/, ""))}</li>;
    }
    if (line.trim() === "") {
      return <br key={i} />;
    }
    return <p key={i}>{formatInlineText(line)}</p>;
  });
}

function formatInlineText(text) {
  // Bold: **text**
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    // Inline code: `code`
    const codeParts = part.split(/(`.*?`)/g);
    return codeParts.map((cp, j) => {
      if (cp.startsWith("`") && cp.endsWith("`")) {
        return <code key={`${i}-${j}`} className="bg-muted px-1 py-0.5 rounded text-xs">{cp.slice(1, -1)}</code>;
      }
      return cp;
    });
  });
}
