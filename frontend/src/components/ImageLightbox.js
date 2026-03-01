import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export default function ImageLightbox({ open, onClose, imageSrc }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl p-2 bg-background/95 backdrop-blur-md" data-testid="image-lightbox">
        <DialogTitle className="sr-only">Image Preview</DialogTitle>
        <DialogDescription className="sr-only">Full size preview of the uploaded image</DialogDescription>
        <img
          src={imageSrc}
          alt="Full size preview"
          className="w-full h-auto max-h-[80vh] object-contain rounded-lg"
          data-testid="lightbox-image"
        />
      </DialogContent>
    </Dialog>
  );
}
