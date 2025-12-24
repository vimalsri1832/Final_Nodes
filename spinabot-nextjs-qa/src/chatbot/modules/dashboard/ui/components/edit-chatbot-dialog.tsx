"use client";

import { useMutation } from "convex/react";
import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter } from "next/navigation";
import { PaletteIcon } from "lucide-react";
import { api } from "../../../../../../convex/_generated/api";
import { toast } from "sonner";
import type { Id } from "../../../../../../convex/_generated/dataModel";

interface KnowledgeBase {
  _id: Id<"knowledgeBases">;
  name: string;
  knowledgeBaseId?: string;
}

interface Chatbot {
  _id: Id<"chatbots">;
  name: string;
  description?: string;
  knowledgeBaseId?: Id<"knowledgeBases">;
  greetMessage: string;
  isDefault: boolean;
  defaultSuggestions: {
    suggestion1?: string;
    suggestion2?: string;
    suggestion3?: string;
  };
}

interface EditChatbotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chatbot: Chatbot | null;
  knowledgeBases: KnowledgeBase[];
  organizationId: string;
}

export const EditChatbotDialog = ({
  open,
  onOpenChange,
  chatbot,
  knowledgeBases,
  organizationId,
}: EditChatbotDialogProps) => {
  const updateChatbot = useMutation(api.private.chatbots.update);

  const [isUpdating, setIsUpdating] = useState(false);
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    description: "",
    knowledgeBaseId: "",
    greetMessage: "",
    isDefault: false,
    suggestion1: "",
    suggestion2: "",
    suggestion3: "",
  });

  useEffect(() => {
    if (chatbot) {
      setForm({
        name: chatbot.name,
        description: chatbot.description || "",
        knowledgeBaseId: chatbot.knowledgeBaseId || "",
        greetMessage: chatbot.greetMessage,
        isDefault: chatbot.isDefault,
        suggestion1: chatbot.defaultSuggestions.suggestion1 || "",
        suggestion2: chatbot.defaultSuggestions.suggestion2 || "",
        suggestion3: chatbot.defaultSuggestions.suggestion3 || "",
      });
    }
  }, [chatbot]);

  const handleUpdate = async () => {
    if (!chatbot || !form.name.trim()) {
      toast.error("Name is required");
      return;
    }

    setIsUpdating(true);
    try {
      await updateChatbot({
        chatbotId: chatbot._id,
        organizationId,
        name: form.name,
        description: form.description || undefined,
        knowledgeBaseId: form.knowledgeBaseId
          ? (form.knowledgeBaseId as Id<"knowledgeBases">)
          : undefined,
        greetMessage: form.greetMessage,
        defaultSuggestions: {
          suggestion1: form.suggestion1 || undefined,
          suggestion2: form.suggestion2 || undefined,
          suggestion3: form.suggestion3 || undefined,
        },
        isDefault: form.isDefault,
      });

      toast.success("Chatbot updated successfully");
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast.error("Failed to update chatbot");
    } finally {
      setIsUpdating(false);
    }
  };

  if (!chatbot) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Chatbot</DialogTitle>
          <DialogDescription>Update chatbot settings</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-name">Chatbot Name</Label>
            <Input
              id="edit-name"
              placeholder="e.g., Support Bot"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-description">Description (optional)</Label>
            <Textarea
              id="edit-description"
              placeholder="Describe what this chatbot does..."
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-kb">Knowledge Base</Label>
            <Select
              value={form.knowledgeBaseId}
              onValueChange={(value) =>
                setForm({ ...form, knowledgeBaseId: value })
              }
            >
              <SelectTrigger id="edit-kb">
                <SelectValue placeholder="Select a knowledge base" />
              </SelectTrigger>
              <SelectContent>
                {knowledgeBases.map((kb) => (
                  <SelectItem key={kb._id} value={kb._id}>
                    {kb.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-greet">Greeting Message</Label>
            <Textarea
              id="edit-greet"
              placeholder="Hello! How can I help you today?"
              value={form.greetMessage}
              onChange={(e) =>
                setForm({ ...form, greetMessage: e.target.value })
              }
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="edit-isDefault"
              checked={form.isDefault}
              onCheckedChange={(checked) =>
                setForm({ ...form, isDefault: checked === true })
              }
            />
            <Label htmlFor="edit-isDefault">Set as default chatbot</Label>
          </div>

          <Button
            variant="ghost"
            className="w-full justify-start items-center gap-2"
            title="Customize Appearance & Advanced Settings"
            onClick={() => {
              try {
                const CHATBOT_CUSTOMIZATION_KEY = "customization-chatbot-id";
                if (organizationId) {
                  const scopedKey = `${CHATBOT_CUSTOMIZATION_KEY}:${organizationId}`;
                  localStorage.setItem(scopedKey, chatbot._id);
                }
              } catch (e) {
                // ignore localStorage errors
              }
              router.push("/customization");
            }}
          >
            <PaletteIcon className="mr-2 h-4 w-4" />
            <span>Customize Appearance & Advanced Settings</span>
          </Button>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleUpdate} disabled={isUpdating}>
            {isUpdating ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
