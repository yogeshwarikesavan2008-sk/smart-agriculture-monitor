import { createFileRoute } from "@tanstack/react-router";
import {
  Cloud,
  CloudRain,
  CloudSun,
  Droplets,
  MapPin,
  Power,
  Sprout,
  Sun,
  Thermometer,
  Waves,
  Wind,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useFarmSimulation } from "@/hooks/use-farm-simulation";
import { DRY_BELOW, soilStatus, WET_ABOVE, type Reading, type SoilStatus } from "@/lib/farm";
import { cn } from "@/lib/utils";

const DESCRIPTION =
  "Live farm dashboard for soil moisture, temperature, humidity, water level and automatic irrigation.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Smart Agriculture Monitor — Live farm dashboard" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Smart Agriculture Monitor" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const fmtTime = (t: number) =>
  new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

const STATUS_STYLE: Record<SoilStatus, string> = {
  Dry: "bg-sun/25 text-soil",
  Normal: "bg-primary/15 text-primary",
  Wet: "bg-water/15 text-water",
};

const STATUS_NOTE: Record<SoilStatus, string> = {
  Dry: "Soil needs water.",
  Normal: "Soil moisture is healthy.",
  Wet: "Soil is saturated — no watering needed.",
};

type Tone = "primary" | "water" | "sun" | "soil";
const TONE: Record<Tone, { icon: string; bar: string }> = {
  primary: { icon: "bg-primary/12 text-primary", bar: "bg-primary" },
  water: { icon: "bg-water/12 text-water", bar: "bg-water" },
  sun: { icon: "bg-sun/20 text-soil", bar: "bg-sun" },
  soil: { icon: "bg-soil/12 text-soil", bar: "bg-soil" },
};

function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("min-w-0 rounded-3xl border bg-card p-5 shadow-soft sm:p-6", className)}>
      {children}
    </section>
  );
}

function PanelTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {hint ? <span className="shrink-0 text-xs text-muted-foreground">{hint}</span> : null}
    </div>
  );
}

function StatCard(props: {
  icon: LucideIcon;
  label: string;
  value: number;
  unit: string;
  percent: number;
  tone: Tone;
  note: string;
  badge?: ReactNode;
}) {
  const tone = TONE[props.tone];
  const Icon = props.icon;
  return (
    <div className="rounded-3xl border bg-card p-4 shadow-soft sm:p-5" data-testid={`stat-${props.label}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-2xl", tone.icon)}>
          <Icon className="size-5" />
        </span>
        {props.badge}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{props.label}</p>
      <p className="font-display text-3xl font-bold tabular-nums sm:text-4xl">
        {props.value.toFixed(1)}
        <span className="ml-1 text-base font-medium text-muted-foreground">{props.unit}</span>
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all duration-700", tone.bar)}
          style={{ width: `${Math.min(100, Math.max(0, props.percent))}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{props.note}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: SoilStatus }) {
  return (
    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", STATUS_STYLE[status])}>
      {status}
    </span>
  );
}

const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  fontSize: 12,
  color: "var(--foreground)",
};
const axisTick = { fontSize: 11, fill: "var(--muted-foreground)" };

