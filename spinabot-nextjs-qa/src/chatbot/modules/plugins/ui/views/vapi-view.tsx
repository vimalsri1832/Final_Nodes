"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";

import {
  GlobeIcon,
  PhoneCallIcon,
  PhoneIcon,
  WorkflowIcon,
} from "lucide-react";
import { type Feature, PluginCard } from "../components/plugin-card";
import { useMutation, useQuery, useAction } from "convex/react";
import { api } from "../../../../../../convex/_generated/api";
import { PageHeader } from "@/components/page-header";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { VapiConnectedView } from "../components/vapi-connected-view";

/* ─────────────────────────────────────────────── */
/* REMOVE VAPI FORM (NO UI CHANGES) */
/* ─────────────────────────────────────────────── */

const VapiPluginRemoveForm = ({
  open,
  setOpen,
  organizationId,
}: {
  open: boolean;
  setOpen: (value: boolean) => void;
  organizationId: string | null;
}) => {
  const removePlugin = useMutation(api.private.plugins.remove);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRemove = async () => {
    if (!organizationId) {
      toast.error("Organization ID missing. Please re-login.");
      return;
    }

    try {
      setIsSubmitting(true);
      await removePlugin({
        service: "vapi",
        organizationId,
      });
      setOpen(false);
      toast.success("Vapi Plugin removed");
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Disconnect Vapi</DialogTitle>
        </DialogHeader>
        <DialogDescription>
          Are you sure you want to Disconnect VAPI ?
        </DialogDescription>
        <DialogFooter>
          <Button
            onClick={handleRemove}
            variant="destructive"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Disconnecting..." : "Disconnect"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/* ─────────────────────────────────────────────── */
/* CONNECT VAPI FORM (NO UI CHANGES) */
/* ─────────────────────────────────────────────── */

const vapiFeatures: Feature[] = [
  {
    icon: GlobeIcon,
    label: "Web voice calls",
    description: "Voice chat directly in your app",
  },
  {
    icon: PhoneIcon,
    label: "Phone numbers",
    description: "Get dedicated business lines",
  },
  {
    icon: PhoneCallIcon,
    label: "Outbound calls",
    description: "Automated customer outreach",
  },
  {
    icon: WorkflowIcon,
    label: "workflows",
    description: "Custom conversation flows",
  },
];

const formSchema = z.object({
  publicApiKey: z.string().min(1, { message: "Public API key is required" }),
  privateApiKey: z.string().min(1, { message: "Private API key is required" }),
});

const VapiPluginForm = ({
  open,
  setOpen,
  organizationId,
}: {
  open: boolean;
  setOpen: (value: boolean) => void;
  organizationId: string | null;
}) => {
  const upsertSecret = useAction(api.private.secrets.upsert);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      publicApiKey: "",
      privateApiKey: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!organizationId) {
      toast.error("Organization not found. Please refresh and try again.");
      return;
    }

    try {
      await upsertSecret({
        service: "vapi",
        value: {
          publicApiKey: values.publicApiKey,
          privateApiKey: values.privateApiKey,
        },
        organizationId,
      });
      setOpen(false);
      toast.success("Vapi connected successfully");
    } catch (error) {
      console.error(error);
      toast.error("Failed to connect Vapi. Please check your API keys.");
    }
  };

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enable Vapi</DialogTitle>
        </DialogHeader>
        <div className="mb-4">
          <DialogDescription>
            Connect your Vapi account by providing your API keys.
          </DialogDescription>
        </div>
        <Form {...form}>
          <form
            className="flex flex-col gap-y-4"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <FormField
              control={form.control}
              name="publicApiKey"
              render={({ field }) => (
                <FormItem>
                  <Label>Public API key</Label>
                  <FormControl>
                    <Input {...field} type="password" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="privateApiKey"
              render={({ field }) => (
                <FormItem>
                  <Label>Private API key</Label>
                  <FormControl>
                    <Input {...field} type="password" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                disabled={form.formState.isSubmitting}
                type="submit"
              >
                {form.formState.isSubmitting
                  ? "Connecting..."
                  : "Connect"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

/* ─────────────────────────────────────────────── */
/* MAIN VIEW (NO LAYOUT CHANGES) */
/* ─────────────────────────────────────────────── */

export const VapiView = () => {
  const { data: session } = authClient.useSession();
  const currentEmail = session?.user?.email ?? null;

  const users = useQuery(api.users.getMany);
  const currentConvexUser = users?.find(
    (u) => u.email === currentEmail
  );
  const organizationId = currentConvexUser?.organizationId ?? null;

  const vapiPlugin = useQuery(
    api.private.plugins.getOne,
    organizationId
      ? {
          service: "vapi",
          organizationId,
        }
      : "skip"
  );

  const [connectOpen, setConnectOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);

  const handleSubmit = () => {
    if (vapiPlugin) {
      setRemoveOpen(true);
    } else {
      setConnectOpen(true);
    }
  };

  return (
    <>
      <VapiPluginForm
        open={connectOpen}
        setOpen={setConnectOpen}
        organizationId={organizationId}
      />

      <VapiPluginRemoveForm
        open={removeOpen}
        setOpen={setRemoveOpen}
        organizationId={organizationId}
      />

      <div className="flex h-full flex-col bg-muted">
        <PageHeader
          title="Vapi Plugin"
          description="Connect Vapi to enable AI voice calls and phone support"
        />

        <div className="flex-1 overflow-y-auto p-8">
          <div className="mx-auto w-full max-w-screen-md">
            <div className="space-y-6">
              {vapiPlugin ? (
                <VapiConnectedView onDisconnect={handleSubmit} />
              ) : (
                <PluginCard
                  serviceImage="/vapi.jpg"
                  serviceName="Vapi"
                  features={vapiFeatures}
                  isDisabled={vapiPlugin === undefined}
                  onSubmit={handleSubmit}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
