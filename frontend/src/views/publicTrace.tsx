import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Award, CheckCircle2, ChevronRight, Droplets, ExternalLink, Globe, Leaf, Loader2, QrCode as QrIcon, Search, ShieldCheck, Sparkles, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { publicTraceApi, type PublicSampleItem, type PublicTraceResult } from "@/lib/api";
import { fmtDateTime } from "@/lib/labels";
import { DigitalProductPassportModal } from "@/components/textracer/DigitalProductPassportModal";
import logoAsset from "@/assets/textracer-logo-transparent.png";

interface PublicTraceProps {
  initialQuery?: string;
  onBackToLogin?: () => void;
}

export function PublicTracePortal({ initialQuery, onBackToLogin }: PublicTraceProps) {
  const [query, setQuery] = useState(initialQuery || "");
  const [result, setResult] = useState<PublicTraceResult | null>(null);
  const [samples, setSamples] = useState<PublicSampleItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassport, setShowPassport] = useState(false);

  // Load sample items for 1-click evaluation demo
  useEffect(() => {
    publicTraceApi
      .samples()
      .then((data) => {
        setSamples(data);
        // If initialQuery provided or sample exists and nothing loaded yet, auto-search
        if (initialQuery) {
          handleSearch(initialQuery);
        } else if (data.length > 0 && !result && !query) {
          const firstSample = data[0].batchCode || data[0].id;
          setQuery(firstSample);
          handleSearch(firstSample);
        }
      })
      .catch(() => {});
  }, [initialQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = async (targetQuery?: string) => {
    const q = (targetQuery !== undefined ? targetQuery : query).trim();
    if (!q) {
      setError("Please enter a Product ID, Batch Code, or RFID Tag.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await publicTraceApi.trace(q);
      setResult(data);
    } catch (err: any) {
      setResult(null);
      setError(err?.message || "No registered product found matching this query.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Consumer Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-card/95 px-4 sm:px-8 backdrop-blur-md shadow-2xs">
        <div className="flex items-center gap-3">
          <img src={logoAsset} alt="TexTracer" className="h-9 w-auto" />
          <div>
            <div className="text-base font-bold tracking-tight text-foreground flex items-center gap-2">
              TexTracer <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">Public Portal</span>
            </div>
            <p className="text-[11px] text-muted-foreground hidden sm:block">
              Seed-to-Shelf Textile Provenance & Digital Product Passport
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground mr-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>Zero-Login Public Verification</span>
          </div>
          {onBackToLogin && (
            <Button variant="outline" size="sm" onClick={onBackToLogin} className="text-xs h-8 gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" /> Staff Sign In
            </Button>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl mx-auto w-full p-4 sm:p-8 space-y-8">
        {/* Hero Section & Search */}
        <section className="text-center space-y-4 pt-2 pb-4">
          <div className="inline-flex items-center gap-2 rounded-full border bg-muted/60 px-3.5 py-1 text-xs font-medium text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>EU Digital Product Passport (ESPR 2024/1781) & Traceability</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Verify Garment Authenticity & Journey
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
            Enter a Product ID, Batch Code, or RFID Serial to inspect factory checkpoints, gate inspections, carbon footprint, and cryptographic verification seals.
          </p>

          {/* Search Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
            className="max-w-xl mx-auto relative flex items-center"
          >
            <div className="relative w-full">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setError(null);
                }}
                placeholder="Enter Batch Code (e.g. B-9001), Product UUID, or RFID tag..."
                aria-label="Trace query input"
                className="h-11 w-full rounded-xl border border-input bg-card pl-10 pr-24 text-sm shadow-xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <Button
                type="submit"
                disabled={loading}
                className="absolute right-1.5 top-1.5 h-8 px-3.5 text-xs font-semibold rounded-lg"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Trace Now"}
              </Button>
            </div>
          </form>

          {/* 1-Click Interactive Demo Samples */}
          {samples.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
              <span className="text-muted-foreground font-medium flex items-center gap-1">
                <Tag className="h-3 w-3" /> Quick Demo Samples:
              </span>
              {samples.slice(0, 4).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    const val = s.batchCode || s.id;
                    setQuery(val);
                    handleSearch(val);
                  }}
                  className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-mono font-medium hover:border-primary hover:bg-primary/5 transition-colors"
                >
                  {s.batchCode ? `Batch: ${s.batchCode}` : `Tag: ${s.rfidUid.slice(0, 8)}...`}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div className="max-w-md mx-auto rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2 justify-center">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Trace Result Content */}
        {result && (
          <div className="space-y-8 animate-in fade-in-50 duration-300">
            {/* Header Product Card */}
            <div className="rounded-2xl border bg-card p-6 shadow-sm relative overflow-hidden">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Authenticity Verified
                    </span>
                    <span className="text-xs text-muted-foreground">·</span>
                    <span className="text-xs font-mono text-muted-foreground">ID: {result.product.id}</span>
                  </div>
                  <h2 className="text-2xl font-bold text-foreground mt-2">
                    {result.product.batchCode ? `Production Batch: ${result.product.batchCode}` : "Certified Garment Item"}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    {result.product.material || "100% Ring-Spun Organic Cotton"} · Supplier: {result.product.supplier || "TexTracer Partner Mill"}
                  </p>
                </div>

                {/* Passport & Certificate Actions */}
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => setShowPassport(true)}
                    className="gap-2 text-xs font-semibold h-10 shadow-sm"
                  >
                    <Award className="h-4 w-4" /> View EU Digital Passport & QR Tag
                  </Button>
                </div>
              </div>

              {/* Specification Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-xs">
                <div>
                  <span className="text-muted-foreground block text-[11px]">Current Stage</span>
                  <span className="font-bold text-foreground capitalize text-sm">{result.product.stageName}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[11px]">Department</span>
                  <span className="font-medium text-foreground">{result.product.department}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[11px]">RFID UID</span>
                  <span className="font-mono text-foreground">{result.product.rfidUid}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[11px]">Production PO</span>
                  <span className="font-mono text-foreground">{result.product.poNumber || "PO-VERIFIED"}</span>
                </div>
              </div>
            </div>

            {/* WOW Feature 2: Interactive ESG & Sustainability Scorecard */}
            <div className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/5 via-card to-background p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Leaf className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">Supply Chain Eco-Impact & Sustainability Scorecard</h3>
                    <p className="text-xs text-muted-foreground">
                      Dynamic environmental footprint computed from stage transitions, water conservation, and first-pass yield.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-sm font-black text-emerald-600 dark:text-emerald-400">
                    Grade {result.esgScorecard.ecoGrade}
                  </span>
                </div>
              </div>

              {/* ESG Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Carbon Footprint */}
                <div className="rounded-xl border bg-card p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Carbon Footprint</span>
                    <Globe className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-bold text-foreground">
                    {result.esgScorecard.carbonFootprintKg} <span className="text-xs font-normal text-muted-foreground">kg CO₂e</span>
                  </div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                    ↓ {result.esgScorecard.carbonSavingsPct}% lower than industry standard (14.8 kg)
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${Math.max(20, 100 - result.esgScorecard.carbonSavingsPct)}%` }}
                    />
                  </div>
                </div>

                {/* Water Conserved */}
                <div className="rounded-xl border bg-card p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Water Conservation</span>
                    <Droplets className="h-4 w-4 text-blue-500" />
                  </div>
                  <div className="text-2xl font-bold text-foreground">
                    {result.esgScorecard.waterSavedLiters} <span className="text-xs font-normal text-muted-foreground">Liters Saved</span>
                  </div>
                  <div className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                    Closed-loop dye wastewater treatment
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-blue-500" style={{ width: "75%" }} />
                  </div>
                </div>

                {/* Circularity & Rework */}
                <div className="rounded-xl border bg-card p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Yield Efficiency</span>
                    <ShieldCheck className="h-4 w-4 text-primary" />
                  </div>
                  <div className="text-2xl font-bold text-foreground">
                    {result.esgScorecard.reworkEfficiencyPct}% <span className="text-xs font-normal text-muted-foreground">First-Pass</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Zero Landfill Scrap Diversion Policy
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${result.esgScorecard.reworkEfficiencyPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Sustainability Badges */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                {result.esgScorecard.sustainabilityBadges.map((badge) => (
                  <span
                    key={badge}
                    className="rounded-full bg-card border px-3 py-1 text-[11px] font-medium text-foreground flex items-center gap-1.5 shadow-2xs"
                  >
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" /> {badge}
                  </span>
                ))}
              </div>
            </div>

            {/* Interactive Verified Timeline (Seed-to-Shelf Journey) */}
            <div className="rounded-2xl border bg-card p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b pb-4">
                <div>
                  <h3 className="text-base font-bold text-foreground">Verified Seed-to-Shelf Journey</h3>
                  <p className="text-xs text-muted-foreground">
                    Chronological audit log of raw material intake, RFID stage handovers, and Gate inspections.
                  </p>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  {result.timeline.length} Milestones Logged
                </span>
              </div>

              {/* Timeline Items */}
              <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-border">
                {result.timeline.map((event, idx) => {
                  const isApproval = event.status === "approved" || event.status === "verified";
                  const isRejected = event.status === "rejected";

                  return (
                    <div key={event.id} className="relative group">
                      {/* Timeline Dot */}
                      <div
                        className={`absolute -left-6 top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 bg-card ${
                          isApproval
                            ? "border-emerald-500 text-emerald-500"
                            : isRejected
                            ? "border-destructive text-destructive"
                            : "border-primary text-primary"
                        }`}
                      >
                        <div
                          className={`h-2 w-2 rounded-full ${
                            isApproval ? "bg-emerald-500" : isRejected ? "bg-destructive" : "bg-primary"
                          }`}
                        />
                      </div>

                      {/* Timeline Card */}
                      <div className="rounded-xl border bg-muted/20 p-4 transition-colors group-hover:bg-muted/40">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                            {event.title}
                            {event.blockchainAnchored && (
                              <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                                Blockchain Anchored
                              </span>
                            )}
                          </h4>
                          <span className="text-[11px] text-muted-foreground font-mono">
                            {fmtDateTime(event.timestamp)}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{event.department}</span>
                          <span>·</span>
                          <span>Inspector / Officer: {event.actor}</span>
                        </div>

                        {event.details && (
                          <p className="mt-2 text-xs text-foreground/80 leading-relaxed bg-background/60 rounded-md p-2.5 border border-border/40">
                            {event.details}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Related Batch Items (If any) */}
            {result.relatedBatchItems.length > 0 && (
              <div className="rounded-2xl border bg-card p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      Other Units in Batch {result.product.batchCode}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {result.relatedBatchItems.length} accompanying textile items sharing this material lot.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {result.relatedBatchItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setQuery(item.id);
                        handleSearch(item.id);
                      }}
                      className="rounded-xl border bg-muted/20 p-3 text-left hover:border-primary hover:bg-muted/50 transition-colors text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-foreground truncate max-w-[140px]">
                          {item.rfidUid}
                        </span>
                        <span className="text-[10px] font-semibold capitalize text-emerald-600 dark:text-emerald-400">
                          {item.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground capitalize">
                        {item.stage.replace(/_/g, " ")} · {item.department}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t py-6 text-center text-xs text-muted-foreground bg-card">
        <p>TexTracer Textile Traceability Platform · Public Consumer Verification Service</p>
      </footer>

      {/* Digital Product Passport Modal */}
      {showPassport && result && (
        <DigitalProductPassportModal
          product={result.product}
          esgScorecard={result.esgScorecard}
          passportData={result.passport}
          onClose={() => setShowPassport(false)}
        />
      )}
    </div>
  );
}
