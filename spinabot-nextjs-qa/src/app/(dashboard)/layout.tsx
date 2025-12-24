"use client"

import { AppSidebar } from "@/components/app-sidebar";
import { AuthTokenSync } from "@/components/AuthTokenSync";
import { SyncSessionToTokenStore } from "@/components/SyncSessionToTokenStore";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"


const Layout = ({ children }: { children: React.ReactNode; }) => {
  return (
    <SidebarProvider>
      <SyncSessionToTokenStore />
      <AppSidebar />
      <SidebarInset className="bg-accent/20">
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
};

export default Layout;
