import { requireAuth } from "@/lib/auth-utils";
import { ChatbotsPageClient } from "./chatbots-page-client";

const Page = async () => {
  // Protect this route on the server side
  await requireAuth();

  return <ChatbotsPageClient />;
};

export default Page;
