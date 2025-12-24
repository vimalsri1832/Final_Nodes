
// "use client"

import { HydrateClient } from "@/trpc/server";
import { requireAuth } from "@/lib/auth-utils";
import VoiceAgentPageClient from "@/voiceagent/modules/components/voiceagents-page-client";
import { prefetchVoiceAgents } from "@/voiceagent/modules/server/prefetch";

export default async function Page() {
  await requireAuth();
  // await prefetchVoiceAgents();

   try {
      await prefetchVoiceAgents();
    } catch (prefetchError) {
      console.warn("Prefetch failed, will fetch on client:", prefetchError);
    
    }

  return (
    <HydrateClient>
      <VoiceAgentPageClient />
    </HydrateClient>
  );
}
