import { Plus, MessageSquare, Trash2, ImageIcon, Clock, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

function formatRelativeTime(dateStr) {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

const SUBJECT_SHORT = {
  general: "",
  dsa: "DSA",
  mathematics: "Math",
  physics: "Phys",
  chemistry: "Chem",
  biology: "Bio",
  computer_science: "CS",
  english: "Eng",
  history: "Hist",
  economics: "Econ",
};

export default function Sidebar({ sessions, activeSessionId, onSelect, onNewChat, onDelete, loading }) {
  return (
    <div className="flex flex-col h-full" data-testid="sidebar">
      {/* Header */}
      <div className="p-4 pb-3">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center shadow-sm shadow-primary/20">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight leading-none" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="app-title">
              Visual<span className="text-primary">AI</span>
            </h1>
            <p className="text-[10px] text-muted-foreground mt-0.5">Image Intelligence</p>
          </div>
        </div>
        <Button
          onClick={onNewChat}
          className="w-full justify-center gap-2 rounded-xl h-10 font-semibold shadow-sm transition-all duration-200 active:scale-[0.98]"
          data-testid="new-chat-btn"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      <Separator className="mx-4" />

      {/* Session list */}
      <div className="px-4 pt-3 pb-1.5">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3 w-3 text-muted-foreground/60" />
          <p className="text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-widest">History</p>
        </div>
      </div>
      <ScrollArea className="flex-1 px-2">
        <div className="space-y-0.5 p-2" data-testid="session-list">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="p-3 rounded-xl">
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            ))
          ) : sessions.length === 0 ? (
            <div className="text-center py-10" data-testid="no-sessions-msg">
              <div className="mx-auto h-10 w-10 rounded-xl bg-muted flex items-center justify-center mb-3">
                <MessageSquare className="h-5 w-5 text-muted-foreground/50" />
              </div>
              <p className="text-sm text-muted-foreground">No conversations yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Start a new chat above</p>
            </div>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                className={cn(
                  "group flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer session-item",
                  activeSessionId === session.id
                    ? "session-item-active"
                    : "hover:bg-accent/60"
                )}
                onClick={() => onSelect(session.id)}
                data-testid={`session-item-${session.id}`}
              >
                <div className={cn(
                  "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
                  activeSessionId === session.id ? "bg-primary/10" : "bg-muted"
                )}>
                  {session.has_image ? (
                    <ImageIcon className={cn("h-3.5 w-3.5", activeSessionId === session.id ? "text-primary" : "text-muted-foreground/60")} />
                  ) : session.subject && session.subject !== "general" ? (
                    <GraduationCap className={cn("h-3.5 w-3.5", activeSessionId === session.id ? "text-primary" : "text-muted-foreground/60")} />
                  ) : (
                    <MessageSquare className={cn("h-3.5 w-3.5", activeSessionId === session.id ? "text-primary" : "text-muted-foreground/60")} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-[13px] font-medium truncate leading-tight",
                    activeSessionId === session.id ? "text-primary" : "text-foreground/80"
                  )}>{session.title}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    {session.subject && SUBJECT_SHORT[session.subject] && (
                      <span className="text-[9px] font-semibold uppercase bg-primary/8 text-primary/70 px-1.5 py-0.5 rounded">
                        {SUBJECT_SHORT[session.subject]}
                      </span>
                    )}
                    <span className="text-[10px] text-muted-foreground/60 truncate">
                      {session.message_count > 0 && `${session.message_count} msgs`}
                      {session.message_count > 0 && session.updated_at && " · "}
                      {session.updated_at && formatRelativeTime(session.updated_at)}
                    </span>
                  </div>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-destructive/10 hover:text-destructive transition-all duration-200"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(session.id);
                      }}
                      aria-label="Delete session"
                      data-testid={`delete-session-${session.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right">Delete</TooltipContent>
                </Tooltip>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
