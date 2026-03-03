import { useState, useRef, useEffect } from "react";
import axios from "axios";
import { Send, Loader2, ImageIcon, ZoomIn, RefreshCw, Upload, BookOpen, ChevronDown, Code, Database, Calculator, Atom, FlaskConical, Leaf, Monitor, BookText, Landmark, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import ImageUpload from "@/components/ImageUpload";
import MessageBubble from "@/components/MessageBubble";
import ImageLightbox from "@/components/ImageLightbox";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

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

const SUBJECT_PLACEHOLDERS = {
  general: "Ask any academic question...",
  dsa: "e.g. Explain binary search tree insertion...",
  dbms: "e.g. What is normalization in databases?...",
  mathematics: "e.g. Solve this integral step by step...",
  physics: "e.g. Explain Newton's second law...",
  chemistry: "e.g. What is an SN2 reaction mechanism?...",
  biology: "e.g. Explain the process of mitosis...",
  computer_science: "e.g. Explain OOP principles...",
  english: "e.g. Analyze the theme of this passage...",
  history: "e.g. What caused World War I?...",
  economics: "e.g. Explain supply and demand curves...",
};

export default function ChatInterface({ session, subjects, onRefresh, onUpdateSubject }) {
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [session?.messages]);

  useEffect(() => {
    setShowUpload(false);
    // Auto-focus input for immediate typing
    setTimeout(() => inputRef.current?.focus(), 300);
  }, [session?.id]);

  const handleImageUpload = async (base64, mime) => {
    try {
      await axios.post(`${API}/sessions/${session.id}/image`, {
        image_base64: base64,
        image_mime: mime,
      });
      toast.success("Image uploaded");
      setShowUpload(false);
      await onRefresh();
    } catch (err) {
      toast.error("Failed to upload image");
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim() || sending) return;

    const q = question.trim();
    setQuestion("");
    setSending(true);

    try {
      await axios.post(`${API}/sessions/${session.id}/ask`, { text: q });
      await onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to get response");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const hasImage = !!session.image_base64;
  const messages = session.messages || [];
  const imageSrc = hasImage ? `data:${session.image_mime || 'image/jpeg'};base64,${session.image_base64}` : null;
  const currentSubject = subjects.find(s => s.id === session.subject) || { id: "general", name: "General" };
  const SubjectIcon = SUBJECT_ICONS[currentSubject.id] || BookOpen;

  return (
    <div className="flex flex-col h-full overflow-hidden" data-testid="chat-interface">
      {/* Top bar */}
      <div className="border-b bg-background/90 backdrop-blur-sm px-4 py-2 flex items-center gap-3" data-testid="chat-top-bar">
        {/* Subject selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 gap-1.5 rounded-lg text-xs font-semibold" data-testid="subject-selector-btn">
              <SubjectIcon className="h-3.5 w-3.5" />
              {currentSubject.name}
              <ChevronDown className="h-3 w-3 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56 max-h-80 overflow-y-auto" data-testid="subject-dropdown">
            {subjects.map((sub) => {
              const Icon = SUBJECT_ICONS[sub.id] || BookOpen;
              const isActive = sub.active !== false;
              return (
                <DropdownMenuItem
                  key={sub.id}
                  onClick={() => isActive && onUpdateSubject(session.id, sub.id)}
                  disabled={!isActive}
                  className={`${session.subject === sub.id ? "bg-primary/5 font-medium" : ""} ${!isActive ? "opacity-50 cursor-not-allowed" : ""}`}
                  data-testid={`subject-option-${sub.id}`}
                >
                  <div className="flex items-center gap-2.5 w-full">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{sub.name}</p>
                      <p className="text-[10px] text-muted-foreground">{sub.desc}</p>
                    </div>
                    {!isActive && <span className="text-[9px] text-muted-foreground/50 font-medium">Soon</span>}
                  </div>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="flex-1" />

        {/* Image controls */}
        {hasImage && !showUpload && (
          <div className="flex items-center gap-1.5 animate-fade-in">
            <div
              className="h-8 w-11 rounded-md overflow-hidden border bg-muted/50 cursor-pointer transition-all duration-200 hover:ring-2 hover:ring-primary/30"
              onClick={() => setLightboxOpen(true)}
              data-testid="image-bar-thumbnail"
            >
              <img src={imageSrc} alt="Uploaded" className="h-full w-full object-cover" />
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setLightboxOpen(true)} data-testid="zoom-image-btn">
                  <ZoomIn className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Zoom</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowUpload(true)} data-testid="replace-image-btn">
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Replace image</TooltipContent>
            </Tooltip>
          </div>
        )}

        {!hasImage && !showUpload && (
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 rounded-lg text-xs"
            onClick={() => setShowUpload(true)}
            data-testid="attach-image-btn"
          >
            <Upload className="h-3.5 w-3.5" />
            Attach Image
          </Button>
        )}
      </div>

      {/* Chat area */}
      <ScrollArea className="flex-1">
        <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-5">
          {/* Upload area */}
          {showUpload && (
            <div className="animate-fade-in-up space-y-2" data-testid="image-section">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{hasImage ? "Replace image" : "Attach an image (optional)"}</p>
                <button
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setShowUpload(false)}
                  data-testid="cancel-upload-btn"
                >
                  Cancel
                </button>
              </div>
              <ImageUpload onUpload={handleImageUpload} />
            </div>
          )}

          {/* Welcome prompt when no messages */}
          {messages.length === 0 && !showUpload && (
            <div className="text-center py-12 animate-fade-in-up" data-testid="ask-prompt">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <SubjectIcon className="h-7 w-7 text-primary" />
              </div>
              <p className="text-base font-semibold text-foreground mb-1">
                {currentSubject.name} Tutor
              </p>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                Type your question below to begin. You may also attach an image for visual analysis.
              </p>
            </div>
          )}

          {/* Messages */}
          {messages.length > 0 && (
            <div className="space-y-5" data-testid="messages-container">
              {messages.map((msg, idx) => (
                <div key={msg.id} className="animate-fade-in-up" style={{ animationDelay: `${Math.min(idx * 0.04, 0.32)}s` }}>
                  <MessageBubble message={msg} />
                </div>
              ))}
              {sending && (
                <div className="flex items-start gap-3 animate-fade-in-up" data-testid="typing-indicator">
                  <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 ring-1 ring-primary/5">
                    <SubjectIcon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="bg-card rounded-2xl rounded-bl-md px-4 py-3 border border-border/60 shadow-sm">
                    <div className="flex items-center gap-1.5">
                      <div className="typing-dot h-2 w-2 rounded-full bg-primary/50" />
                      <div className="typing-dot h-2 w-2 rounded-full bg-primary/50" />
                      <div className="typing-dot h-2 w-2 rounded-full bg-primary/50" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input area — always enabled for direct typing */}
      <div className="border-t bg-background p-3 md:p-4" data-testid="input-area">
        <form onSubmit={handleAsk} className="max-w-3xl mx-auto" data-testid="ask-form">
          <div className="flex items-center gap-2 rounded-xl border bg-background px-3 transition-all duration-200 input-glow focus-within:border-primary/40">
            {!hasImage && !showUpload && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => setShowUpload(true)}
                    className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                    data-testid="inline-upload-btn"
                  >
                    <Upload className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Attach image (optional)</TooltipContent>
              </Tooltip>
            )}
            <input
              ref={inputRef}
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={SUBJECT_PLACEHOLDERS[currentSubject.id] || "Type your question..."}
              disabled={sending}
              className="flex-1 h-12 bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              data-testid="question-input"
              autoFocus
            />
            <Button
              type="submit"
              size="icon"
              disabled={!question.trim() || sending}
              className="h-9 w-9 rounded-lg shrink-0 transition-all duration-200 active:scale-90"
              data-testid="send-btn"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </form>
      </div>

      {/* Lightbox */}
      {hasImage && (
        <ImageLightbox
          open={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
          imageSrc={imageSrc}
        />
      )}
    </div>
  );
}
