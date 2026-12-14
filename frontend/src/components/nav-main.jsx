import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  CirclePlusIcon,
  MessageSquareIcon,
  FolderPlusIcon,
  ClipboardPlusIcon,
  CalendarPlusIcon,
  VideoIcon,
  ClockIcon,
} from "lucide-react"

export function NavMain({
  groups,
  activeTab,
  onSelectTab,
  userRole,
  canViewChat,
}) {
  const isManager =
    userRole === "superadmin" || userRole === "superior" || userRole === "teamlead"

  const triggerQuickAction = (tab, eventName) => {
    onSelectTab(tab)
    if (eventName) {
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent(eventName))
      }, 80)
    }
  }

  return (
    <>
      <SidebarGroup className="pb-1">
        <SidebarGroupContent className="flex flex-col gap-2">
          <SidebarMenu>
            <SidebarMenuItem className="flex items-center gap-2">
              {isManager ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <SidebarMenuButton
                        tooltip="Quick Create"
                        className="min-w-8 bg-[#00c5b5] text-[#061638] font-bold shadow-sm shadow-[#00c5b5]/25 duration-200 ease-linear hover:bg-[#19d6c6] hover:text-[#061638] active:bg-[#19d6c6] active:text-[#061638]"
                      />
                    }
                  >
                    <CirclePlusIcon className="size-4 stroke-[2.2]" />
                    <span>Quick Create</span>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" sideOffset={6} className="w-48">
                    {(userRole === "superadmin" || userRole === "superior") && (
                      <DropdownMenuItem
                        onClick={() => triggerQuickAction("projects", "open-create-project-modal")}
                      >
                        <FolderPlusIcon className="size-4 text-[#00c5b5]" />
                        <span>New Project</span>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onClick={() => triggerQuickAction("daily-plans", "open-create-daily-plan-modal")}
                    >
                      <CalendarPlusIcon className="size-4 text-[#00c5b5]" />
                      <span>Daily Work Plan</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => triggerQuickAction("teams")}
                    >
                      <ClipboardPlusIcon className="size-4 text-[#00c5b5]" />
                      <span>Manage Tasks</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => triggerQuickAction("meetings", "start-instant-meeting")}
                    >
                      <VideoIcon className="size-4 text-[#00c5b5]" />
                      <span>Instant Meeting</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <SidebarMenuButton
                  tooltip="Time Tracker"
                  onClick={() => onSelectTab("time-tracker")}
                  className="min-w-8 bg-[#00c5b5] text-[#061638] font-bold shadow-sm shadow-[#00c5b5]/25 duration-200 ease-linear hover:bg-[#19d6c6] hover:text-[#061638]"
                >
                  <ClockIcon className="size-4 stroke-[2.2]" />
                  <span>Track Time</span>
                </SidebarMenuButton>
              )}

              {canViewChat && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => onSelectTab("chat")}
                  title="Team Chat"
                  className={`size-8 shrink-0 rounded-lg border group-data-[collapsible=icon]:hidden ${
                    activeTab === "chat"
                      ? "border-[#00c5b5] bg-[#00c5b5] text-[#061638]"
                      : "border-white/15 bg-white/8 text-[#19d6c6] hover:bg-white/15 hover:text-white"
                  }`}
                >
                  <MessageSquareIcon className="size-4" />
                  <span className="sr-only">Team Chat</span>
                </Button>
              )}
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      {groups.map((group) => (
        <SidebarGroup key={group.label} className="py-1.5">
          <SidebarGroupLabel className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#19d6c6]/80">
            {group.label}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => {
                const isActive = activeTab === item.id
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      tooltip={item.label}
                      isActive={isActive}
                      onClick={() => onSelectTab(item.id)}
                      className={
                        isActive
                          ? "bg-[#00c5b5]! text-[#061638]! font-bold shadow-xs shadow-[#00c5b5]/25 hover:bg-[#19d6c6]! hover:text-[#061638]!"
                          : "text-slate-200/90 hover:bg-sidebar-accent hover:text-white [&_svg]:text-[#19d6c6]"
                      }
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  )
}
