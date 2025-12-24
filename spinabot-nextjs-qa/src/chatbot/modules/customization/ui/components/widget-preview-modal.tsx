"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { WidgetPreview } from "./widget-preview";

interface WidgetPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  chatbotId: string;
  organizationId: string;
  width: number;
  primaryColor?: string;
}

export const WidgetPreviewModal = ({
  isOpen,
  onClose,
  chatbotId,
  organizationId,
  width,
  primaryColor,
}: WidgetPreviewModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Widget Preview</DialogTitle>
        </DialogHeader>
        <div className="flex justify-center p-8">
          <div style={{ width: `${width}px` }}>
            <WidgetPreview
              chatbotId={chatbotId}
              organizationId={organizationId}
              primaryColor={primaryColor}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
