"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { EyeIcon, EyeOffIcon } from "lucide-react";

interface WidgetPreviewProps {
  chatbot?: {
    _id: string;
    chatbotId?: string;
    name: string;
  };
  chatbotId: string;
  organizationId: string;
  primaryColor?: string;
  width?: number;
  autoShow?: boolean;
}

// Cleanup helper to remove all widget elements
const cleanupWidget = () => {
  // Remove the script
  const scriptEl = document.getElementById("echo-widget-preview-script");
  if (scriptEl) {
    scriptEl.remove();
  }

  // Remove any widget elements created by the script
  const widgetButton = document.getElementById("echo-widget-button");
  const widgetContainer = document.getElementById("echo-widget-container");
  
  if (widgetButton) widgetButton.remove();
  if (widgetContainer) widgetContainer.remove();

  // Also remove by query selector patterns as fallback
  document.querySelectorAll('[id^="echo-widget"]').forEach(el => el.remove());
  document.querySelectorAll('iframe[src*="widget"]').forEach(el => el.remove());

  // Clean up EchoWidget global
  if ((window as any).EchoWidget) {
    try {
      (window as any).EchoWidget.destroy?.();
    } catch (e) {
      // ignore
    }
    delete (window as any).EchoWidget;
  }
};

export const WidgetPreview = ({
  chatbot,
  chatbotId,
  organizationId,
  primaryColor,
  width,
  autoShow,
}: WidgetPreviewProps) => {
  const [showPreview, setShowPreview] = useState(Boolean(autoShow));
  const [previewKey, setPreviewKey] = useState(0); // Force re-render on chatbot change

  // When chatbot changes, cleanup and reset
  useEffect(() => {
    cleanupWidget();
    setShowPreview(Boolean(autoShow));
    setPreviewKey(prev => prev + 1);
  }, [chatbot?._id, chatbotId, autoShow]);

  useEffect(() => {
    if (!showPreview || typeof window === "undefined") return;

    // Clean up any existing widget first
    cleanupWidget();

    // Small delay to ensure cleanup is complete
    const timeoutId = setTimeout(() => {
      // Create script element that loads the embed script
      const script = document.createElement("script");
      const embedUrl =
        typeof window !== "undefined" && window.location.hostname === "localhost"
          ? "http://localhost:3001/widget.js"
          : "https://chatbot.spinabot.com//widget.js";

      // Use the string chatbotId field, NOT the _id
      
      script.src = embedUrl;
      script.setAttribute("data-organization-id", organizationId);
            script.setAttribute("data-chatbot-id", chatbotId);
      if (primaryColor) {
        script.setAttribute("data-primary-color", primaryColor);
      }
      script.async = true;
      script.id = "echo-widget-preview-script";

      // Append to preview container
      const container = document.getElementById("widget-preview-container");
      if (container) {
        container.appendChild(script);
      }

      if (autoShow) {
        setTimeout(() => {
          try {
            (window as any).EchoWidget?.show?.();
          } catch (e) {
            // ignore
          }
        }, 250);
      }
    }, 100);

    // Cleanup function
    return () => {
      clearTimeout(timeoutId);
      cleanupWidget();
    };
  }, [showPreview, organizationId, chatbotId, primaryColor, previewKey, autoShow]);

  useEffect(() => {
    if (!showPreview || typeof window === "undefined") return;
    if (!width) return;

    const w = Math.max(300, Math.min(600, width));
    const h = Math.round(w * 1.22);

    const container = document.getElementById("echo-widget-container");
    if (container) {
      container.style.width = `${w}px`;
      container.style.height = `${h}px`;
    }
  }, [showPreview, width]);

  if (!organizationId) {
    return null;
  }

  // When autoShow is true, only render the container without any wrapper
  if (autoShow) {
    return (
      <div
        id="widget-preview-container"
        key={previewKey}
        style={{
          position: "fixed",
          bottom: "20px",
          right: "20px",
          zIndex: 9999,
        }}
      >
        {/* Widget will be injected here by the embed script */}
      </div>
    );
  }

  // Otherwise show the button toggle
  return (
    <div className="space-y-4">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() => setShowPreview(!showPreview)}
      >
        {showPreview ? (
          <>
            <EyeOffIcon className="mr-2 h-4 w-4" />
            Hide Live Preview
          </>
        ) : (
          <>
            <EyeIcon className="mr-2 h-4 w-4" />
            Show Live Preview
          </>
        )}
      </Button>

      {showPreview && (
        <div
          id="widget-preview-container"
          key={previewKey}
          className="relative rounded-lg border bg-muted/50 p-4"
          style={{
            minHeight: "120px",
            position: "relative",
          }}
        >
          {/* Widget will be injected here by the embed script */}
        </div>
      )}
    </div>
  );
};
