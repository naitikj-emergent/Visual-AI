import { useState, useRef, useEffect } from "react";
import axios from "axios";
import { Send, Loader2, ImageIcon, ZoomIn, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { toast } from "sonner";
import ImageUpload from "@/components/ImageUpload";
import MessageBubble from "@/components/MessageBubble";
import ImageLightbox from "@/components/ImageLightbox";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ChatInterface({ session, onRefresh }) {
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showReplaceUpload, setShowReplaceUpload] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [session?.messages]);

  useEffect(() => {
    setShowReplaceUpload(false);
  }, [session?.id]);

  const handleImageUpload = async (base64, mime) => {
    try {
      await axios.post(`${API}/sessions/${session.id}/image`, {
        image_base64: base64,
        image_mime: mime,
      });
      toast.success("Image uploaded successfully");
      setShowReplaceUpload(false);
      await onRefresh();
    } catch (err) {
      toast.error("Failed to upload image");
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim() || sending) return;

    if (!session.image_base64) {
      toast.error("Please upload an image first");
      return;
    }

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

  return (
    <div className="flex flex-col h-full overflow-hidden" data-testid="chat-interface">
      {/* Compact image bar when image exists and has messages */}
      {hasImage && messages.length > 0 && !showReplaceUpload && (
        <div className="border-b bg-muted/20 px-4 py-2.5 flex items-center gap-3 animate-fade-in" data-testid="image-bar">
          <div
            className="h-10 w-14 rounded-lg overflow-hidden border bg-muted/50 cursor-pointer transition-all duration-200 hover:ring-2 hover:ring-primary/30 shrink-0"
            onClick={() => setLightboxOpen(true)}
            data-testid="image-bar-thumbnail"
          >
            <img src={imageSrc} alt="Uploaded" className="h-full w-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground/80 truncate">Image attached</p>
            <p className="text-[10px] text-muted-foreground">Click to zoom</p>
          </div>
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setLightboxOpen(true)} data-testid="zoom-image-btn">
                  <ZoomIn className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>View full image</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowReplaceUpload(true)} data-testid="replace-image-btn">
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Replace image</TooltipContent>
            </Tooltip>
          </div>
        </div>
      )}

      {/* Chat area */}
      <ScrollArea className="flex-1">
        <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
          {/* Image section — full view when no messages yet or replacing */}
          {(!hasImage || (hasImage && messages.length === 0) || showReplaceUpload) && (
            <div className="animate-fade-in-up" data-testid="image-section">
              {hasImage && !showReplaceUpload ? (
                <div className="relative group">
                  <div
                    className="rounded-xl overflow-hidden border bg-muted/30 cursor-pointer chat-image-thumb image-container"
                    onClick={() => setLightboxOpen(true)}
                    data-testid="uploaded-image-preview"
                  >
                    <img
                      src={imageSrc}
                      alt="Uploaded"
                      className="w-full max-h-[360px] object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-center gap-3 mt-3">
                    <span className="text-xs text-muted-foreground">Click image to zoom</span>
                    <span className="text-xs text-muted-foreground/40">|</span>
                    <button
                      className="text-xs text-primary hover:underline font-medium transition-colors"
                      onClick={() => setShowReplaceUpload(true)}
                      data-testid="replace-image-link"
                    >
                      Replace image
                    </button>
                  </div>
                </div>
              ) : showReplaceUpload ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-foreground">Upload a new image</p>
                    {hasImage && (
                      <button
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                        onClick={() => setShowReplaceUpload(false)}
                        data-testid="cancel-replace-btn"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  <ImageUpload onUpload={handleImageUpload} />
                </div>
              ) : (
                <ImageUpload onUpload={handleImageUpload} />
              )}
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
                  <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <ImageIcon className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div className="bg-muted/80 rounded-2xl rounded-tl-sm px-4 py-3 border border-border/40">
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

          {/* Prompt when image uploaded but no messages */}
          {hasImage && messages.length === 0 && !sending && !showReplaceUpload && (
            <div className="text-center py-8 animate-fade-in-up" data-testid="ask-prompt">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/5 border border-primary/10 px-5 py-2.5">
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                <p className="text-sm font-medium text-foreground/70">Image ready &mdash; ask me anything about it</p>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input area */}
      <div className="border-t bg-background p-3 md:p-4" data-testid="input-area">
        <form
          onSubmit={handleAsk}
          className="max-w-3xl mx-auto"
          data-testid="ask-form"
        >
          <div className="flex items-center gap-2 rounded-xl border bg-background px-3 transition-all duration-200 input-glow focus-within:border-primary/40">
            <input
              ref={inputRef}
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={hasImage ? "Ask a question about the image..." : "Upload an image first to start asking..."}
              disabled={!hasImage || sending}
              className="flex-1 h-12 bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              data-testid="question-input"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!hasImage || !question.trim() || sending}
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
          <p className="text-[10px] text-muted-foreground/60 text-center mt-2">
            VisualAI uses GPT-4o Vision. Responses may not always be accurate.
          </p>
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
