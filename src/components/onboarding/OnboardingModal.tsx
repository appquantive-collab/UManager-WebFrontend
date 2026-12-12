import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Factory,
  Globe,
  Phone,
  Loader2,
  Mic,
  PackagePlus,
  RotateCcw,
  Scale,
  ReceiptText,
  Settings2,
  Sparkles,
  Square,
  Store,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/Button";
import { TRADE_UNITS, planSetups, researchTrade, saveOnboarding, personalizeDashboard, understandBusiness, type TradeUnit } from "../../lib/tenants-api";
import type { AppSetup, BusinessCategory, BusinessRole, OnlineChannel, OrderVolume } from "../../lib/auth-api";
import { categoryGroups } from "../../lib/business-categories";
import { categoryLabel, orderVolumeLabel } from "../../lib/onboarding-labels";
import {
  TEMPLATES,
  buildAppSetup,
  goalsFor,
  starterCategoriesFor,
  suggestTemplates,
  type SetupAnswers,
  type TemplateKey,
} from "../../lib/business-templates";
import { GSTIN_PATTERN } from "../../lib/gst-states";
import { transcribeVoice, useVoiceRecorder, voiceRecordingSupported } from "../../lib/speech";
import { useNewSaleModalStore } from "../../lib/new-sale-store";
import { errorMessage } from "../../lib/api-errors";
import { ApiError } from "../../lib/api";
import { showError } from "../../lib/toast";
import type { SupportedLanguageCode } from "../../lib/i18n";
import { useDisplayStore, type TextSize } from "../../lib/display-settings";
import { enablePush, pushState, type PushState } from "../../lib/push";

type Step = "work" | "role" | "trade" | "online" | "gst" | "size" | "plans" | "prefs" | "saving" | "done";
const QUESTION_STEPS: Step[] = ["work", "role", "trade", "online", "gst", "size", "plans", "prefs"];

/** Units shown first on the buy/sell step; the rest open with "more". */
const COMMON_UNITS: TradeUnit[] = ["pcs", "kg", "meter", "than", "roll", "litre", "box", "dozen", "bag", "packet"];

/** A ready-made way of buying and selling; several units on a side make a combination. */
interface TradePattern {
  buy: TradeUnit[];
  sell: TradeUnit[];
  /** Usual size of a buy unit in the main sell unit, where it's standard (1 dozen = 12 piece). */
  factor?: Partial<Record<TradeUnit, number>>;
}

const TRADE_PATTERNS: TradePattern[] = [
  { buy: ["than", "kg"], sell: ["meter"] },
  { buy: ["than", "roll"], sell: ["meter", "pcs"] },
  { buy: ["roll"], sell: ["meter"] },
  { buy: ["bag"], sell: ["kg", "gram"], factor: { bag: 25 } },
  { buy: ["carton"], sell: ["packet", "pcs"] },
  { buy: ["box", "dozen"], sell: ["pcs"], factor: { dozen: 12 } },
  { buy: ["dozen"], sell: ["pcs", "pair"], factor: { dozen: 12 } },
  { buy: ["box"], sell: ["sqft", "box"] },
  { buy: ["kg", "quintal"], sell: ["kg", "gram"], factor: { quintal: 100 } },
  { buy: ["litre"], sell: ["litre"] },
  { buy: ["pcs"], sell: ["pcs"] },
];

const EXAMPLES = ["kirana", "wholesale", "namkeen", "medical", "mobile", "garments"] as const;

const ROLE_OPTIONS: { value: BusinessRole; icon: LucideIcon }[] = [
  { value: "retailer", icon: Store },
  { value: "trader", icon: Truck },
  { value: "manufacturer", icon: Factory },
];

const ONLINE_OPTIONS: OnlineChannel[] = ["phone", "social", "website", "marketplace"];
const ORDER_VOLUMES: OrderVolume[] = ["lt_100", "100_500", "500_2000", "gt_2000"];
const STAFF_OPTIONS = [
  { key: "justMe", value: 1 },
  { key: "small", value: 3 },
  { key: "medium", value: 10 },
  { key: "large", value: 25 },
];
const GODOWN_OPTIONS = [
  { key: "one", value: 1 },
  { key: "few", value: 2 },
  { key: "many", value: 4 },
];

const TEMPLATE_ICONS: Record<TemplateKey, LucideIcon> = {
  kirana_counter: Store,
  retail_gst: ReceiptText,
  wholesale_trader: Truck,
  manufacturer: Factory,
  medical_store: PackagePlus,
  mobile_electronics: Settings2,
  fashion_store: Sparkles,
  online_seller: Globe,
};

/** One setup the owner can pick on the last step. */
interface SetupOption {
  id: string;
  /** Standard setup it's closest to (for the icon). */
  base: TemplateKey;
  name: string;
  tagline: string;
  points: string[];
  appSetup: AppSetup;
  categories: string[];
}

