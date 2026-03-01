import { User, Bot } from "lucide-react";
import { cn } from "@/lib/utils";

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn("flex gap-3", isUser ? "justify-end" : "justify-start")}
      data-testid={`message-${message.id}`}
    >
      {!isUser && (
        <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 mt-0.5 ring-1 ring-primary/5">
          <Bot className="h-4 w-4 text-primary" />
        </div>
      )}

      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isUser
            ? "bg-primary text-primary-foreground rounded-br-md shadow-sm shadow-primary/10"
            : "bg-card text-foreground rounded-bl-md border border-border/60 shadow-sm"
        )}
        data-testid={`message-bubble-${message.role}`}
      >
        <div className={cn(!isUser && "ai-message-content")}>
          {formatMessage(message.text)}
        </div>
      </div>

      {isUser && (
        <div className="h-8 w-8 rounded-xl bg-foreground/[0.06] flex items-center justify-center shrink-0 mt-0.5 ring-1 ring-foreground/5">
          <User className="h-4 w-4 text-foreground/60" />
        </div>
      )}
    </div>
  );
}

function formatMessage(text) {
  if (!text) return null;

  const lines = text.split("\n");
  return lines.map((line, i) => {
    if (line.startsWith("### ")) {
      return <h3 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h3>;
    }
    if (line.startsWith("## ")) {
      return <h2 key={i} className="font-semibold mt-3 mb-1">{line.slice(3)}</h2>;
    }
    if (line.startsWith("# ")) {
      return <h1 key={i} className="font-bold mt-3 mb-1">{line.slice(2)}</h1>;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      return <li key={i} className="ml-4 list-disc">{formatInlineText(line.slice(2))}</li>;
    }
    if (line.match(/^\d+\.\s/)) {
      return <li key={i} className="ml-4 list-decimal">{formatInlineText(line.replace(/^\d+\.\s/, ""))}</li>;
    }
    if (line.trim() === "") {
      return <div key={i} className="h-2" />;
    }
    return <p key={i}>{formatInlineText(line)}</p>;
  });
}

function formatInlineText(text) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    const codeParts = part.split(/(`.*?`)/g);
    return codeParts.map((cp, j) => {
      if (cp.startsWith("`") && cp.endsWith("`")) {
        return <code key={`${i}-${j}`}>{cp.slice(1, -1)}</code>;
      }
      return cp;
    });
  });
}
