"use client";

import { useEffect } from "react";

import { CredentialType } from "@/generated/prisma";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useCreateCredential,
  useUpdateCredential,
  useSuspenseCredential,
} from "../hooks/use-credentials";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.nativeEnum(CredentialType),
  value: z.string().optional(),
  // Shopify specific fields
  storeUrl: z.string().optional(),
  shopifyAccessToken: z.string().optional(),
}).refine((data) => {
  // For Shopify, require storeUrl and shopifyAccessToken
  if (data.type === CredentialType.SHOPIFY) {
    return data.storeUrl && data.shopifyAccessToken;
  }
  // For all other types, require value
  return data.value && data.value.length > 0;
}, {
  message: "Credential value is required",
  path: ["value"],
});

type FormValues = z.infer<typeof formSchema>;

// Helper to get credential field label and placeholder based on type
const getCredentialFieldConfig = (type: CredentialType) => {
  const configs: Partial<Record<CredentialType, { label: string; placeholder: string; helpText?: string }>> = {
    [CredentialType.OPENAI]: { label: "API Key", placeholder: "sk-..." },
    [CredentialType.ANTHROPIC]: { label: "API Key", placeholder: "sk-ant-..." },
    [CredentialType.GEMINI]: { label: "API Key", placeholder: "AIza..." },
    [CredentialType.NOTION]: { label: "Integration Token", placeholder: "secret_..." },
    [CredentialType.HUBSPOT]: { label: "Access Token", placeholder: "pat-..." },
    [CredentialType.SHOPIFY]: {
      label: "Credentials (JSON)",
      placeholder: '{"storeUrl": "https://store.myshopify.com", "accessToken": "shpat_..."}',
      helpText: "Enter JSON with storeUrl and accessToken"
    },
  };
  return configs[type] || { label: "API Key", placeholder: "Enter your credential" };
};

const credentialTypeOptions = [
  {
    value: CredentialType.OPENAI,
    label: "OpenAI",
    logo: "/logos/openai.svg",
  },
  {
    value: CredentialType.ANTHROPIC,
    label: "Anthropic",
    logo: "/logos/anthropic.svg",
  },
  {
    value: CredentialType.GEMINI,
    label: "Gemini",
    logo: "/logos/gemini.svg",
  },
  {
    value: CredentialType.NOTION,
    label: "Notion",
    logo: "/logos/notion.svg",
  },
  {
    value: CredentialType.HUBSPOT,
    label: "HubSpot",
    logo: "/logos/hubspot.svg",
  },
  {
    value: CredentialType.SHOPIFY,
    label: "Shopify",
    logo: "/logos/shopify.svg",
  },
];

interface CredentialFormProps {
  initialData?: {
    id?: string;
    name: string;
    type: CredentialType;
    value: string;
  };
};

export const CredentialForm = ({
  initialData,
}: CredentialFormProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const createCredential = useCreateCredential();
  const updateCredential = useUpdateCredential();
  const { handleError, modal } = useUpgradeModal();

  // Get success/error messages from URL params (from OAuth redirect)
  const successMessage = searchParams?.get("success");
  const errorMessage = searchParams?.get("error");

  const isEdit = !!initialData?.id;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: initialData || {
      name: "",
      type: CredentialType.OPENAI,
      value: "",
      storeUrl: "",
      shopifyAccessToken: "",
    },
  });

  // Parse existing credential JSON when editing to populate individual fields
  useEffect(() => {
    if (isEdit && initialData?.value && initialData?.type === CredentialType.SHOPIFY) {
      try {
        const parsed = JSON.parse(initialData.value);
        if (parsed.storeUrl) form.setValue("storeUrl", parsed.storeUrl);
        if (parsed.accessToken) form.setValue("shopifyAccessToken", parsed.accessToken);
      } catch {
        // Not valid JSON, ignore
      }
    }
  }, [isEdit, initialData, form]);

  const onSubmit = async (values: FormValues) => {
    let finalValues = { ...values };

    // For Shopify, combine storeUrl and shopifyAccessToken into JSON
    if (values.type === CredentialType.SHOPIFY && values.storeUrl && values.shopifyAccessToken) {
      finalValues.value = JSON.stringify({
        storeUrl: values.storeUrl,
        accessToken: values.shopifyAccessToken,
      });
    }

    if (isEdit && initialData?.id) {
      await updateCredential.mutateAsync({
        id: initialData.id,
        name: finalValues.name,
        type: finalValues.type,
        value: finalValues.value!,
      })
    } else {
      await createCredential.mutateAsync({
        name: finalValues.name,
        type: finalValues.type,
        value: finalValues.value!,
      }, {
        onSuccess: (data) => {
          router.push(`/credentials/${data.id}`);
        },
        onError: (error) => {
          handleError(error);
        }
      })
    }
  }

  return (
    <>
      {modal}
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>
            {isEdit ? "Edit Credential" : "Create Credential"}
          </CardTitle>
          <CardDescription>
            {isEdit
              ? "Update your API key or credential details"
              : "Add a new API key or credential to your account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Show success message */}
          {successMessage && (
            <Alert className="mb-6 border-green-500/50 bg-green-50 dark:bg-green-950/20">
              <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
              <AlertDescription className="text-green-800 dark:text-green-300">
                {successMessage}
              </AlertDescription>
            </Alert>
          )}

          {/* Show error message */}
          {errorMessage && (
            <Alert className="mb-6 border-red-500/50 bg-red-50 dark:bg-red-950/20">
              <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
              <AlertDescription className="text-red-800 dark:text-red-300">
                {errorMessage}
              </AlertDescription>
            </Alert>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="My API key" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {credentialTypeOptions.map((option) => (
                          <SelectItem
                            key={option.value}
                            value={option.value}
                          >
                            <div className="flex items-center gap-2">
                              <Image
                                src={option.logo}
                                alt={option.label}
                                width={16}
                                height={16}
                              />
                              {option.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Shopify: Show separate fields for storeUrl and accessToken */}
              {form.watch("type") === CredentialType.SHOPIFY ? (
                <>
                  <FormField
                    control={form.control}
                    name="storeUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Store URL *</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="https://your-store.myshopify.com"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Your Shopify store URL
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="shopifyAccessToken"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Access Token *</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder="shpat_xxxxxxxxxxxxx"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Admin API access token from Shopify
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              ) : (
                <FormField
                  control={form.control}
                  name="value"
                  render={({ field }) => {
                    const fieldConfig = getCredentialFieldConfig(form.watch("type"));

                    return (
                      <FormItem>
                        <FormLabel>{fieldConfig.label}</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder={fieldConfig.placeholder}
                            {...field}
                          />
                        </FormControl>
                        {fieldConfig.helpText && (
                          <p className="text-xs text-muted-foreground">
                            {fieldConfig.helpText}
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
              )}

              <div className="flex gap-4">
                <Button
                  type="submit"
                  disabled={
                    createCredential.isPending ||
                    updateCredential.isPending
                  }
                >
                  {isEdit ? "Update" : "Create"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  asChild
                >
                  <Link href="/credentials" prefetch>
                    Cancel
                  </Link>
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </>
  )
};

export const CredentialView = ({
  credentialId,
}: { credentialId: string }) => {
  const { data: credential } = useSuspenseCredential(credentialId);

  return <CredentialForm initialData={credential} />
};