function Charts({ readings }: { readings: Reading[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">Soil moisture & water level (%)</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={readings} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="gMoisture" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gWater" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="time" tickFormatter={fmtTime} tick={axisTick} minTickGap={50} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} tick={axisTick} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} labelFormatter={(t) => fmtTime(Number(t))} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="moisture" name="Soil moisture" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#gMoisture)" isAnimationActive={false} />
              <Area type="monotone" dataKey="waterLevel" name="Water level" stroke="var(--chart-2)" strokeWidth={2.5} fill="url(#gWater)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">Temperature (°C) & humidity (%)</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={readings} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="time" tickFormatter={fmtTime} tick={axisTick} minTickGap={50} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} tick={axisTick} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} labelFormatter={(t) => fmtTime(Number(t))} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="temperature" name="Temperature" stroke="var(--chart-3)" strokeWidth={2.5} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="humidity" name="Humidity" stroke="var(--chart-4)" strokeWidth={2.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function IrrigationPanel(props: {
  auto: boolean;
  onToggle: (value: boolean) => void;
  latest: Reading;
  status: SoilStatus;
}) {
  const { auto, latest, status } = props;
  const pumpReason = !auto
    ? "Automatic irrigation is off, so the pump stays off."
    : latest.pumpOn
      ? "Watering until the soil is well moistened."
      : "Waiting — the pump starts when the soil turns dry.";
  return (
    <Panel className="flex flex-col gap-5">
      <div>
        <PanelTitle title="Irrigation control" />
        <button
          type="button"
          role="switch"
          aria-checked={auto}
          aria-label="Automatic irrigation"
          onClick={() => props.onToggle(!auto)}
          className={cn(
            "flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden",
            auto ? "border-transparent bg-field text-primary-foreground" : "bg-muted text-foreground",
          )}
        >
          <span className="min-w-0">
            <span className="block text-sm opacity-80">Automatic irrigation</span>
            <span className="font-display text-2xl font-bold">{auto ? "ON" : "OFF"}</span>
          </span>
          <span
            className={cn(
              "relative h-8 w-14 shrink-0 rounded-full transition-colors",
              auto ? "bg-accent" : "bg-border",
            )}
          >
            <span
              className={cn(
                "absolute top-1 size-6 rounded-full bg-card shadow-sm transition-all",
                auto ? "left-7" : "left-1",
              )}
            />
          </span>
        </button>
      </div>

      <div className="flex items-center gap-4 rounded-2xl border p-4" data-testid="pump-status">
        <span className="relative grid size-12 shrink-0 place-items-center">
          {latest.pumpOn ? (
            <span className="absolute inset-0 animate-ping rounded-full bg-water/30 motion-reduce:hidden" />
          ) : null}
          <span
            className={cn(
              "relative grid size-12 place-items-center rounded-full",
              latest.pumpOn ? "bg-water text-primary-foreground" : "bg-muted text-muted-foreground",
            )}
          >
            <Power className="size-5" />
          </span>
        </span>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Water pump</p>
          <p className="font-display text-xl font-bold">{latest.pumpOn ? "Pump running" : "Pump off"}</p>
          <p className="text-xs text-muted-foreground">{pumpReason}</p>
        </div>
      </div>

      <div data-testid="soil-status">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-medium">Soil status</p>
          <StatusBadge status={status} />
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-center text-xs font-semibold">
          {(["Dry", "Normal", "Wet"] as const).map((s) => (
            <div
              key={s}
              className={cn(
                "rounded-xl py-2 transition-colors",
                s === status ? STATUS_STYLE[s] : "bg-muted text-muted-foreground/70",
              )}
            >
              {s}
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {STATUS_NOTE[status]} Dry below {DRY_BELOW}%, wet above {WET_ABOVE}%.
        </p>
      </div>
    </Panel>
  );
}

function HistoryPanel({ readings }: { readings: Reading[] }) {
  const rows = readings.slice(-10).reverse();
  return (
    <Panel className="lg:col-span-2">
      <PanelTitle title="Sensor monitoring history" hint="Last 10 readings" />
      <div className="-mx-2 overflow-x-auto">
        <Table className="min-w-[560px]">
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead>
              <TableHead>Moisture</TableHead>
              <TableHead>Temp</TableHead>
              <TableHead>Humidity</TableHead>
              <TableHead>Water</TableHead>
              <TableHead>Soil</TableHead>
              <TableHead>Pump</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id} className="tabular-nums">
                <TableCell className="whitespace-nowrap text-muted-foreground">{fmtTime(r.time)}</TableCell>
                <TableCell>{r.moisture.toFixed(1)}%</TableCell>
                <TableCell>{r.temperature.toFixed(1)}°C</TableCell>
                <TableCell>{r.humidity.toFixed(1)}%</TableCell>
                <TableCell>{r.waterLevel.toFixed(1)}%</TableCell>
                <TableCell>
                  <StatusBadge status={soilStatus(r.moisture)} />
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1.5">
                    <span className={cn("size-2 rounded-full", r.pumpOn ? "bg-water" : "bg-border")} />
                    {r.pumpOn ? "On" : "Off"}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Panel>
  );
}

const FORECAST: { icon: LucideIcon; high: number; low: number; rain: number }[] = [
  { icon: CloudSun, high: 30, low: 22, rain: 20 },
  { icon: CloudRain, high: 27, low: 21, rain: 70 },
  { icon: CloudRain, high: 26, low: 21, rain: 60 },
  { icon: Cloud, high: 28, low: 22, rain: 30 },
  { icon: Sun, high: 31, low: 23, rain: 10 },
];

function WeatherPanel({ now }: { now: number }) {
  const day = 24 * 60 * 60 * 1000;
  return (
    <Panel>
      <PanelTitle title="Weather" hint="Sample data" />
      <div className="rounded-2xl bg-field p-5 text-primary-foreground">
        <p className="flex items-center gap-1.5 text-sm opacity-85">
          <MapPin className="size-4" /> Coimbatore, Tamil Nadu
        </p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div>
            <p className="font-display text-5xl font-bold">29°C</p>
            <p className="text-sm opacity-85">Partly cloudy</p>
          </div>
          <CloudSun className="size-16 shrink-0 text-accent" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
          <span className="flex items-center gap-1.5"><Droplets className="size-4" /> 68%</span>
          <span className="flex items-center gap-1.5"><Wind className="size-4" /> 12 km/h</span>
          <span className="flex items-center gap-1.5"><CloudRain className="size-4" /> 40% rain</span>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-5 gap-1.5 text-center">
        {FORECAST.map((f, i) => {
          const Icon = f.icon;
          return (
            <li key={i} className="rounded-xl bg-muted px-1 py-2.5">
              <p className="text-xs text-muted-foreground">
                {new Date(now + (i + 1) * day).toLocaleDateString([], { weekday: "short" })}
              </p>
              <Icon className="mx-auto my-1.5 size-5 text-primary" />
              <p className="text-sm font-semibold">{f.high}°</p>
              <p className="text-xs text-muted-foreground">{f.low}°</p>
              <p className="mt-1 text-[11px] text-water">{f.rain}%</p>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function Index() {
  const { readings, auto, setAuto } = useFarmSimulation();
  const latest = readings[readings.length - 1];

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-field text-primary-foreground">
        <div className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground">
                <Sprout className="size-6" />
              </span>
              <span className="truncate font-display text-lg font-semibold">Smart Agriculture Monitor</span>
            </div>
            <span className="flex shrink-0 items-center gap-2 rounded-full bg-primary-foreground/12 px-3 py-1.5 text-xs font-medium">
              <span className="size-2 animate-pulse rounded-full bg-accent motion-reduce:animate-none" />
              Live
            </span>
          </div>
          <h1 className="mt-10 max-w-2xl text-3xl font-bold sm:text-5xl">
            Your field, <span className="text-accent">at a glance.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm opacity-85 sm:text-base">
            Soil, climate and water readings from Field A, updated every few seconds, with irrigation
            that waters itself when the soil turns dry.
          </p>
        </div>
      </header>

      <main className="mx-auto -mt-16 max-w-7xl space-y-5 px-4 pb-12 sm:px-6 lg:px-8">
        {!latest ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Loading sensor readings">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-3xl border bg-card shadow-soft" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <StatCard
                icon={Sprout}
                label="Soil moisture"
                value={latest.moisture}
                unit="%"
                percent={latest.moisture}
                tone="primary"
                note={STATUS_NOTE[soilStatus(latest.moisture)]}
                badge={<StatusBadge status={soilStatus(latest.moisture)} />}
              />
              <StatCard
                icon={Thermometer}
                label="Temperature"
                value={latest.temperature}
                unit="°C"
                percent={(latest.temperature / 50) * 100}
                tone="sun"
                note="Air temperature at crop level."
              />
              <StatCard
                icon={Droplets}
                label="Humidity"
                value={latest.humidity}
                unit="%"
                percent={latest.humidity}
                tone="soil"
                note="Relative humidity in the field."
              />
              <StatCard
                icon={Waves}
                label="Water level"
                value={latest.waterLevel}
                unit="%"
                percent={latest.waterLevel}
                tone="water"
                note={latest.waterLevel < 25 ? "Tank is running low." : "Tank has enough water."}
              />
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <Panel className="lg:col-span-2">
                <PanelTitle title="Sensor trends" hint={`Updated ${fmtTime(latest.time)}`} />
                <Charts readings={readings} />
              </Panel>
              <IrrigationPanel
                auto={auto}
                onToggle={setAuto}
                latest={latest}
                status={soilStatus(latest.moisture)}
              />
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <HistoryPanel readings={readings} />
              <WeatherPanel now={latest.time} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
