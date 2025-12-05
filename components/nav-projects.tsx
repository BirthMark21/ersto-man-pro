"use client"

import {
  Folder,
  Forward,
  MoreHorizontal,
  Trash2,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useLocale } from "@/lib/locale-context"

export function NavProjects({
  projects,
}: {
  projects: {
    name: string
    url: string
    icon: LucideIcon
  }[]
}) {
  const { isMobile } = useSidebar()
  const pathname = usePathname()
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)

  const projectLabelMap: Record<string, { en: string; am: string }> = {
    Dashboard: { en: "Dashboard", am: "ዳሽቦርድ" },
    POS: { en: "POS", am: "የመሸጫ ነጥብ (POS)" },
    Training: { en: "Training", am: "ስልጠና" },
    Expenses: { en: "Expenses", am: "ወጪዎች" },
    Feedback: { en: "Feedback", am: "አስተያየት" },
    Waitress: { en: "Waitress", am: "አገልጋዮች" },
    Menu: { en: "Menu", am: "ምናሌ" },
    Blog: { en: "Blog", am: "ብሎግ" },
  }

  const t = (key: string) => {
    const entry = projectLabelMap[key]
    if (!entry) return key
    return locale === "am" ? entry.am : entry.en
  }

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>{L("Main", "ዋና")}</SidebarGroupLabel>
      <SidebarMenu>
        {projects.map((item) => {
          const isActive = pathname === item.url
          return (
            <SidebarMenuItem key={item.name}>
              <SidebarMenuButton asChild isActive={isActive}>
                <Link 
                  href={item.url} 
                  prefetch={true}
                  onClick={(e) => {
                    // Optimize navigation - don't block
                  }}
                >
                  <item.icon />
                  <span>{t(item.name)}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
