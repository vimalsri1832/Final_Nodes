"use client";

import { useAction, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "../../../../../convex/_generated/api";
import { authClient } from "@/lib/auth-client";

// Types
type PhoneNumbers = typeof api.private.vapi.getPhoneNumbers._returnType;
type Assistants = typeof api.private.vapi.getAssistants._returnType;

/** Helper to get orgId from BetterAuth + Convex users */
function useOrganizationId() {
  const { data: session } = authClient.useSession();
  const users = useQuery(api.users.getMany);

  const email = session?.user?.email ?? null;
  const currentUser = users?.find((u) => u.email === email);
  const organizationId = currentUser?.organizationId ?? null;

  return organizationId;
}

/* ---------------------------------------------------------
   HOOK: Assistants
--------------------------------------------------------- */
export const useVapiAssistants = () => {
  const organizationId = useOrganizationId();

  const getAssistants = useAction(api.private.vapi.getAssistants);

  const [data, setData] = useState<Assistants>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!organizationId) return; // wait until ready

    const fetchData = async () => {
      try {
        setIsLoading(true);
        const result = await getAssistants({ organizationId });
        setData(result);
        setError(null);
      } catch (error) {
        setError(error as Error);
        toast.error("Failed to fetch assistants");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [organizationId, getAssistants]);

  return { data, isLoading, error };
};

/* ---------------------------------------------------------
   HOOK: Phone Numbers
--------------------------------------------------------- */
export const useVapiPhoneNumbers = () => {
  const organizationId = useOrganizationId();

  const getPhoneNumbers = useAction(api.private.vapi.getPhoneNumbers);

  const [data, setData] = useState<PhoneNumbers>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!organizationId) return;

    const fetchData = async () => {
      try {
        setIsLoading(true);
        const result = await getPhoneNumbers({ organizationId });
        setData(result);
        setError(null);
      } catch (error) {
        setError(error as Error);
        toast.error("Failed to fetch phone numbers");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [organizationId, getPhoneNumbers]);

  return { data, isLoading, error };
};
