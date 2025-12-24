"use client";

import { useMutation } from "convex/react";
import { useState } from "react";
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { api } from "../../../../../../convex/_generated/api";
import { toast } from "sonner";
import type { Id } from "../../../../../../convex/_generated/dataModel";

type ChatbotFormState = {
  name: string;
  description: string;
  knowledgeBaseId: string;
  greetMessage: string;
  isDefault: boolean;
  suggestion1: string;
  suggestion2: string;
  suggestion3: string;
};

const createInitialFormState = (): ChatbotFormState => ({
  name: "",
  description: "",
  knowledgeBaseId: "",
  greetMessage: "Hello! How can I help you today?",
  isDefault: false,
  suggestion1: "",
  suggestion2: "",
  suggestion3: "",
});

interface KnowledgeBase {
  _id: Id<"knowledgeBases">;
  name: string;
  knowledgeBaseId?: string;
}

interface CreateChatbotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  knowledgeBases: KnowledgeBase[];
  organizationId: string;
}

export const CreateChatbotDialog = ({
  open,
  onOpenChange,
  knowledgeBases,
  organizationId,
}: CreateChatbotDialogProps) => {
  const createChatbot = useMutation(api.private.chatbots.create);

  const [isCreating, setIsCreating] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [form, setForm] = useState<ChatbotFormState>(createInitialFormState());

  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }

    setIsCreating(true);
    try {
      await createChatbot({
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

      toast.success("Chatbot created successfully");
      handleCancel();
    } catch (error) {
      console.error(error);
      toast.error("Failed to create chatbot");
    } finally {
      setIsCreating(false);
    }
  };

  const handleCancel = () => {
    setForm(createInitialFormState());
    setShowAdvanced(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Chatbot</DialogTitle>
          <DialogDescription>
            Create a new chatbot with custom settings
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Chatbot Name</Label>
            <Input
              id="name"
              placeholder="e.g., Support Bot"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              placeholder="Describe what this chatbot does..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="kb">Knowledge Base</Label>
            <Select
              value={form.knowledgeBaseId}
              onValueChange={(value) =>
                setForm({ ...form, knowledgeBaseId: value })
              }
            >
              <SelectTrigger id="kb">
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
            <Label htmlFor="greet">Greeting Message</Label>
            <Textarea
              id="greet"
              placeholder="Hello! How can I help you today?"
              value={form.greetMessage}
              onChange={(e) => setForm({ ...form, greetMessage: e.target.value })}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isDefault"
              checked={form.isDefault}
              onCheckedChange={(checked) =>
                setForm({ ...form, isDefault: checked === true })
              }
            />
            <Label htmlFor="isDefault">Set as default chatbot</Label>
          </div>

          <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between">
                Advanced Settings
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    showAdvanced ? "rotate-180" : ""
                  }`}
                />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Default Suggestions</Label>
                <Input
                  placeholder="Suggestion 1"
                  value={form.suggestion1}
                  onChange={(e) =>
                    setForm({ ...form, suggestion1: e.target.value })
                  }
                />
                <Input
                  placeholder="Suggestion 2"
                  value={form.suggestion2}
                  onChange={(e) =>
                    setForm({ ...form, suggestion2: e.target.value })
                  }
                />
                <Input
                  placeholder="Suggestion 3"
                  value={form.suggestion3}
                  onChange={(e) =>
                    setForm({ ...form, suggestion3: e.target.value })
                  }
                />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={isCreating}>
            {isCreating ? "Creating..." : "Create Chatbot"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
