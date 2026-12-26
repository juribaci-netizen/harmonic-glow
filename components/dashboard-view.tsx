"use client"

import { CalendarView } from "@/components/calendar-view"
import { ChangesCard, StatsCard, TodayCard } from "@/components/improvements"

type Activity = { id:number; date:string; type:string; startTime:string|null; endTime:string|null; title:string; conductor:string|null; venue:string|null; program:string|null; notes:string|null }
export function DashboardView({ activities }:{ activities:Activity[] }) {
  return <div className="space-y-7">
    <TodayCard activities={activities} />
    <ChangesCard activities={activities} />
    <CalendarView activities={activities} />
    <StatsCard activities={activities} />

    <section>
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="ios-section-title">Zo Slovenskej filharmónie</h2>
      </div>

      <div className="flex snap-x gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <a href="https://filharmonia.sk" target="_blank" rel="noreferrer" className="w-[94%] shrink-0 snap-start overflow-hidden rounded-[22px] bg-black">
          <img width={1120} height={426} loading="lazy" decoding="async" src="/web_SF_1120x426.jpg" alt="Slovenská filharmónia – 78. koncertná sezóna 2026/27" className="block h-auto w-full" />
        </a>
        <a href="https://filharmonia.sk/61-rocnik-BHS-2026" target="_blank" rel="noreferrer" className="w-[94%] shrink-0 snap-start overflow-hidden rounded-[22px] bg-black">
          <img width={1120} height={426} loading="lazy" decoding="async" src="/BHS%202026%20banner%201120x426_0.webp" alt="Bratislavské hudobné slávnosti 2026" className="block h-auto w-full" />
        </a>
        <a href="https://filharmonia.sk/vstupenky-zoznam" target="_blank" rel="noreferrer" className="w-[94%] shrink-0 snap-start overflow-hidden rounded-[22px] bg-black">
          <img width={1120} height={426} loading="lazy" decoding="async" src="/web_SF_1120x426_ABO2.jpg" alt="Abonentky Slovenskej filharmónie – 78. koncertná sezóna" className="block h-auto w-full" />
        </a>
      </div>
    </section>

  </div>
}
