import { Plus, MessageSquare, Trash2, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export default function Sidebar({ sessions, activeSessionId, onSelect, onNewChat, onDelete, loading }) {
  return (
    <div className="flex flex-col h-full" data-testid="sidebar">
      {/* Header */}
      <div className="p-4 pb-3">
        <div className="flex items-center gap-2 mb-4">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <Image className="h-4 w-4 text-primary-foreground" />
          </div>
          <h1 className="font-bold text-lg tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="app-title">
            VisualAI
          </h1>
        </div>
        <Button
          onClick={onNewChat}
          className="w-full justify-start gap-2 rounded-lg"
          data-testid="new-chat-btn"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      {/* Session list */}
      <div className="px-4 pb-1">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">History</p>
      </div>
      <ScrollArea className="flex-1 px-2">
        <div className="space-y-1 p-2 stagger-children" data-testid="session-list">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="p-3 rounded-lg">
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            ))
          ) : sessions.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground" data-testid="no-sessions-msg">
              No conversations yet
            </div>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                className={cn(
                  "group flex items-center gap-2 p-2.5 rounded-lg cursor-pointer transition-all duration-200",
                  activeSessionId === session.id
                    ? "bg-primary/10 text-primary"
                    : "hover:bg-accent text-foreground"
                )}
                onClick={() => onSelect(session.id)}
                data-testid={`session-item-${session.id}`}
              >
                <MessageSquare className="h-4 w-4 shrink-0 opacity-60" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{session.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {session.has_image && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                        <Image className="h-2.5 w-2.5" /> img
                      </span>
                    )}
                    <span className="text-[10px] text-muted-foreground">
                      {session.message_count} msgs
                    </span>
                  </div>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 hover:text-destructive transition-all duration-200"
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
                  <TooltipContent>Delete chat</TooltipContent>
                </Tooltip>
              </div>
            ))
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 pt-2 border-t">
        <p className="text-[10px] text-muted-foreground text-center">
          Powered by GPT-4o Vision
        </p>
      </div>
    </div>
  );
}
