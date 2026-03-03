import { useState, useRef, useEffect } from "react";
import axios from "axios";
import { Send, Loader2, ZoomIn, X, Upload, BookOpen, ChevronDown, Code, Database, Brain, Cpu, Wifi } from "lucide-react";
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
import MessageBubble from "@/components/MessageBubble";
import ImageLightbox from "@/components/ImageLightbox";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const SUBJECT_ICONS = {
  general: BookOpen, dsa: Code, dbms: Database, ml: Brain, os: Cpu, cn: Wifi,
};

const SUBJECT_PLACEHOLDERS = {
  general: "Ask any academic question...",
  dsa: "e.g. Explain binary search tree insertion...",
  dbms: "e.g. What is normalization in databases?...",
};

const MAX_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function ChatInterface({ session, subjects, onRefresh, onUpdateSubject }) {
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showDropZone, setShowDropZone] = useState(false);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => { scrollToBottom(); }, [session?.messages]);

  useEffect(() => {
    setShowDropZone(false);
    setTimeout(() => inputRef.current?.focus(), 300);
  }, [session?.id]);

  const processFile = (file) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error("Please upload a JPEG, PNG, or WebP image");
      return;
    }
    if (file.size > MAX_SIZE) {
      toast.error("Image must be under 10MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target.result.split(",")[1];
      setUploading(true);
      try {
        await axios.post(`${API}/sessions/${session.id}/image`, {
          image_base64: base64,
          image_mime: file.type,
        });
        toast.success("Image attached");
        setShowDropZone(false);
        await onRefresh();
      } catch {
        toast.error("Failed to upload image");
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setShowDropZone(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  };

  const handleRemoveImage = async () => {
    // We can't truly remove, but we can replace — for now just close preview
    // The image stays on the session but user can replace it
    setShowDropZone(true);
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
  const currentSubject = subjects.find(s => s.id === session.subject) || { id: "dsa", name: "DSA" };
  const SubjectIcon = SUBJECT_ICONS[currentSubject.id] || BookOpen;

  return (
    <div className="flex flex-col h-full overflow-hidden" data-testid="chat-interface">
      {/* Top bar — subject only */}
      <div className="border-b bg-background/90 backdrop-blur-sm px-4 py-2 flex items-center gap-3" data-testid="chat-top-bar">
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
      </div>

      {/* Chat messages area */}
      <ScrollArea className="flex-1">
        <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-5">
          {/* Welcome prompt */}
          {messages.length === 0 && (
            <div className="text-center py-12 animate-fade-in-up" data-testid="ask-prompt">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <SubjectIcon className="h-7 w-7 text-primary" />
              </div>
              <p className="text-base font-semibold text-foreground mb-1">{currentSubject.name} Tutor</p>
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

      {/* Bottom section: image preview / upload + input */}
      <div className="border-t bg-background" data-testid="input-area">
        <div className="max-w-3xl mx-auto px-3 md:px-4">

          {/* Image preview chip — visible above input when image is attached */}
          {hasImage && !showDropZone && (
            <div className="pt-3 pb-1 animate-fade-in" data-testid="image-preview-chip">
              <div className="inline-flex items-center gap-2 rounded-xl border bg-muted/40 p-1.5 pr-2">
                <div
                  className="h-16 w-20 rounded-lg overflow-hidden cursor-pointer border bg-muted/50 transition-all hover:ring-2 hover:ring-primary/30"
                  onClick={() => setLightboxOpen(true)}
                  data-testid="preview-thumbnail"
                >
                  <img src={imageSrc} alt="Attached" className="h-full w-full object-cover" />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setLightboxOpen(true)}
                      className="text-[11px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                      data-testid="zoom-image-btn"
                    >
                      <ZoomIn className="h-3 w-3" /> View
                    </button>
                    <span className="text-muted-foreground/30">|</span>
                    <button
                      onClick={handleRemoveImage}
                      className="text-[11px] text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1"
                      data-testid="replace-image-btn"
                    >
                      <X className="h-3 w-3" /> Replace
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Inline drop zone — compact, near input */}
          {showDropZone && (
            <div className="pt-3 pb-1 animate-fade-in-up" data-testid="image-section">
              <div
                className={`relative rounded-xl border-2 border-dashed p-4 text-center cursor-pointer transition-all duration-200 border-border/70 hover:border-primary/30 hover:bg-primary/[0.02]`}
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                data-testid="drop-zone"
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                  data-testid="file-input"
                />
                {uploading ? (
                  <div className="flex items-center justify-center gap-2 py-1">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm text-muted-foreground">Uploading...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-3">
                    <Upload className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Drop image or click to browse</span>
                    <span className="text-[10px] text-muted-foreground/50">JPEG, PNG, WebP &middot; Max 10MB</span>
                  </div>
                )}
              </div>
              <button
                className="text-[11px] text-muted-foreground hover:text-foreground transition-colors mt-1.5 ml-1"
                onClick={() => setShowDropZone(false)}
                data-testid="cancel-upload-btn"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Input bar */}
          <form onSubmit={handleAsk} className="py-3" data-testid="ask-form">
            <div className="flex items-center gap-2 rounded-xl border bg-background px-3 transition-all duration-200 input-glow focus-within:border-primary/40">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => setShowDropZone(!showDropZone)}
                    className={`p-1.5 rounded-lg transition-colors ${showDropZone ? 'bg-primary/10 text-primary' : 'hover:bg-muted text-muted-foreground hover:text-foreground'}`}
                    data-testid="inline-upload-btn"
                  >
                    <Upload className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{hasImage ? "Replace image" : "Attach image"}</TooltipContent>
              </Tooltip>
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
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Lightbox */}
      {hasImage && (
        <ImageLightbox open={lightboxOpen} onClose={() => setLightboxOpen(false)} imageSrc={imageSrc} />
      )}
    </div>
  );
}
