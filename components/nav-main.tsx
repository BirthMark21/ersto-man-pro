"use client"

import { ChevronRight, MenuIcon, type LucideIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import { useLocale } from "@/lib/locale-context"

export function NavMain({
  items,
}: {
  items: {
    title: string
    url: string
    icon?: LucideIcon
    isActive?: boolean
    items?: {
      title: string
      url: string
    }[]
  }[]
}) {
  const pathname = usePathname()
  const { locale } = useLocale()
  const L = (en: string, am: string) => (locale === "am" ? am : en)

  const labelMap: Record<string, { en: string; am: string }> = {
    "Stock Management": { en: "Stock Management", am: "የእቃ አስተዳደር" },
    "Menu Management": { en: "Menu Management", am: "የምናሌ አስተዳደር" },
    Orders: { en: "Orders", am: "ትእዛዞች" },
    "Restaurant Operations": { en: "Restaurant Operations", am: "የሬስቶራንት ሥራዎች" },
    Marketing: { en: "Marketing", am: "ማስታወቂያ" },
    Reports: { en: "Reports", am: "ሪፖርቶች" },
    "In-Restaurant": { en: "In-Restaurant", am: "በሬስቶራንቱ ውስጥ" },
    "Kitchen Display": { en: "Kitchen Display", am: "የኩሽን ማሳያ" },
    "Item Categories": { en: "Item Categories", am: "የእቃ ምድቦች" },
    Items: { en: "Items", am: "እቃዎች" },
    Stock: { en: "Stock", am: "እቃ" },
    Categories: { en: "Categories", am: "ምድቦች" },
    Sales: { en: "Sales", am: "ሽያጮች" },
    Expenses: { en: "Expenses", am: "ወጪዎች" },
    Tables: { en: "Tables", am: "ጠረጴዛዎች" },
    Reservations: { en: "Reservations", am: "ቦታ ማስያዝ" },
    Blogs: { en: "Blogs", am: "ብሎጎች" },
    Contents: { en: "Contents", am: "ይዘቶች" },
  }

  const t = (key: string) => {
    const entry = labelMap[key]
    if (!entry) return key
    return locale === "am" ? entry.am : entry.en
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{L("General", "አጠቃላይ")}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          // Check if any sub-item is active
          const isActive = item.items?.some(subItem => pathname === subItem.url) || false
          
          return (
            <Collapsible
              key={item.title}
              asChild
              defaultOpen={isActive}
              className="group/collapsible"
            >
              <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton tooltip={t(item.title)}>
                    {item.icon && <item.icon />}
                    <span>{t(item.title)}</span>
                    <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub>
                    {item.items?.map((subItem) => {
                      const isSubItemActive = pathname === subItem.url
                      return (
                        <SidebarMenuSubItem key={subItem.title}>
                          <SidebarMenuSubButton asChild isActive={isSubItemActive}>
                            <Link 
                              href={subItem.url} 
                              prefetch={true}
                              // Optimize navigation with instant feedback
                              onClick={(e) => {
                                // Allow navigation to proceed immediately
                                // Don't block on any async operations
                              }}
                            >
                              <span>{t(subItem.title)}</span>
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      )
                    })}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
