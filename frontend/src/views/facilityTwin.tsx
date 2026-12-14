import { useEffect, useState } from "react";
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, ChevronRight, Clock, Cpu, Factory, Play, RefreshCw, ShieldAlert, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { publicTraceApi, type FacilityTwinData } from "@/lib/api";
import { PageIntro, Panel } from "@/components/textracer/ui";
import { toast } from "sonner";

interface FacilityTwinProps {
  onSelectProduct?: (productId: string) => void;
}

export function FacilityTwinView({ onSelectProduct }: FacilityTwinProps) {
  const [data, setData] = useState<FacilityTwinData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStage, setSelectedStage] = useState<string | null>("intake");
  const [simulating, setSimulating] = useState(false);
  const [simStep, setSimStep] = useState(0);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await publicTraceApi.facilityTwin();
      setData(res);
      if (!selectedStage && res.stages[0]) {
        setSelectedStage(res.stages[0].code);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to load facility twin telemetry");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  // Interactive Live Simulation for Demos
  const runSimulation = () => {
    if (simulating) return;
    setSimulating(true);
    setSimStep(0);
    toast.info("Starting live batch traversal simulation across 8 departments...");

    const stagesList = data?.stages.map((s) => s.code) || [
      "intake", "raw_material_1", "design", "manufacturing_1", "manufacturing_2", "production", "stitching", "packaging", "shipping"
    ];

    let current = 0;
    const timer = setInterval(() => {
      current++;
      if (current >= stagesList.length) {
        clearInterval(timer);
        setSimulating(false);
        setSimStep(stagesList.length - 1);
        toast.success("Simulation Complete: Batch successfully passed Gate 3 and dispatched!");
      } else {
        setSimStep(current);
        setSelectedStage(stagesList[current]);
      }
    }, 1200);
  };

  const currentStageDetails = data?.stages.find((s) => s.code === selectedStage);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageIntro
          heading="Factory Digital Twin & Bottleneck Radar"
          subheading="Live architectural telemetry across all 8 textile manufacturing stages, RFID gate scanners and WIP bottlenecks."
        />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="text-xs h-9"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} /> Refresh Telemetry
          </Button>
          <Button
            onClick={runSimulation}
            disabled={simulating}
            className="text-xs h-9 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
          >
            <Play className={`h-3.5 w-3.5 mr-1.5 ${simulating ? "animate-pulse" : ""}`} />
            {simulating ? `Simulating Stage ${simStep + 1}/8...` : "Run Batch Simulation"}
          </Button>
        </div>
      </div>

      {/* Real-time KPI Bar */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Plant Load</span>
            <Factory className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {data?.kpis.total ?? 0} <span className="text-xs font-normal text-muted-foreground">items registered</span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            {data?.kpis.active ?? 0} active WIP
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Rework Queue</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {data?.kpis.rework ?? 0} <span className="text-xs font-normal text-muted-foreground">in correction</span>
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">Gate 2 Non-conformance</div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Bottleneck Status</span>
            <Activity className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {data?.stalledItems.length === 0 ? "Normal" : `${data?.stalledItems.length} Stalled`}
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">
            {data?.stalledItems.length === 0 ? "All stages within SLA" : "Requires stage rebalancing"}
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Dispatched / Ready</span>
            <CheckCircle2 className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {data?.kpis.completed ?? 0} <span className="text-xs font-normal text-muted-foreground">units</span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Gate 3 Outbound Passed</div>
        </div>
      </div>

      {/* Main Digital Twin Interactive Schematic */}
      <Panel
        title="Interactive Plant Floor Flow Map"
        subtitle="Click any department room to inspect live RFID reader devices, dwell times, and bottleneck diagnostics."
      >
        <div className="relative rounded-2xl border bg-muted/20 p-6 overflow-x-auto">
          {/* Simulation Journey Route Indicator */}
          {simulating && (
            <div className="absolute top-4 right-4 flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs text-primary font-medium animate-pulse">
              <Zap className="h-3.5 w-3.5" /> Live RFID Simulation Active
            </div>
          )}

          {/* Department Schematic Grid */}
          <div className="min-w-[850px] grid grid-cols-4 gap-4">
            {data?.stages.map((st, idx) => {
              const isSelected = selectedStage === st.code;
              const isSimActive = simulating && simStep === idx;
              const isBottleneck = st.health === "bottleneck";
              const isCongested = st.health === "congested";

              return (
                <div
                  key={st.code}
                  onClick={() => setSelectedStage(st.code)}
                  className={`group relative cursor-pointer rounded-xl border p-4 transition-all duration-300 ${
                    isSelected
                      ? "border-primary bg-primary/5 shadow-md scale-[1.02]"
                      : "border-border/80 bg-card hover:border-primary/50 hover:bg-muted/30"
                  } ${
                    isSimActive ? "ring-2 ring-primary ring-offset-2 animate-pulse bg-primary/10" : ""
                  } ${
                    isBottleneck
                      ? "border-destructive/60 bg-destructive/5"
                      : isCongested
                      ? "border-amber-500/60 bg-amber-500/5"
                      : ""
                  }`}
                >
                  {/* Step Number & Health Badge */}
                  <div className="flex items-center justify-between">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted font-mono text-[11px] font-bold text-foreground group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      {st.seq}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        isBottleneck
                          ? "bg-destructive/15 text-destructive animate-pulse"
                          : isCongested
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {isBottleneck ? "Bottleneck" : isCongested ? "Congested" : "Optimal"}
                    </span>
                  </div>

                  {/* Room Title */}
                  <div className="mt-3">
                    <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors capitalize">
                      {st.department}
                    </h4>
                    <p className="text-[11px] font-mono text-muted-foreground">{st.code}</p>
                  </div>

                  {/* WIP & Readers telemetry */}
                  <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-muted-foreground block text-[10px]">WIP Count</span>
                      <span className="font-bold text-foreground text-sm">{st.wip} items</span>
                    </div>
                    <div className="text-right">
                      <span className="text-muted-foreground block text-[10px]">SLA Target</span>
                      <span className="font-mono text-muted-foreground">{st.slaMinutes}m</span>
                    </div>
                  </div>

                  {/* Reader Devices count */}
                  <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <Cpu className="h-3 w-3 text-primary" />
                    <span>{st.readers.length} RFID Reader Station{st.readers.length > 1 ? "s" : ""}</span>
                  </div>

                  {/* Visual Simulation Tag Animation */}
                  {isSimActive && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary text-primary-foreground px-2.5 py-0.5 text-[10px] font-bold shadow-lg flex items-center gap-1 animate-bounce">
                      <Sparkles className="h-2.5 w-2.5" /> Tag Scanned
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Panel>

      {/* Selected Department Diagnostics */}
      {currentStageDetails && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 rounded-xl border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground capitalize">
                  {currentStageDetails.department} (Stage #{currentStageDetails.seq})
                </h3>
                <p className="text-xs text-muted-foreground">Code: {currentStageDetails.code} · Operational Stage Telemetry</p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                  currentStageDetails.health === "bottleneck"
                    ? "bg-destructive/15 text-destructive"
                    : currentStageDetails.health === "congested"
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {currentStageDetails.health} Flow
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="rounded-lg bg-muted/40 p-3">
                <span className="text-[11px] text-muted-foreground block">Active In-Station Items</span>
                <span className="text-xl font-bold text-foreground">{currentStageDetails.wip}</span>
              </div>
              <div className="rounded-lg bg-muted/40 p-3">
                <span className="text-[11px] text-muted-foreground block">Rework / Defect Items</span>
                <span className="text-xl font-bold text-amber-600 dark:text-amber-400">
                  {currentStageDetails.rework_count}
                </span>
              </div>
              <div className="rounded-lg bg-muted/40 p-3">
                <span className="text-[11px] text-muted-foreground block">Stage SLA Threshold</span>
                <span className="text-xl font-bold text-foreground">{currentStageDetails.slaMinutes} min</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Provisioned RFID Scanner Stations
              </h4>
              <div className="space-y-2">
                {currentStageDetails.readers.length > 0 ? (
                  currentStageDetails.readers.map((r) => (
                    <div key={r.code} className="flex items-center justify-between rounded-lg border bg-muted/20 p-2.5 text-xs">
                      <div className="flex items-center gap-2">
                        <Cpu className="h-4 w-4 text-primary" />
                        <span className="font-mono font-medium text-foreground">{r.code}</span>
                      </div>
                      <span className={`flex items-center gap-1 font-medium ${r.active ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                        <span className={`h-2 w-2 rounded-full ${r.active ? "bg-emerald-500 animate-pulse" : "bg-muted"}`} />
                        {r.active ? "Online / Receiving" : "Standby"}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground italic">No physical fixed readers bound directly to this stage.</p>
                )}
              </div>
            </div>
          </div>

          {/* Stalled Items Alert Panel */}
          <div className="rounded-xl border bg-card p-5 space-y-4">
            <div className="flex items-center gap-2 text-foreground font-bold text-sm">
              <ShieldAlert className="h-4 w-4 text-destructive" /> Stalled Stage Alerts
            </div>
            <p className="text-xs text-muted-foreground">
              Batches that have stayed longer than the allowed stage SLA without an automated RFID scan.
            </p>

            <div className="space-y-2 max-h-[220px] overflow-y-auto">
              {data?.stalledItems && data.stalledItems.length > 0 ? (
                data.stalledItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onSelectProduct?.(item.id)}
                    className="cursor-pointer rounded-lg border border-destructive/20 bg-destructive/5 p-2.5 text-xs hover:bg-destructive/10 transition-colors"
                  >
                    <div className="flex items-center justify-between font-mono font-bold text-foreground">
                      <span>{item.batchCode || item.rfidUid}</span>
                      <span className="text-[10px] text-destructive uppercase">Stalled</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="capitalize">{item.stage.replace(/_/g, " ")}</span>
                      <span>Idle {Math.round(item.idleSeconds / 60)}m</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center p-6 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                  <CheckCircle2 className="h-6 w-6 text-emerald-500 mb-1" />
                  No stalled items currently detected in the facility.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
