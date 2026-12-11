"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useI18n } from "@/components/language-provider"
import { cn } from "@/lib/utils"
import { House, ClipboardList, ClipboardCheck, Play, UserRound } from "lucide-react"

const navItems = [
  { href: "/", key: "dashboard", icon: House },
  { href: "/schedule", key: "schedule", icon: ClipboardList },
  { href: "/timesheet", key: "timesheet", icon: ClipboardCheck },
  { href: "/videos", key: "videos", icon: Play },
  { href: "/profile", key: "profile", icon: UserRound },
] as const

export function AppShell({ children }: { children: ReactNode; user: { name: string; email: string } }) {
  const pathname = usePathname()
  const { t } = useI18n()
  const isEpc=pathname.startsWith("/timesheet")

  return (
    <div className="min-h-svh bg-[#faf7f1] text-[#16233a]">
      <div className={cn("mx-auto min-h-svh w-full",isEpc?"max-w-[900px]":"max-w-[460px]")}>
        <main className="pb-[116px] pt-[env(safe-area-inset-top)]">
          <div className={cn("pb-6 pt-2",isEpc?"px-2 sm:px-5":"px-5")}>{children}</div>
        </main>

        <nav className="fixed bottom-0 left-1/2 z-40 w-full max-w-[460px] -translate-x-1/2 border-t border-[#d8c9ae] bg-[#fffdf8]/97 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl">
          <div className="grid h-[80px] grid-cols-5 px-2">
            {navItems.map(item=>{
              const active=pathname===item.href
              const Icon=item.icon
              return <Link key={item.href} href={item.href} aria-current={active?"page":undefined} className={cn("flex flex-col items-center justify-center gap-1 rounded-2xl text-[13px] font-semibold",active?"bg-[#f0e4cf] text-[#6d4c1e]":"text-[#4c4234]")}>
                <Icon className="h-[26px] w-[26px]" strokeWidth={active?2.35:1.8}/>
                <span>{t[item.key]}</span>
              </Link>
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}
