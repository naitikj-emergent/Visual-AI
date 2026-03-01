import { useState, useRef, useEffect } from "react";
import axios from "axios";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import ImageUpload from "@/components/ImageUpload";
import MessageBubble from "@/components/MessageBubble";
import ImageLightbox from "@/components/ImageLightbox";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ChatInterface({ session, onRefresh }) {
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [session?.messages]);

  const handleImageUpload = async (base64, mime) => {
    try {
      await axios.post(`${API}/sessions/${session.id}/image`, {
        image_base64: base64,
        image_mime: mime,
      });
      toast.success("Image uploaded successfully");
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

  return (
    <div className="flex flex-col h-full overflow-hidden" data-testid="chat-interface">
      {/* Chat area */}
      <ScrollArea className="flex-1">
        <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
          {/* Image section */}
          <div className="animate-fade-in-up" data-testid="image-section">
            {hasImage ? (
              <div className="relative group">
                <div
                  className="rounded-xl overflow-hidden border bg-muted/50 cursor-pointer transition-all duration-200 hover:shadow-lg"
                  onClick={() => setLightboxOpen(true)}
                  data-testid="uploaded-image-preview"
                >
                  <img
                    src={`data:${session.image_mime || 'image/jpeg'};base64,${session.image_base64}`}
                    alt="Uploaded"
                    className="w-full max-h-[400px] object-contain"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Click image to zoom &middot; Ask a question below
                </p>
              </div>
            ) : (
              <ImageUpload onUpload={handleImageUpload} />
            )}
          </div>

          {/* Messages */}
          {messages.length > 0 && (
            <div className="space-y-4 stagger-children" data-testid="messages-container">
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}
              {sending && (
                <div className="flex items-center gap-2 text-muted-foreground" data-testid="typing-indicator">
                  <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3 border border-border/50">
                    <div className="flex items-center gap-1.5">
                      <div className="typing-dot h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
                      <div className="typing-dot h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
                      <div className="typing-dot h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Prompt when image uploaded but no messages */}
          {hasImage && messages.length === 0 && !sending && (
            <div className="text-center py-6 animate-fade-in-up" data-testid="ask-prompt">
              <p className="text-muted-foreground text-sm">
                Image ready. Ask me anything about it.
              </p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input area */}
      <div className="border-t bg-background/80 backdrop-blur-sm p-4" data-testid="input-area">
        <form
          onSubmit={handleAsk}
          className="max-w-3xl mx-auto flex items-center gap-2"
          data-testid="ask-form"
        >
          <input
            ref={inputRef}
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={hasImage ? "Ask a question about the image..." : "Upload an image first to start asking..."}
            disabled={!hasImage || sending}
            className="flex-1 h-11 rounded-lg border border-input bg-background px-4 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200"
            data-testid="question-input"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!hasImage || !question.trim() || sending}
            className="h-11 w-11 rounded-lg shrink-0 transition-all duration-200 active:scale-95"
            data-testid="send-btn"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>

      {/* Lightbox */}
      {hasImage && (
        <ImageLightbox
          open={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
          imageSrc={`data:${session.image_mime || 'image/jpeg'};base64,${session.image_base64}`}
        />
      )}
    </div>
  );
}
