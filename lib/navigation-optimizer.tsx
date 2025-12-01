"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

/**
 * Prefetch adjacent routes for instant navigation
 */
export function NavigationOptimizer() {
  const pathname = usePathname()

  useEffect(() => {
    // Prefetch common admin routes on mount
    const commonRoutes = [
      "/dashboard",
      "/orders",
      "/items",
      "/tables",
      "/reservations",
      "/stock",
      "/expenses",
    ]

    // Prefetch routes that are likely to be visited next
    const prefetchRoutes = () => {
      commonRoutes.forEach((route) => {
        if (route !== pathname) {
          // Use requestIdleCallback for non-blocking prefetch
          if (typeof window !== "undefined" && "requestIdleCallback" in window) {
            requestIdleCallback(() => {
              // Prefetch the route
              const link = document.createElement("link")
              link.rel = "prefetch"
              link.href = route
              document.head.appendChild(link)
            })
          }
        }
      })
    }

    // Delay prefetch slightly to not block initial render
    const timeout = setTimeout(prefetchRoutes, 1000)
    return () => clearTimeout(timeout)
  }, [pathname])

  return null
}

