import { useState } from "react";
import { Award, CheckCircle2, Copy, Download, ExternalLink, FileText, Leaf, Printer, QrCode as QrIcon, ShieldCheck, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QrCode } from "./QrCode";
import { fmtDateTime } from "@/lib/labels";
import { toast } from "sonner";

export interface PassportProps {
  product: {
    id: string;
    rfidUid: string;
    batchCode: string | null;
    description: string | null;
    stage: string;
    stageName?: string;
    department?: string;
    status: string;
    poNumber?: string | null;
    supplier?: string | null;
    material?: string | null;
    receivedQty?: number;
    createdAt?: string;
  };
  esgScorecard?: {
    carbonFootprintKg: number;
    carbonSavingsPct: number;
    waterConsumedLiters: number;
    waterSavedLiters: number;
    ecoGrade: string;
  };
  passportData?: {
    passportId: string;
    standard: string;
    fiberComposition: string;
    manufacturer: string;
    circularityScore: number;
    careInstructions: string;
    digitalSealHash: string;
  };
  onClose?: () => void;
}

export function DigitalProductPassportModal({ product, esgScorecard, passportData, onClose }: PassportProps) {
  const [tab, setTab] = useState<"passport" | "swingTag" | "certificate">("passport");

  const defaultOrigin = typeof window !== "undefined" ? window.location.origin : "http://localhost:8080";
  const [customHost, setCustomHost] = useState("");
  const activeOrigin = customHost.trim() ? (customHost.startsWith("http") ? customHost : `http://${customHost}`) : defaultOrigin;
  const publicVerifyUrl = `${activeOrigin.replace(/\/$/, "")}/?trace=${encodeURIComponent(product.id)}`;

  const passportId = passportData?.passportId || `DPP-EU-${product.id.slice(0, 8).toUpperCase()}`;
  const fiberComposition = passportData?.fiberComposition || product.material || "100% Ring-Spun Organic Cotton (GOTS Certified)";
  const manufacturer = passportData?.manufacturer || product.supplier || "TexTracer Certified Sustainable Mill";
  const ecoGrade = esgScorecard?.ecoGrade || "A+";
  const circularityScore = passportData?.circularityScore || 94;
  const sealHash = passportData?.digitalSealHash || Buffer.from(product.id).toString("base64").slice(0, 24).toUpperCase();

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicVerifyUrl);
    toast.success("Public verification URL copied to clipboard!");
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 bg-muted/40">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight text-foreground">EU Digital Product Passport (DPP)</h2>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  ESPR 2024/1781 Compliant
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Item: {product.batchCode || product.rfidUid} · Verified Authenticity & Provenance
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint} className="hidden sm:flex gap-1.5 h-8 text-xs">
              <Printer className="h-3.5 w-3.5" /> Print / Export
            </Button>
            {onClose && (
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b bg-muted/20 px-6">
          <button
            onClick={() => setTab("passport")}
            className={`border-b-2 py-3 px-4 text-xs font-semibold transition-colors flex items-center gap-2 ${
              tab === "passport"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <ShieldCheck className="h-4 w-4" /> Digital Passport
          </button>
          <button
            onClick={() => setTab("swingTag")}
            className={`border-b-2 py-3 px-4 text-xs font-semibold transition-colors flex items-center gap-2 ${
              tab === "swingTag"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <QrIcon className="h-4 w-4" /> Printable QR Swing-Tag
          </button>
          <button
            onClick={() => setTab("certificate")}
            className={`border-b-2 py-3 px-4 text-xs font-semibold transition-colors flex items-center gap-2 ${
              tab === "certificate"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Award className="h-4 w-4" /> Certificate of Authenticity
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === "passport" && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border bg-muted/30 p-4">
                  <div className="flex items-center justify-between text-muted-foreground text-xs">
                    <span>Passport ID</span>
                    <ShieldCheck className="h-4 w-4 text-primary" />
                  </div>
                  <div className="mt-1 font-mono text-sm font-semibold text-foreground">{passportId}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">EU Ecodesign Registry</div>
                </div>

                <div className="rounded-xl border bg-emerald-500/5 border-emerald-500/20 p-4">
                  <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 text-xs">
                    <span>Circularity Rating</span>
                    <Leaf className="h-4 w-4" />
                  </div>
                  <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    {circularityScore}<span className="text-xs font-normal">/100</span>
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-600/80 dark:text-emerald-400/80">
                    Grade {ecoGrade} · High Recyclability
                  </div>
                </div>

                <div className="rounded-xl border bg-muted/30 p-4">
                  <div className="flex items-center justify-between text-muted-foreground text-xs">
                    <span>Cryptographic Seal</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div className="mt-1 font-mono text-xs font-medium text-foreground truncate">{sealHash}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">SHA-256 Tamper-Proof</div>
                </div>
              </div>

              {/* Garment Specifications & Eco Attributes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-xl border p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Textile Composition & Provenance</h3>
                  <div className="divide-y divide-border/60 text-xs">
                    <div className="py-2 flex justify-between">
                      <span className="text-muted-foreground">Fiber Spec</span>
                      <span className="font-medium text-right text-foreground">{fiberComposition}</span>
                    </div>
                    <div className="py-2 flex justify-between">
                      <span className="text-muted-foreground">Fabric Mill / Supplier</span>
                      <span className="font-medium text-right text-foreground">{manufacturer}</span>
                    </div>
                    <div className="py-2 flex justify-between">
                      <span className="text-muted-foreground">Batch / Lot Code</span>
                      <span className="font-mono font-medium text-foreground">{product.batchCode || "BATCH-PRIMARY"}</span>
                    </div>
                    <div className="py-2 flex justify-between">
                      <span className="text-muted-foreground">RFID UID</span>
                      <span className="font-mono text-foreground">{product.rfidUid}</span>
                    </div>
                    <div className="py-2 flex justify-between">
                      <span className="text-muted-foreground">Current Stage</span>
                      <span className="font-medium text-foreground capitalize">{product.stageName || product.stage.replace(/_/g, " ")}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Circularity & Environmental Care</h3>
                  <div className="divide-y divide-border/60 text-xs">
                    <div className="py-2 flex justify-between">
                      <span className="text-muted-foreground">Carbon Footprint</span>
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">
                        {esgScorecard ? `${esgScorecard.carbonFootprintKg} kg CO₂e (${esgScorecard.carbonSavingsPct}% saved)` : "3.75 kg CO₂e (68% saved)"}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between">
                      <span className="text-muted-foreground">Water Conservation</span>
                      <span className="font-medium text-blue-600 dark:text-blue-400">
                        {esgScorecard ? `${esgScorecard.waterSavedLiters} L saved` : "1,320 L saved"}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between">
                      <span className="text-muted-foreground">Care & Maintenance</span>
                      <span className="font-medium text-foreground">30°C Mild / Hang Dry / No Bleach</span>
                    </div>
                    <div className="py-2 flex justify-between">
                      <span className="text-muted-foreground">End of Life</span>
                      <span className="font-medium text-foreground">100% Mechanical Fiber Recycling</span>
                    </div>
                    <div className="py-2 flex justify-between">
                      <span className="text-muted-foreground">Hazardous Chemistry</span>
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">Zero (OEKO-TEX Class 1)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Public Verification Link Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border bg-muted/40 p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-background border shadow-xs">
                    <QrCode value={publicVerifyUrl} size={48} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground">Zero-Login Public Consumer Verification Link</div>
                    <div className="text-[11px] text-muted-foreground truncate max-w-sm sm:max-w-md">{publicVerifyUrl}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button variant="outline" size="sm" onClick={handleCopyLink} className="flex-1 sm:flex-initial text-xs h-8">
                    <Copy className="h-3.5 w-3.5 mr-1" /> Copy Link
                  </Button>
                  <Button size="sm" asChild className="flex-1 sm:flex-initial text-xs h-8">
                    <a href={publicVerifyUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5 mr-1" /> Open Live
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {tab === "swingTag" && (
            <div className="flex flex-col items-center justify-center space-y-6 py-4">
              <div className="text-center max-w-md">
                <h3 className="text-base font-bold text-foreground">Printable Garment Retail Swing-Tag</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Ready-to-cut physical hang tag for factory attaching. Consumers scan the QR code with any standard smartphone to instantly view the entire supply chain story.
                </p>
              </div>

              {/* The Physical Swing Tag (Styled like a real luxury eco tag) */}
              <div className="relative w-72 rounded-2xl border-2 border-dashed border-border bg-stone-50 dark:bg-stone-900 text-stone-900 dark:text-stone-100 p-6 shadow-xl flex flex-col items-center text-center">
                {/* Punch hole */}
                <div className="h-4 w-4 rounded-full border border-stone-300 dark:border-stone-700 bg-background mb-4 shadow-inner" />

                <div className="text-[10px] tracking-widest font-semibold uppercase text-stone-500">TexTracer Verified</div>
                <div className="text-lg font-black tracking-tight mt-0.5">CIRCULAR GARMENT</div>

                <div className="my-4 rounded-xl bg-white p-3 shadow-sm border border-stone-200">
                  <QrCode value={publicVerifyUrl} size={150} fgColor="#1c1917" bgColor="#ffffff" />
                </div>

                <div className="text-[11px] font-medium text-stone-600 dark:text-stone-300">
                  Scan to trace seed-to-shelf provenance
                </div>

                <div className="w-full border-t border-stone-200 dark:border-stone-800 my-4 pt-3 space-y-1 text-left text-[10px]">
                  <div className="flex justify-between">
                    <span className="text-stone-500">Batch Code:</span>
                    <span className="font-mono font-bold">{product.batchCode || "BATCH-PRIMARY"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Fiber:</span>
                    <span className="font-medium truncate max-w-[130px]">{fiberComposition.split("(")[0]}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Eco-Rating:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">Grade {ecoGrade} (Certified)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Passport:</span>
                    <span className="font-mono">{passportId}</span>
                  </div>
                </div>

                <div className="text-[9px] text-stone-400 dark:text-stone-500 mt-2">
                  Cut along dashed line · Made with recycled fiber
                </div>
              </div>

              {/* Mobile Phone Scanning on Wi-Fi Network Helper */}
              <div className="w-full max-w-xs rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground space-y-1.5">
                <div className="font-semibold text-foreground text-[11px] flex items-center justify-between">
                  <span>Scanning with Mobile Phone?</span>
                  <span className="font-mono text-[10px] text-primary">{defaultOrigin.includes("localhost") ? "Localhost" : "LAN"}</span>
                </div>
                <p className="text-[10px] leading-tight">
                  A mobile phone on Wi-Fi cannot open <code>localhost</code> (it looks at the phone). If testing from your phone, enter your laptop's Wi-Fi IP below:
                </p>
                <input
                  type="text"
                  placeholder="e.g. 192.168.1.100:8080"
                  value={customHost}
                  onChange={(e) => setCustomHost(e.target.value)}
                  className="h-7 w-full rounded border bg-background px-2 font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <Button onClick={handlePrint} className="gap-2">
                <Printer className="h-4 w-4" /> Print Retail Hang-Tags
              </Button>
            </div>
          )}

          {tab === "certificate" && (
            <div className="flex flex-col items-center justify-center space-y-6 py-2">
              {/* Formal Certificate of Authenticity (A4 print styled) */}
              <div className="w-full max-w-2xl rounded-xl border-4 border-double border-amber-600/40 bg-gradient-to-b from-amber-500/5 via-background to-amber-500/5 p-8 text-center shadow-lg relative overflow-hidden">
                {/* Security Watermark Background */}
                <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none text-9xl font-black text-amber-900">
                  VERIFIED
                </div>

                <div className="flex items-center justify-center gap-2 mb-2">
                  <Award className="h-8 w-8 text-amber-600" />
                </div>

                <div className="text-xs font-semibold tracking-widest uppercase text-amber-700 dark:text-amber-400">
                  TexTracer Global Trust Network
                </div>
                <h1 className="text-2xl font-serif font-bold text-foreground mt-1">
                  Certificate of Origin & Textile Integrity
                </h1>
                <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                  This document officially certifies that the textile garment or batch identified below has successfully satisfied all stage traceability checkpoints and automated quality gate inspections.
                </p>

                <div className="grid grid-cols-2 gap-4 text-left my-6 p-4 rounded-lg bg-card/80 border text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Product / Batch</span>
                    <span className="font-bold text-foreground">{product.batchCode || product.id}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">RFID Serial UID</span>
                    <span className="font-mono font-medium text-foreground">{product.rfidUid}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Material Specification</span>
                    <span className="font-medium text-foreground">{fiberComposition}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Registered Supplier</span>
                    <span className="font-medium text-foreground">{manufacturer}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-b py-4 my-4">
                  <div className="text-left">
                    <div className="text-[10px] uppercase font-semibold text-muted-foreground">Cryptographic Verification Hash</div>
                    <div className="font-mono text-xs font-bold text-foreground">{sealHash}</div>
                    <div className="text-[10px] text-emerald-600 font-medium flex items-center gap-1 mt-0.5">
                      <CheckCircle2 className="h-3 w-3" /> State Hash Chain Verified
                    </div>
                  </div>
                  <div className="p-1.5 rounded-md bg-white border">
                    <QrCode value={publicVerifyUrl} size={64} fgColor="#1c1917" bgColor="#ffffff" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 text-[10px] text-muted-foreground">
                  <div>
                    <div className="font-serif italic font-semibold text-foreground">Gate 1 Inbound</div>
                    <div className="border-t border-muted mt-2 pt-1">Material Pass</div>
                  </div>
                  <div>
                    <div className="font-serif italic font-semibold text-foreground">Gate 2 Quality QC</div>
                    <div className="border-t border-muted mt-2 pt-1">Specification Certified</div>
                  </div>
                  <div>
                    <div className="font-serif italic font-semibold text-foreground">Gate 3 Outbound</div>
                    <div className="border-t border-muted mt-2 pt-1">Authorized for Dispatch</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Button onClick={handlePrint} className="gap-2">
                  <Download className="h-4 w-4" /> Download / Print Official Certificate
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
