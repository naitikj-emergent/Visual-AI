import { useState, useRef, useCallback } from "react";
import { Upload, Image, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function ImageUpload({ onUpload }) {
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const processFile = useCallback((file) => {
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
      const dataUrl = e.target.result;
      const base64 = dataUrl.split(",")[1];
      const mime = file.type;
      setPreview(dataUrl);
      setUploading(true);
      try {
        await onUpload(base64, mime);
      } catch {
        // error handled in parent
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  }, [onUpload]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const clearPreview = () => {
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div data-testid="image-upload-zone">
      {preview ? (
        <div className="relative rounded-xl overflow-hidden border bg-muted/50">
          <img src={preview} alt="Preview" className="w-full max-h-[400px] object-contain" />
          {uploading && (
            <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
              <div className="flex items-center gap-2 text-sm font-medium">
                <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                Uploading...
              </div>
            </div>
          )}
          {!uploading && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 bg-background/80 hover:bg-background rounded-full"
              onClick={clearPreview}
              aria-label="Remove image"
              data-testid="remove-preview-btn"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      ) : (
        <div
          className={`relative rounded-xl border-2 border-dashed p-8 md:p-12 text-center cursor-pointer transition-all duration-200 ${
            dragging ? "drop-zone-active border-primary bg-primary/5" : "border-border hover:border-muted-foreground/40 hover:bg-muted/50"
          }`}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          data-testid="drop-zone"
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleChange}
            className="hidden"
            data-testid="file-input"
          />
          <div className="space-y-4">
            <div className="mx-auto w-14 h-14 rounded-xl bg-muted flex items-center justify-center">
              {dragging ? (
                <Image className="h-7 w-7 text-primary" />
              ) : (
                <Upload className="h-7 w-7 text-muted-foreground" />
              )}
            </div>
            <div>
              <p className="text-sm font-medium">
                {dragging ? "Drop your image here" : "Drop an image here or click to browse"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                JPEG, PNG, or WebP &middot; Max 10MB
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
