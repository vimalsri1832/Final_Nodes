"use client";

import {
  CreditCardIcon,
  FolderOpenIcon,
  HistoryIcon,
  KeyIcon,
  LogOutIcon,
  StarIcon,
  LayoutTemplateIcon,
  MessageCircleIcon,
  BotIcon,
  FileIcon,
  PuzzleIcon,
  BookOpenIcon,
  PaintbrushIcon,
  PhoneCallIcon,
  Database,
  BarChart3Icon,
  LayoutDashboardIcon,
  BarChartIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";
import { useHasActiveSubscription } from "@/features/subscriptions/hooks/use-subscription";
import { cn } from "@/lib/utils";

type Section = "workflow" | "chatbot" | "voice";

const sectionMenus: Record<
  Section,
  {
    title: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    url: string;
  }[]
> = {
  workflow: [
    { title: "Workflows", icon: FolderOpenIcon, url: "/workflows" },
    { title: "Credentials", icon: KeyIcon, url: "/credentials" },
    { title: "Executions", icon: HistoryIcon, url: "/executions" },
    { title: "Templates", icon: LayoutTemplateIcon, url: "/templates" },
  ],
  chatbot: [
    { title: "Conversations", icon: MessageCircleIcon, url: "/conversations" },
    { title: "Chatbots", icon: BotIcon, url: "/chatbots" },
    { title: "Files", icon: FileIcon, url: "/files" },
    { title: "Knowledge Bases", icon: Database, url: "/knowledge-bases" },
    { title: "Customization", icon: PaintbrushIcon, url: "/customization" },
    { title: "Integrations", icon: PuzzleIcon, url: "/integrations" },
    { title: "Voice Assistant", icon: PhoneCallIcon, url: "/plugins/vapi" },
    { title: "Analytics", icon: BarChart3Icon, url: "/analytics" },
  ],
  voice: [
    { title: "Voice Agents", icon: BotIcon, url: "/voiceagent" },
    { title: "Call Logs", icon: PhoneCallIcon, url: "/call-logs" },
    { title: "Schedule calls", icon: PhoneCallIcon, url: "/scheduler" },
    { title: "Analytics", icon: BarChartIcon, url: "/voice-analytics" },
    { title: "Developer", icon: KeyIcon, url: "/developer" },
  ],
};

export const AppSidebar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { hasActiveSubscription, isLoading } = useHasActiveSubscription();
  const { open } = useSidebar();

  const activeSection: Section = (() => {
    if (
      pathname.startsWith("/workflows") ||
      pathname.startsWith("/credentials") ||
      pathname.startsWith("/executions") ||
      pathname.startsWith("/templates")
    ) {
      return "workflow";
    }
    if (
      pathname.startsWith("/chatbots") ||
      pathname.startsWith("/conversations") ||
      pathname.startsWith("/files") ||
      pathname.startsWith("/knowledge-bases") ||
      pathname.startsWith("/customization") ||
      pathname.startsWith("/integrations") ||
      pathname.startsWith("/plugins/vapi") ||
      pathname.startsWith("/analytics")
    ) {
      return "chatbot";
    }
    if (pathname.startsWith("/voiceagent")||pathname.startsWith("/call-logs")||
    pathname.startsWith("/scheduler")||pathname.startsWith("/dashboard")||
     pathname.includes("/voice-analytics") || pathname.startsWith("/customvoiceagent") || pathname.startsWith("/developer")
    ) return "voice";
    return "workflow";
  })();

  const isActiveUrl = (url: string) =>
    url === "/" ? pathname === "/" : pathname.startsWith(url);

  const currentMenu = sectionMenus[activeSection];

  return (
    <Sidebar collapsible="icon" className="p-0">
      <div className="flex h-full">
        {/* 🔹 Left rail (now also holds ThemeToggle at the bottom) */}
        <div className="flex flex-col items-center bg-black h-full w-16 py-4 border-r border-border gap-2">
          {/* Logo / Home */}
          <Link href="/" className="mb-4" title="Home">
            <div className="h-9 w-9 rounded-lg flex items-center justify-center bg-transparent">
              <Image
                src="/logos/logo.png"
                alt="Nodebase"
                width={16}
                height={16}
              />
            </div>
          </Link>

          {/* Workflows icon */}
          <Link
            href="/workflows"
            title="Workflows"
            className={cn(
              "group w-10 h-10 flex items-center justify-center rounded-md transition",
              activeSection === "workflow"
                ? "bg-[#17171a] text-white shadow-lg"
                : "text-gray-400 hover:text-white hover:bg-[#27272a]"
            )}
          >
            <FolderOpenIcon className="h-5 w-5" />
          </Link>

          {/* Chatbot icon */}
          <Link
            href="/chatbots"
            title="Chatbot"
            className={cn(
              "group w-10 h-10 flex items-center justify-center rounded-md transition",
              activeSection === "chatbot"
                ? "bg-[#17171a] text-white shadow-lg"
                : "text-gray-400 hover:text-white hover:bg-[#27272a]"
            )}
          >
            <MessageCircleIcon className="h-5 w-5" />
          </Link>

          {/* Voice Agents icon */}
          <Link
            href="/voiceagent"
            title="Voice Agents"
            className={cn(
              "group w-10 h-10 flex items-center justify-center rounded-md transition",
              activeSection === "voice"
                ? "bg-[#17171a] text-white shadow-lg"
                : "text-gray-400 hover:text-white hover:bg-[#27272a]"
            )}
          >
            <PhoneCallIcon className="h-5 w-5" />
          </Link>

          {/* 🔻 Push ThemeToggle to bottom of the left rail */}
          <div className="mt-auto pt-4">
            <ThemeToggle />
          </div>
        </div>

        {/* 🔸 Main sidebar content (changes with section) */}
        <div
          className={cn(
            "flex flex-col h-full transition-[width] duration-200 ease-in-out overflow-hidden",
            open ? "w-64" : "w-0"
          )}
        >
          <SidebarHeader>
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="gap-x-4 h-10 px-4">
                <div className="flex items-center justify-between w-full">
                  <span className="font-semibold text-sm capitalize">
                    {activeSection === "workflow"
                      ? "Workflows"
                      : activeSection === "chatbot"
                      ? "Chatbot"
                      : "Voice Agents"}
                  </span>
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarHeader>

          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {currentMenu.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        tooltip={item.title}
                        isActive={isActiveUrl(item.url)}
                        asChild
                        className="gap-x-4 h-10 px-4"
                      >
                        <Link href={item.url} prefetch>
                          <item.icon className="size-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter>
            <SidebarMenu>
              {!hasActiveSubscription && !isLoading && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip="Upgrade to Pro"
                    className="gap-x-4 h-10 px-4"
                    onClick={() => authClient.checkout({ slug: "pro" })}
                  >
                    <StarIcon className="h-4 w-4" />
                    <span>Upgrade to Pro</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}

              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Billing Portal"
                  className="gap-x-4 h-10 px-4"
                  onClick={() => authClient.customer.portal()}
                >
                  <CreditCardIcon className="h-4 w-4" />
                  <span>Billing Portal</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Sign out"
                  className="gap-x-4 h-10 px-4"
                  onClick={() => authClient.signOut()}
                >
                  <LogOutIcon className="h-4 w-4" />
                  <span>Sign out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </div>
      </div>
    </Sidebar>
  );
};