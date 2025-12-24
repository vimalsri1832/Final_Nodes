"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
  PlusIcon,
  TrashIcon,
  PencilIcon,
  CheckCircleIcon,
  LinkIcon,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

import { CreateChatbotDialog } from "../dashboard/ui/components/create-chatbot-dialog";
import { EditChatbotDialog } from "../dashboard/ui/components/edit-chatbot-dialog";
import { DeleteChatbotDialog } from "../dashboard/ui/components/delete-chatbot-dialog";
import { ConnectChatbotDialog } from "../dashboard/ui/components/connect-chatbot-dialog";
import { PageHeader } from "@/components/page-header";

interface Chatbot {
  _id: Id<"chatbots">;
  name: string;
  description?: string;
  knowledgeBaseId?: Id<"knowledgeBases">;
  greetMessage: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt?: number;
  updatedAt?: number;
  defaultSuggestions: {
    suggestion1?: string;
    suggestion2?: string;
    suggestion3?: string;
  };
}

export const ChatbotsView = () => {
  /* ---------------- AUTH / ORG ---------------- */
  const { data: session } = authClient.useSession();
  const currentEmail = session?.user?.email ?? null;

  const users = useQuery(api.users.getMany);
  const currentConvexUser = users?.find((u) => u.email === currentEmail);
  const organizationId = currentConvexUser?.organizationId ?? null;

  /* ---------------- DATA ---------------- */
  const chatbotsResult = useQuery(
    api.private.chatbots.getMany,
    organizationId
      ? { organizationId, paginationOpts: { numItems: 100, cursor: null } }
      : "skip"
  );

  const knowledgeBasesResult = useQuery(
    api.private.knowledgeBases.list,
    organizationId
      ? { organizationId, paginationOpts: { numItems: 100, cursor: null } }
      : "skip"
  );

  const chatbots = chatbotsResult?.page ?? [];
  const knowledgeBases = knowledgeBasesResult?.page ?? [];
  const isLoading = chatbotsResult === undefined;

  /* ---------------- STATE ---------------- */
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [connectDialogOpen, setConnectDialogOpen] = useState(false);
  const [selectedChatbot, setSelectedChatbot] = useState<any>(null);

  /* ---------------- HANDLERS ---------------- */
  const handleEditClick = (chatbot: any) => {
    setSelectedChatbot(chatbot);
    setEditDialogOpen(true);
  };

  const handleDeleteClick = (chatbot: any) => {
    setSelectedChatbot(chatbot);
    setDeleteDialogOpen(true);
  };

  const handleConnectClick = (chatbot: any) => {
    setSelectedChatbot(chatbot);
    setConnectDialogOpen(true);
  };

  const getKnowledgeBaseName = (kbId?: Id<"knowledgeBases">) => {
    if (!kbId) return "None";
    const kb = knowledgeBases.find((k) => k._id === kbId);
    return kb?.name || "Unknown";
  };

  /* ---------------- UI ---------------- */
  if (!organizationId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <>
      <CreateChatbotDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        knowledgeBases={knowledgeBases}
        organizationId={organizationId}
      />

      <EditChatbotDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        chatbot={selectedChatbot}
        knowledgeBases={knowledgeBases}
        organizationId={organizationId}
      />

      <DeleteChatbotDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        chatbot={selectedChatbot}
        organizationId={organizationId}
        isLastChatbot={chatbots.length === 1}
      />

      <ConnectChatbotDialog
        open={connectDialogOpen}
        onOpenChange={setConnectDialogOpen}
        chatbot={selectedChatbot}
        organizationId={organizationId}
      />

      <div className="flex h-full flex-col bg-muted">
        <PageHeader
          title="Chatbots"
          description="Create and manage multiple chatbots for your organization"
        >
          <Button onClick={() => setCreateDialogOpen(true)}>
            <PlusIcon className="mr-2 h-4 w-4" />
            Create Chatbot
          </Button>
        </PageHeader>

        <div className="flex-1 overflow-y-auto p-8">
          <div className="mx-auto w-full max-w-screen-xl">
            <div className="space-y-6">
              <div className="rounded-md border bg-background">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <p className="text-muted-foreground">Loading chatbots...</p>
                  </div>
                ) : chatbots.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <p className="text-muted-foreground">
                      No chatbots yet. Create one to get started.
                    </p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="px-6 py-4">Name</TableHead>
                        <TableHead className="px-6 py-4">Knowledge Base</TableHead>
                        <TableHead className="px-6 py-4">Last Updated</TableHead>
                        <TableHead className="px-6 py-4">Created</TableHead>
                        <TableHead className="px-6 py-4 w-[180px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {chatbots.map((chatbot) => (
                        <TableRow key={chatbot._id} className="hover:bg-muted/50">
                          <TableCell className="px-6 py-4 font-medium">
                            <div className="flex items-center gap-2">
                              {chatbot.name}
                              {chatbot.isDefault && (
                                <Badge variant="secondary">
                                  <CheckCircleIcon className="mr-1 h-3 w-3" />
                                  Default
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4 text-muted-foreground">
                            {getKnowledgeBaseName(chatbot.knowledgeBaseId)}
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <Badge variant="outline">
                              {chatbot.updatedAt
                                ? new Date(chatbot.updatedAt).toLocaleDateString()
                                : "—"}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-6 py-4 text-muted-foreground">
                            {chatbot.createdAt
                              ? new Date(chatbot.createdAt).toLocaleDateString()
                              : "—"}
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleConnectClick(chatbot)}
                              >
                                <LinkIcon className="mr-2 h-4 w-4" />
                                Connect
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditClick(chatbot)}
                              >
                                <PencilIcon className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteClick(chatbot)}
                                disabled={chatbot.isDefault && chatbots.length === 1}
                              >
                                <TrashIcon className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