const isTemplateKey = (key: string): key is TemplateKey => key in TEMPLATES;

/**
 * Business setup, one question at a time: what they do (typed, spoken or
 * picked) → how they sell → online → GST → size → setups that Munshi AI writes
 * for this business from those answers (fixed ready-made setups if AI is down).
 */
export function OnboardingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <SetupFlow onClose={onClose} />;
}

function SetupFlow({ onClose }: { onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const openNewSale = useNewSaleModalStore((s) => s.openModal);
  const language = (i18n.resolvedLanguage ?? "hi-Latn") as SupportedLanguageCode;

  const [step, setStep] = useState<Step>("work");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<BusinessCategory | null>(null);
  const [showList, setShowList] = useState(false);
  const [summary, setSummary] = useState("");
  const [needs, setNeeds] = useState<SetupAnswers["needs"]>({ batch: false, serial: false, variants: false, rawMaterials: false });
  const [roles, setRoles] = useState<BusinessRole[]>([]);
  const [online, setOnline] = useState<OnlineChannel[] | null>(null);
  const [storeUrl, setStoreUrl] = useState("");
  const [hasGst, setHasGst] = useState<boolean | null | undefined>(undefined);
  const [gstin, setGstin] = useState("");
  const [orderVolume, setOrderVolume] = useState<OrderVolume>("lt_100");
  const [staffCount, setStaffCount] = useState(1);
  const [warehouseCount, setWarehouseCount] = useState(1);
  const [chosenId, setChosenId] = useState<string | null>(null);
  // Munshi AI's setups, and the answers they were made for (redone if answers change).
  const [aiSetups, setAiSetups] = useState<SetupOption[] | null>(null);
  const [plannedFor, setPlannedFor] = useState("");
  const [transcribing, setTranscribing] = useState(false);
  // How they buy and sell: Munshi AI's first guess (looked up for this trade), then the owner's own.
  // Several units allowed on each side (thaan and kilo in; meter and cut piece out); the first is the main one.
  const [buyUnits, setBuyUnits] = useState<TradeUnit[]>([]);
  const [sellUnits, setSellUnits] = useState<TradeUnit[]>([]);
  // Rough size of each buy unit in the main sell unit: { than: "40", kg: "7" }.
  const [factors, setFactors] = useState<Record<string, string>>({});
  const [tradeNotes, setTradeNotes] = useState("");
  const [tradeHint, setTradeHint] = useState("");
  const [suggested, setSuggested] = useState<TradePattern | null>(null);
  const [tradeFor, setTradeFor] = useState("");
  const [allUnits, setAllUnits] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [step]);

  const recorder = useVoiceRecorder(() => showError(t("setup.work.micError")));

  const understand = useMutation({
    mutationFn: () => understandBusiness(description.trim(), language),
    onSuccess: (u) => {
      if (!category) setCategory(u.category);
      setRoles((current) => (current.length ? current : u.roles));
      setNeeds(u.needs);
      setSummary(u.summary);
      setStep("role");
    },
    // AI being down must never block setup: carry on with what they picked.
    onError: () => setStep("role"),
  });

  const tradeInput = () => ({ description: description.trim() || undefined, category, roles, language });

  const trade = useMutation({
    mutationFn: () => researchTrade(tradeInput()),
    onSuccess: ({ trade: found }) => {
      const pattern: TradePattern = {
        buy: found.buyUnits?.length ? found.buyUnits : [found.buyUnit],
        sell: found.sellUnits?.length ? found.sellUnits : [found.sellUnit],
        factor: found.factor ? { [found.buyUnit]: found.factor } : undefined,
      };
      setSuggested(pattern);
      applyPattern(pattern);
      setTradeHint(found.note);
      setStep("trade");
    },
    // AI being down must never block setup: they pick the units themselves.
    onError: () => {
      setTradeFor("");
      setStep("trade");
    },
  });

  function applyPattern(p: TradePattern) {
    setBuyUnits(p.buy);
    setSellUnits(p.sell);
    setFactors(Object.fromEntries(Object.entries(p.factor ?? {}).map(([u, f]) => [u, String(f)])));
  }

  /** Tap a unit: add it (the first picked stays the main one) or take it off. */
  const toggleUnit = (list: TradeUnit[], set: (next: TradeUnit[]) => void, unit: TradeUnit) =>
    set(list.includes(unit) ? list.filter((u) => u !== unit) : [...list, unit]);

  const mainSell = sellUnits[0];
  // Buy units that need a size in the main sell unit (1 thaan = ? meter).
  const sizedBuyUnits = buyUnits.filter((u) => mainSell && u !== mainSell);
  const tradeAnswer = () => {
    const [buyUnit] = buyUnits;
    if (!buyUnit || !mainSell) return undefined;
    const conversions = sizedBuyUnits
      .map((unit) => ({ unit, factor: Number(factors[unit]) }))
      .filter((c) => Number.isFinite(c.factor) && c.factor > 0);
    return {
      buyUnit,
      sellUnit: mainSell,
      factor: conversions.find((c) => c.unit === buyUnit)?.factor ?? null,
      buyUnits,
      sellUnits,
      conversions,
      notes: tradeNotes.trim() || null,
    };
  };
  const unitName = (u: string) => t(`setup.trade.units.${u}`, { defaultValue: u });
  const patternLabel = (p: TradePattern) => `${p.buy.map(unitName).join(" / ")} → ${p.sell.map(unitName).join(" / ")}`;
  const samePattern = (p: TradePattern) => p.buy.join() === buyUnits.join() && p.sell.join() === sellUnits.join();
  const patterns = suggested ? [suggested, ...TRADE_PATTERNS.filter((p) => patternLabel(p) !== patternLabel(suggested))] : TRADE_PATTERNS;

  const planInput = () => ({ ...currentAnswers(), description: description.trim() || undefined, orderVolume, trade: tradeAnswer(), language });

  const plan = useMutation({
    mutationFn: () => planSetups(planInput()),
    onSuccess: (res) => {
      if (!res.setups) setPlannedFor(""); // AI had nothing: try again next time
      setAiSetups(
        res.setups
          ? res.setups.map((s, i) => {
              const base: TemplateKey = isTemplateKey(s.base) ? s.base : "retail_gst";
              // ":" would be read as an i18n namespace where the name is shown later.
              const name = s.name.replace(/:/g, " -").slice(0, 40);
              return {
                id: `ai-${i}`,
                base,
                name,
                tagline: s.tagline,
                points: s.points,
                appSetup: { template: name, defaultBillType: s.defaultBillType, features: s.features },
                categories: s.categories.length ? s.categories : starterCategoriesFor(category, base),
              };
            })
          : null
      );
      setChosenId(null);
      setStep("plans");
    },
    // AI being down must never block setup: show the ready-made setups.
    onError: () => {
      setAiSetups(null);
      setChosenId(null);
      setPlannedFor(""); // try Munshi AI again next time
      setStep("plans");
    },
  });

  const save = useMutation({
    mutationFn: async (option: SetupOption) => {
      const appSetup = option.appSetup;
      await saveOnboarding({
        category: category ?? "other",
        customerType: roles.includes("retailer") && roles.length === 1 ? "retail" : roles.includes("retailer") ? "both" : "wholesale",
        orderVolume,
        warehouseCount,
        staffCount,
        goals: goalsFor(appSetup),
        description: description.trim() || undefined,
        roles,
        sellsOnline: online ?? [],
        onlineStoreUrl: storeUrl.trim() || undefined,
        hasGst: hasGst ?? null,
        gstin: hasGst && GSTIN_PATTERN.test(gstin) ? gstin : undefined,
        appSetup,
        starterCategories: option.categories,
        trade: tradeAnswer(),
      });
      try {
        await personalizeDashboard();
      } catch {
        // Dashboard wording is a nice-to-have; setup has already been saved.
      }
    },
    onMutate: () => setStep("saving"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setStep("done");
    },
    onError: (err) => {
      showError(errorMessage(err, t));
      setStep("prefs");
    },
  });

  function currentAnswers(): SetupAnswers {
    return { category, roles, needs, sellsOnline: online ?? [], hasGst: hasGst ?? null, staffCount, warehouseCount };
  }

  // Ready-made setups: shown when Munshi AI couldn't write any.
  const fixedOptions: SetupOption[] = suggestTemplates(currentAnswers()).map((key) => ({
    id: key,
    base: key,
    name: t(`setupTemplates.${key}.name`),
    tagline: t(`setupTemplates.${key}.tagline`),
    points: TEMPLATES[key].points.map((p) => t(`setupTemplates.points.${p}`)),
    appSetup: buildAppSetup(key, currentAnswers()),
    categories: starterCategoriesFor(category, key),
  }));
  const options = aiSetups ?? fixedOptions;
  const chosen = options.find((o) => o.id === chosenId) ?? options[0];
  const stepIndex = QUESTION_STEPS.indexOf(step);
  const gstinInvalid = hasGst === true && gstin !== "" && !GSTIN_PATTERN.test(gstin);

  const toggleMic = async () => {
    if (!recorder.recording) {
      void recorder.start();
      return;
    }
    const clip = await recorder.stop();
    if (!clip || clip.durationMs < 600) return;
    setTranscribing(true);
    try {
      const text = await transcribeVoice(clip.blob, language, "text", { purpose: "business", durationMs: clip.durationMs });
      if (text.trim()) setDescription((d) => (d ? `${d} ${text.trim()}` : text.trim()));
    } catch (err) {
      showError(err instanceof ApiError && err.code ? errorMessage(err, t) : t("setup.work.micError"));
    } finally {
      setTranscribing(false);
    }
  };

  const back = () => {
    const i = QUESTION_STEPS.indexOf(step);
    if (i > 0) setStep(QUESTION_STEPS[i - 1]);
  };

  const next = () => {
    if (step === "work") {
      if (description.trim().length >= 2) understand.mutate();
      else setStep("role");
      return;
    }
    if (step === "plans") {
      if (chosen) setStep("prefs");
      return;
    }
    if (step === "prefs") {
      if (chosen) save.mutate(chosen);
      return;
    }
    if (step === "role") {
      // Munshi AI looks up how this trade buys and sells; reuse it if nothing changed.
      const key = JSON.stringify(tradeInput());
      if (key === tradeFor) setStep("trade");
      else {
        setTradeFor(key);
        trade.mutate();
      }
      return;
    }
    if (step === "size") {
      // Munshi AI writes the setups from all the answers; reuse them if nothing changed.
      const key = JSON.stringify(planInput());
      if (key === plannedFor) setStep("plans");
      else {
        setPlannedFor(key);
        plan.mutate();
      }
      return;
    }
    setStep(QUESTION_STEPS[stepIndex + 1]);
  };

  const canNext =
    step === "work"
      ? description.trim().length >= 2 || category !== null
      : step === "role"
        ? roles.length > 0
        : step === "trade"
          ? buyUnits.length > 0 && sellUnits.length > 0
        : step === "online"
          ? online !== null
          : step === "gst"
            ? hasGst !== undefined && !gstinInvalid
            : true;

  const choice = (selected: boolean) =>
    clsx(
      "flex w-full items-start gap-3 rounded-2xl border px-4 py-3.5 text-start outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
      selected ? "border-primary bg-primary-container" : "border-border hover:bg-surface-muted"
    );
  // Phones: the keyboard covers the bottom of the screen without shrinking it (iPhone), so the
  // sheet would stay full height and its question and text box slide out of view. Fit the
  // overlay to the part of the screen above the keyboard and keep the page behind still.
  const [viewport, setViewport] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    const update = () => setViewport(vv ? { top: vv.offsetTop, height: vv.height } : null);
    update();
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      document.body.style.overflow = previous;
    };
  }, []);

  const chip = (selected: boolean) =>
    clsx(
      "min-h-11 rounded-full border px-4 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
      selected ? "border-primary bg-primary-container text-text" : "border-border text-text hover:bg-surface-muted"
    );

  return (
    <div
      className="fixed inset-x-0 top-0 z-100 flex h-dvh items-end justify-center bg-black/40 sm:items-center sm:p-4"
      style={viewport ? { top: viewport.top, height: viewport.height } : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={t("setup.title")}
    >
      <div className="relative flex max-h-[94%] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-surface shadow-elevation-3 sm:rounded-3xl">
        {stepIndex >= 0 ? (
          <div className="flex items-center gap-2 px-4 pb-2 pt-3.5">
            <button
              type="button"
              onClick={back}
              disabled={stepIndex === 0}
              aria-label={t("onboarding.back")}
              className="flex h-10 w-10 items-center justify-center rounded-full text-icon outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40 disabled:invisible"
            >
              <ArrowLeft size={19} aria-hidden="true" />
            </button>
            <div className="flex-1" aria-hidden="true">
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-variant">
                <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${((stepIndex + 1) / QUESTION_STEPS.length) * 100}%` }} />
              </div>
            </div>
            <span className="w-12 text-center text-xs font-semibold tabular-nums text-text-muted">
              {stepIndex + 1}/{QUESTION_STEPS.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("onboarding.skipForNow")}
              className="flex h-10 w-10 items-center justify-center rounded-full text-icon outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-2">
          {step === "work" && (
            <>
              <h2 className="text-xl font-bold text-text">{t("setup.work.title")}</h2>
              <p className="mt-1 text-sm text-text-muted">{t("setup.work.subtitle")}</p>
              <div className="relative mt-4">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  maxLength={500}
                  autoFocus
                  placeholder={t("setup.work.placeholder")}
                  aria-label={t("setup.work.title")}
                  className="w-full resize-none rounded-2xl border border-border bg-surface px-4 py-3 pe-14 text-base text-text outline-none placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                {voiceRecordingSupported ? (
                  <button
                    type="button"
                    onClick={() => void toggleMic()}
                    disabled={transcribing}
                    aria-label={recorder.recording ? t("setup.work.stopMic") : t("setup.work.mic")}
                    className={clsx(
                      "absolute bottom-3 end-3 flex h-10 w-10 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      recorder.recording ? "bg-danger text-white" : "bg-primary text-on-primary"
                    )}
                  >
                    {transcribing ? <Loader2 size={18} className="animate-spin" /> : recorder.recording ? <Square size={14} fill="currentColor" /> : <Mic size={18} />}
                  </button>
                ) : null}
              </div>
              {recorder.recording ? <p className="mt-1.5 text-xs font-semibold text-danger">{t("setup.work.listening")}</p> : null}
              {description && !recorder.recording && !transcribing ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDescription("")}
                    className="flex min-h-10 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-semibold text-text outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <X size={15} className="text-icon" aria-hidden="true" />
                    {t("setup.work.clear")}
                  </button>
                  {voiceRecordingSupported ? (
                    <button
                      type="button"
                      onClick={() => {
                        // Say it again from scratch: the old words go, the mic starts.
                        setDescription("");
                        void recorder.start();
                      }}
                      className="flex min-h-10 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-semibold text-text outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      <RotateCcw size={15} className="text-icon" aria-hidden="true" />
                      {t("setup.work.retry")}
                    </button>
                  ) : null}
                </div>
              ) : null}

              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-text-muted">{t("setup.work.examplesLabel")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <button key={ex} type="button" className={chip(false)} onClick={() => setDescription(t(`setup.work.examples.${ex}`))}>
                    {t(`setup.work.examples.${ex}`)}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowList((v) => !v)}
                aria-expanded={showList}
                className="mt-5 flex min-h-12 w-full items-center justify-between rounded-2xl border border-border px-4 text-start text-sm font-semibold text-text outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <span>{category ? t("setup.work.picked", { category: categoryLabel(category) }) : t("setup.work.orPick")}</span>
                <ChevronDown size={17} className={clsx("shrink-0 text-icon transition-transform", showList && "rotate-180")} aria-hidden="true" />
              </button>
              {showList ? (
                <div className="mt-3 space-y-4">
                  {categoryGroups.map((group) => (
                    <div key={group.labelKey}>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">{t(group.labelKey)}</p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {group.items.map((item) => (
                          <button
                            key={item.value}
                            type="button"
                            aria-pressed={category === item.value}
                            onClick={() => setCategory(category === item.value ? null : item.value)}
                            className={clsx(
                              "flex min-h-12 items-center gap-2.5 rounded-xl border px-3 py-2 text-start text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                              category === item.value ? "border-primary bg-primary-container text-text" : "border-border text-text hover:bg-surface-muted"
                            )}
                          >
                            {category === item.value ? (
                              <Check size={16} className="shrink-0 text-primary" aria-hidden="true" />
                            ) : (
                              <item.icon size={16} className="shrink-0 text-icon" aria-hidden="true" />
                            )}
                            <span className="leading-tight">{categoryLabel(item.value)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          )}

          {step === "role" && (
            <>
              {summary || category ? (
                <div className="mb-4 flex items-start gap-3 rounded-2xl bg-surface-muted px-4 py-3">
                  <Sparkles size={18} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold text-text">{t("setup.role.understood")}</p>
                    {summary ? <p className="mt-0.5 text-text">{summary}</p> : null}
                    {category ? (
                      <button
                        type="button"
                        onClick={() => {
                          setShowList(true);
                          setStep("work");
                        }}
                        className="mt-1 text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        {categoryLabel(category)} · {t("setup.role.change")}
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}
              <h2 className="text-xl font-bold text-text">{t("setup.role.title")}</h2>
              <p className="mt-1 text-sm text-text-muted">{t("setup.role.subtitle")}</p>
              <div className="mt-4 space-y-2.5">
                {ROLE_OPTIONS.map(({ value, icon: Icon }) => {
                  const selected = roles.includes(value);
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setRoles((r) => (selected ? r.filter((x) => x !== value) : [...r, value]))}
                      className={choice(selected)}
                    >
                      {selected ? <Check size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /> : <Icon size={20} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />}
                      <span>
                        <span className="block text-base font-bold text-text">{t(`setup.role.${value}.title`)}</span>
                        <span className="mt-0.5 block text-sm text-text-muted">{t(`setup.role.${value}.body`)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === "trade" && (
            <>
              <h2 className="text-xl font-bold text-text">{t("setup.trade.title")}</h2>
              <p className="mt-1 text-sm text-text-muted">{t("setup.trade.subtitle")}</p>
              {tradeHint ? (
                <div className="mt-4 flex items-start gap-3 rounded-2xl bg-surface-muted px-4 py-3">
                  <Sparkles size={18} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold text-text">{t("setup.trade.munshiFound")}</p>
                    <p className="mt-0.5 text-text">{tradeHint}</p>
                  </div>
                </div>
              ) : null}

              {/* Ready-made ways of buying and selling; Munshi AI's own suggestion first. */}
              <p className="mt-5 text-sm font-semibold text-text">{t("setup.trade.patternsTitle")}</p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {patterns.map((p, i) => {
                  const selected = samePattern(p);
                  return (
                    <button
                      key={patternLabel(p)}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => applyPattern(p)}
                      className={clsx(
                        "flex min-h-12 items-center gap-2 rounded-xl border px-3.5 py-2 text-start text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                        selected ? "border-primary bg-primary-container text-text" : "border-border text-text hover:bg-surface-muted"
                      )}
                    >
                      {selected ? <Check size={16} className="shrink-0 text-primary" aria-hidden="true" /> : <Scale size={16} className="shrink-0 text-icon" aria-hidden="true" />}
                      <span className="min-w-0 flex-1 leading-snug">{patternLabel(p)}</span>
                      {suggested && i === 0 ? (
                        <span className="shrink-0 rounded-full border border-primary/40 bg-primary-container px-2 py-0.5 text-[11px] font-bold text-on-primary-container">
                          {t("setup.trade.suggested")}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <p className="mt-6 text-xs text-text-muted">{t("setup.trade.multiHint")}</p>
              {([
                ["buy", buyUnits, setBuyUnits],
                ["sell", sellUnits, setSellUnits],
              ] as const).map(([which, list, set]) => (
                <div key={which} className="mt-3">
                  <p className="text-sm font-semibold text-text">{t(`setup.trade.${which}`)}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(allUnits ? TRADE_UNITS : [...new Set([...COMMON_UNITS, ...list])]).map((u) => {
                      const selected = list.includes(u);
                      return (
                        <button key={u} type="button" aria-pressed={selected} className={clsx(chip(selected), "min-h-10 px-3.5")} onClick={() => toggleUnit(list, set, u)}>
                          {unitName(u)}
                          {selected && list[0] === u && list.length > 1 ? <span className="ms-1 text-xs font-medium text-text-muted">· {t("setup.trade.main")}</span> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {!allUnits ? (
                <button
                  type="button"
                  onClick={() => setAllUnits(true)}
                  className="mt-3 text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {t("setup.trade.moreUnits")}
                </button>
              ) : null}

              {sizedBuyUnits.length > 0 ? (
                <div className="mt-5 rounded-2xl border border-border px-4 py-3.5">
                  <p className="text-sm font-semibold text-text">{t("setup.trade.factorTitle")}</p>
                  <div className="mt-1 space-y-2">
                    {sizedBuyUnits.map((u) => (
                      <div key={u} className="flex flex-wrap items-center gap-2 text-base text-text">
                        <span>1 {unitName(u)} =</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="any"
                          value={factors[u] ?? ""}
                          onChange={(e) => setFactors((f) => ({ ...f, [u]: e.target.value }))}
                          placeholder="?"
                          aria-label={`1 ${unitName(u)} = ? ${unitName(mainSell)}`}
                          className="h-11 w-24 rounded-xl border border-border bg-surface px-3 text-base tabular-nums outline-none focus:border-primary"
                        />
                        <span>{unitName(mainSell)}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-text-muted">{t("setup.trade.factorHint")}</p>
                </div>
              ) : null}

              <label className="mt-5 block text-sm font-semibold text-text">
                {t("setup.trade.notesLabel")}
                <textarea
                  value={tradeNotes}
                  onChange={(e) => setTradeNotes(e.target.value)}
                  rows={2}
                  maxLength={500}
                  placeholder={t("setup.trade.notesPlaceholder")}
                  className="mt-1.5 w-full resize-none rounded-2xl border border-border bg-surface px-4 py-3 text-base font-normal text-text outline-none placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </label>
            </>
          )}

          {step === "online" && (
            <>
              <h2 className="text-xl font-bold text-text">{t("setup.online.title")}</h2>
              <p className="mt-1 text-sm text-text-muted">{t("setup.online.subtitle")}</p>
              <div className="mt-4 space-y-2.5">
                <button type="button" aria-pressed={online?.length === 0} onClick={() => setOnline([])} className={choice(online?.length === 0)}>
                  {online?.length === 0 ? <Check size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /> : <Store size={20} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />}
                  <span className="text-base font-bold text-text">{t("setup.online.no")}</span>
                </button>
                {ONLINE_OPTIONS.map((ch) => {
                  const selected = online?.includes(ch) ?? false;
                  return (
                    <button
                      key={ch}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setOnline((o) => (selected ? (o ?? []).filter((x) => x !== ch) : [...(o ?? []), ch]))}
                      className={choice(selected)}
                    >
                      {selected ? <Check size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /> : ch === "phone" ? <Phone size={20} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" /> : <Globe size={20} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />}
                      <span>
                        <span className="block text-base font-bold text-text">{t(`setup.online.${ch}.title`)}</span>
                        <span className="mt-0.5 block text-sm text-text-muted">{t(`setup.online.${ch}.body`)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {online?.includes("website") ? (
                <label className="mt-4 block text-sm font-semibold text-text">
                  {t("setup.online.urlLabel")}
                  <input
                    value={storeUrl}
                    onChange={(e) => setStoreUrl(e.target.value)}
                    inputMode="url"
                    placeholder="www.myshop.in"
                    className="mt-1.5 h-12 w-full rounded-xl border border-border bg-surface px-3 text-base font-normal outline-none focus:border-primary"
                  />
                </label>
              ) : null}
            </>
          )}

          {step === "gst" && (
            <>
              <h2 className="text-xl font-bold text-text">{t("setup.gst.title")}</h2>
              <p className="mt-1 text-sm text-text-muted">{t("setup.gst.subtitle")}</p>
              <div className="mt-4 space-y-2.5">
                {([
                  [true, "yes"],
                  [false, "no"],
                  [null, "unsure"],
                ] as const).map(([value, key]) => (
                  <button key={key} type="button" aria-pressed={hasGst === value} onClick={() => setHasGst(value)} className={choice(hasGst === value)}>
                    {hasGst === value ? <Check size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /> : <ReceiptText size={20} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />}
                    <span>
                      <span className="block text-base font-bold text-text">{t(`setup.gst.${key}.title`)}</span>
                      <span className="mt-0.5 block text-sm text-text-muted">{t(`setup.gst.${key}.body`)}</span>
                    </span>
                  </button>
                ))}
              </div>
              {hasGst === true ? (
                <label className="mt-4 block text-sm font-semibold text-text">
                  {t("setup.gst.gstinLabel")}
                  <input
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase().slice(0, 15))}
                    placeholder="27ABCDE1234F1Z5"
                    className={clsx(
                      "mt-1.5 h-12 w-full rounded-xl border bg-surface px-3 text-base font-normal uppercase tracking-wide outline-none focus:border-primary",
                      gstinInvalid ? "border-danger" : "border-border"
                    )}
                  />
                  <span className={clsx("mt-1 block text-xs font-normal", gstinInvalid ? "font-semibold text-danger" : "text-text-muted")}>
                    {gstinInvalid ? t("businessSettings.gstinInvalid") : t("setup.gst.gstinHint")}
                  </span>
                </label>
              ) : null}
            </>
          )}

          {step === "size" && (
            <>
              <h2 className="text-xl font-bold text-text">{t("setup.size.title")}</h2>
              <p className="mt-1 text-sm text-text-muted">{t("setup.size.subtitle")}</p>
              <p className="mt-5 text-sm font-semibold text-text">{t("setup.size.bills")}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {ORDER_VOLUMES.map((v) => (
                  <button key={v} type="button" aria-pressed={orderVolume === v} className={clsx(chip(orderVolume === v), "rounded-xl")} onClick={() => setOrderVolume(v)}>
                    {orderVolumeLabel(v)}
                  </button>
                ))}
              </div>
              <p className="mt-5 text-sm font-semibold text-text">{t("setup.size.staff")}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {STAFF_OPTIONS.map((o) => (
                  <button key={o.key} type="button" aria-pressed={staffCount === o.value} className={clsx(chip(staffCount === o.value), "rounded-xl")} onClick={() => setStaffCount(o.value)}>
                    {t(`setup.size.staffOptions.${o.key}`)}
                  </button>
                ))}
              </div>
              <p className="mt-5 text-sm font-semibold text-text">{t("setup.size.godowns")}</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {GODOWN_OPTIONS.map((o) => (
                  <button key={o.key} type="button" aria-pressed={warehouseCount === o.value} className={clsx(chip(warehouseCount === o.value), "rounded-xl")} onClick={() => setWarehouseCount(o.value)}>
                    {t(`setup.size.godownOptions.${o.key}`)}
                  </button>
                ))}
              </div>
            </>
          )}

          {step === "plans" && (
            <>
              <h2 className="text-xl font-bold text-text">{t("setup.plans.title")}</h2>
              <p className="mt-1 text-sm text-text-muted">{aiSetups ? t("setup.plans.aiSubtitle") : t("setup.plans.subtitle")}</p>
              <div className="mt-4 space-y-3">
                {options.map((option, index) => {
                  const Icon = TEMPLATE_ICONS[option.base];
                  const selected = chosen?.id === option.id;
                  return (
                    <button key={option.id} type="button" aria-pressed={selected} onClick={() => setChosenId(option.id)} className={clsx(choice(selected), "flex-col gap-2")}>
                      <span className="flex w-full items-start gap-3">
                        <Icon size={22} className="mt-0.5 shrink-0 text-icon" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold text-text">{option.name}</span>
                            {index === 0 ? (
                              <span className="rounded-full border border-primary/40 bg-primary-container px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-on-primary-container">{t("setup.plans.recommended")}</span>
                            ) : null}
                          </span>
                          <span className="mt-0.5 block text-sm text-text-muted">{option.tagline}</span>
                        </span>
                        <span
                          className={clsx(
                            "mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                            selected ? "border-primary bg-primary text-on-primary" : "border-border"
                          )}
                          aria-hidden="true"
                        >
                          {selected ? <Check size={12} strokeWidth={3} /> : null}
                        </span>
                      </span>
                      <ul className="ms-9 space-y-1">
                        {option.points.map((p) => (
                          <li key={p} className="flex items-start gap-2 text-sm text-text">
                            <Check size={14} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                            {p}
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-text-muted">{t("setup.plans.changeLater")}</p>
            </>
          )}

          {step === "prefs" && <PrefsStep />}

          {step === "saving" && (
            <div className="flex flex-col items-center py-12 text-center">
              <Loader2 size={30} className="animate-spin text-icon" aria-hidden="true" />
              <h2 className="mt-4 text-lg font-bold text-text">{t("setup.saving.title")}</h2>
              <p className="mt-1 text-sm text-text-muted">{t("setup.saving.body")}</p>
            </div>
          )}

          {step === "done" && chosen && (
            <div className="py-4">
              <div className="flex flex-col items-center text-center">
                <Check size={34} className="text-success" aria-hidden="true" />
                <h2 className="mt-3 text-xl font-bold text-text">{t("setup.done.title")}</h2>
                <p className="mt-1 text-sm text-text-muted">{t("setup.done.body", { setup: chosen.name })}</p>
              </div>
              <p className="mt-6 text-sm font-semibold text-text">{t("setup.done.nextTitle")}</p>
              <div className="mt-2 space-y-2">
                {[
                  { key: "items", icon: PackagePlus, go: () => navigate("/app/inventory") },
                  { key: "billDetails", icon: Settings2, go: () => navigate("/app/settings?tab=invoice") },
                  { key: "firstBill", icon: ReceiptText, go: () => openNewSale() },
                ].map((s, i) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => {
                      onClose();
                      s.go();
                    }}
                    className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border px-4 text-start outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-xs font-bold text-text">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-text">{t(`setup.done.steps.${s.key}.title`)}</span>
                      <span className="block text-xs text-text-muted">{t(`setup.done.steps.${s.key}.body`)}</span>
                    </span>
                    <s.icon size={18} className="shrink-0 text-icon" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {stepIndex >= 0 ? (
          <div className="border-t border-border bg-surface-muted px-5 py-3.5">
            <Button className="w-full" disabled={!canNext} isLoading={understand.isPending || trade.isPending || plan.isPending} onClick={next}>
              {understand.isPending
                ? t("setup.work.understanding")
                : trade.isPending
                  ? t("setup.trade.looking")
                : plan.isPending
                  ? t("setup.plans.making")
                  : step === "prefs"
                    ? t("setup.prefs.start")
                    : t("onboarding.continue")}
            </Button>
          </div>
        ) : step === "done" ? (
          <div className="border-t border-border bg-surface-muted px-5 py-3.5">
            <Button variant="secondary" className="w-full" onClick={onClose}>
              {t("setup.done.dashboard")}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const SIZES: TextSize[] = ["small", "medium", "large", "xlarge"];

/** Last step: text size (applies live) and Munshi's reminders. */
function PrefsStep() {
  const { t } = useTranslation();
  const textSize = useDisplayStore((state) => state.textSize);
  const setTextSize = useDisplayStore((state) => state.setTextSize);
  const [push, setPush] = useState<PushState>(() => pushState());
  const [asking, setAsking] = useState(false);
  const turnOn = async () => {
    setAsking(true);
    try {
      setPush(await enablePush());
    } finally {
      setAsking(false);
    }
  };
  return (
    <>
      <h2 className="text-xl font-bold text-text">{t("setup.prefs.title")}</h2>
      <p className="mt-1 text-sm text-text-muted">{t("setup.prefs.subtitle")}</p>
      <h3 className="mt-5 text-sm font-semibold text-text">{t("setup.prefs.textTitle")}</h3>
      <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label={t("setup.prefs.textTitle")}>
        {SIZES.map((size, index) => (
          <button
            key={size}
            type="button"
            role="radio"
            aria-checked={textSize === size}
            onClick={() => setTextSize(size)}
            className={clsx(
              "flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
              textSize === size ? "border-primary bg-primary/10" : "border-border bg-surface hover:bg-surface-muted",
            )}
          >
            <span className="font-bold leading-none text-text" style={{ fontSize: 16 + index * 3 }}>Aa</span>
            <span className="text-xs font-semibold text-text">{t(`display.size.${size}`)}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 rounded-xl border border-border bg-surface-muted px-3 py-2.5 text-text">{t("setup.prefs.sample")}</p>
      {push !== "unsupported" ? (
        <>
          <h3 className="mt-5 text-sm font-semibold text-text">{t("setup.prefs.notifyTitle")}</h3>
          <p className="mt-1 text-sm text-text-muted">{t("setup.prefs.notifyBody")}</p>
          {push === "granted" ? (
            <p className="mt-2 text-sm font-semibold text-success">{t("setup.prefs.notifyOn")}</p>
          ) : push === "denied" ? (
            <p className="mt-2 text-sm text-text-muted">{t("setup.prefs.notifyBlocked")}</p>
          ) : (
            <Button variant="secondary" className="mt-2 w-full" isLoading={asking} onClick={() => void turnOn()}>
              {t("setup.prefs.notifyEnable")}
            </Button>
          )}
        </>
      ) : null}
    </>
  );
}
