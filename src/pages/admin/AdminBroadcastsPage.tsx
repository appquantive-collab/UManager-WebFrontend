import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, History, Megaphone, Send, Smartphone, Users } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { inputClass } from "../../components/page/kit";
import {
  listBroadcasts,
  previewBroadcast,
  sendBroadcast,
  testBroadcast,
  type BroadcastAudience,
  type BroadcastRow,
} from "../../lib/admin-api";
import { ApiError } from "../../lib/api";
import { showError, showSuccess } from "../../lib/toast";
import { AdminCard, PageHeader } from "./admin-ui";

const LINKS: { url: string; label: string }[] = [
  { url: "/app/ai", label: "Munshi (AI chat)" },
  { url: "/app", label: "Home" },
  { url: "/app/settings?tab=plan", label: "Plan & payment" },
  { url: "/app/inventory", label: "Stock" },
  { url: "/app/sales", label: "Sales" },
  { url: "/app/khata?tab=customer", label: "Khata" },
  { url: "/app/notifications", label: "Notifications inbox" },
];
const PLANS: { value: BroadcastAudience["plan"]; label: string }[] = [
  { value: "all", label: "All businesses" },
  { value: "trial", label: "On free trial" },
  { value: "paid", label: "Paid plan" },
  { value: "expired", label: "Plan expired" },
];
const LANGUAGES: { value: BroadcastAudience["language"]; label: string }[] = [
  { value: "all", label: "Any language" },
  { value: "hi-Latn", label: "Hinglish" },
  { value: "hi", label: "Hindi" },
  { value: "en", label: "English" },
  { value: "pa", label: "Punjabi" },
  { value: "gu", label: "Gujarati" },
  { value: "ar", label: "Arabic" },
];
const TITLE_MAX = 65;
const BODY_MAX = 240;
const SAMPLE = { name: "Ramesh", business: "Sharma Kapda" };

const fill = (text: string) =>
  text
    .replace(/\{name\}/gi, SAMPLE.name)
    .replace(/\{business\}/gi, SAMPLE.business);
const errorText = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback);
const num = (n: number) => n.toLocaleString("en-IN");
const linkLabel = (url: string) => LINKS.find((l) => l.url === url)?.label ?? url;
const audienceLabel = (a: BroadcastAudience) =>
  [
    PLANS.find((p) => p.value === a.plan)?.label,
    a.roles === "owners" ? "owners" : "all logins",
    a.language !== "all" ? LANGUAGES.find((l) => l.value === a.language)?.label : null,
    a.devicesOnly ? "notifications on" : null,
  ]
    .filter(Boolean)
    .join(" · ");

/**
 * Founder console: send an offer or news item to app users. Everyone in the
 * audience gets it in their in-app inbox; phones with the app (and browsers
 * with notifications on) also get a push. People can turn these off in
 * Notifications → "Offers and news from VoiceMunshi".
 */
export function AdminBroadcastsPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState(LINKS[0].url);
  const [audience, setAudience] = useState<BroadcastAudience>({ plan: "all", roles: "owners", language: "all", devicesOnly: false });
  const [testTo, setTestTo] = useState("");
  const [confirming, setConfirming] = useState(false);

  const reach = useQuery({
    queryKey: ["admin-broadcast-reach", audience],
    queryFn: () => previewBroadcast(audience),
    placeholderData: keepPreviousData,
  });
  const history = useQuery({
    queryKey: ["admin-broadcasts"],
    queryFn: listBroadcasts,
    refetchInterval: (q) => (q.state.data?.items.some((b) => b.status === "sending") ? 4000 : false),
  });

  const content = { title: title.trim(), body: body.trim(), url };
  const ready = content.title.length >= 2 && content.body.length >= 2;
  const sending = history.data?.items.some((b) => b.status === "sending") ?? false;

  const test = useMutation({
    mutationFn: () => testBroadcast(content, testTo.trim()),
    onSuccess: (r) =>
      r.delivered
        ? showSuccess(`Test sent to ${r.name ?? "that login"}`, `${r.delivered} of ${r.devices} device${r.devices === 1 ? "" : "s"} accepted it.`)
        : showError(
            r.devices ? "No device accepted the test" : "That login has no device with notifications on",
            "Open the app on that phone and allow notifications, then try again.",
          ),
    onError: (err) => showError(errorText(err, "Couldn't send the test")),
  });
  const send = useMutation({
    mutationFn: () => sendBroadcast(content, audience),
    onSuccess: (r) => {
      setConfirming(false);
      setTitle("");
      setBody("");
      showSuccess(`Sending to ${num(r.people)} people`, "Progress shows in the history below.");
      void queryClient.invalidateQueries({ queryKey: ["admin-broadcasts"] });
    },
    onError: (err) => {
      setConfirming(false);
      showError(errorText(err, "Couldn't send"));
    },
  });

  const r = reach.data;
  const set = <K extends keyof BroadcastAudience>(key: K, value: BroadcastAudience[K]) => setAudience((a) => ({ ...a, [key]: value }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications"
        subtitle="Send offers and news to VoiceMunshi users: a phone notification for people with the app, and a message in everyone's in-app inbox."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <AdminCard title="New notification" icon={Megaphone}>
          <div className="space-y-4">
            <Field label="Title" hint={`${title.length}/${TITLE_MAX}`} htmlFor="bc-title">
              <input
                id="bc-title"
                className={inputClass}
                value={title}
                maxLength={TITLE_MAX}
                placeholder="Namaste {name} ji 🙏 Diwali offer aa gaya!"
                onChange={(e) => setTitle(e.target.value)}
              />
            </Field>
            <Field label="Message" hint={`${body.length}/${BODY_MAX}`} htmlFor="bc-body">
              <textarea
                id="bc-body"
                className={`${inputClass} min-h-24 py-2`}
                value={body}
                maxLength={BODY_MAX}
                placeholder="Pro plan par 20% off, sirf is hafte. Munshi se poochiye: 'Pro plan mein kya milta hai?'"
                onChange={(e) => setBody(e.target.value)}
              />
            </Field>
            <p className="-mt-2 text-xs text-text-muted">
              Write <code className="rounded bg-surface-muted px-1">{"{name}"}</code> for the person's first name and{" "}
              <code className="rounded bg-surface-muted px-1">{"{business}"}</code> for their business name. Write it in the language of the audience you pick below.
            </p>
            <Field label="Opens when tapped" htmlFor="bc-url">
              <select id="bc-url" className={inputClass} value={url} onChange={(e) => setUrl(e.target.value)}>
                {LINKS.map((l) => (
                  <option key={l.url} value={l.url}>
                    {l.label}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Businesses" htmlFor="bc-plan">
                <select id="bc-plan" className={inputClass} value={audience.plan} onChange={(e) => set("plan", e.target.value as BroadcastAudience["plan"])}>
                  {PLANS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Who" htmlFor="bc-roles">
                <select id="bc-roles" className={inputClass} value={audience.roles} onChange={(e) => set("roles", e.target.value as BroadcastAudience["roles"])}>
                  <option value="owners">Owners only</option>
                  <option value="everyone">Owners and staff</option>
                </select>
              </Field>
              <Field label="App language" htmlFor="bc-lang">
                <select id="bc-lang" className={inputClass} value={audience.language} onChange={(e) => set("language", e.target.value as BroadcastAudience["language"])}>
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <label className="flex items-start gap-2 text-sm text-text">
              <input type="checkbox" className="mt-0.5" checked={audience.devicesOnly} onChange={(e) => set("devicesOnly", e.target.checked)} />
              <span>
                Only people with notifications set up on a phone or browser
                <span className="block text-xs text-text-muted">Leave off to also put it in the inbox of people who haven't allowed notifications yet.</span>
              </span>
            </label>

            <div className="rounded-xl border border-border bg-surface-muted/50 p-3 text-sm">
              {r ? (
                <>
                  <p className="flex items-center gap-2 font-semibold text-text">
                    <Users size={15} className="text-icon" aria-hidden="true" />
                    {num(r.people)} people in {num(r.businesses)} businesses
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-text-muted">
                    <Smartphone size={15} className="text-icon" aria-hidden="true" />
                    Phone notification on {num(r.apps)} app install{r.apps === 1 ? "" : "s"} and {num(r.browsers)} browser{r.browsers === 1 ? "" : "s"}; the rest see it in their inbox.
                  </p>
                  {!r.pushConfigured ? <p className="mt-1 text-xs font-medium text-danger">Firebase isn't set up on this server, so app phones won't get a notification.</p> : null}
                  <p className="mt-1 text-xs text-text-muted">People who turned off "Offers and news" aren't counted.</p>
                </>
              ) : (
                <p className="text-text-muted">{reach.isError ? "Couldn't count the audience." : "Counting…"}</p>
              )}
            </div>

            <div className="flex flex-wrap items-end gap-2 border-t border-border pt-4">
              <Field label="Send a test first (phone or email of a login)" htmlFor="bc-test" className="min-w-0 flex-1">
                <input id="bc-test" className={inputClass} value={testTo} placeholder="98xxxxxxxx" onChange={(e) => setTestTo(e.target.value)} />
              </Field>
              <Button variant="secondary" disabled={!ready || testTo.trim().length < 5} isLoading={test.isPending} onClick={() => test.mutate()}>
                <BellRing size={16} aria-hidden="true" /> Send test
              </Button>
            </div>
            <Button disabled={!ready || !r?.people || sending} onClick={() => setConfirming(true)}>
              <Send size={16} aria-hidden="true" /> {sending ? "Another send is in progress…" : `Send to ${r ? num(r.people) : "…"} people`}
            </Button>
          </div>
        </AdminCard>

        <AdminCard title="Preview" icon={Smartphone} className="h-fit">
          <div className="rounded-2xl bg-[#1f1f1f] p-3 text-white shadow-card">
            <div className="flex items-center gap-2 text-[0.6875rem] text-white/70">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#C2410C] text-[0.5rem] font-bold">V</span>
              VoiceMunshi · now
            </div>
            <p className="mt-1.5 text-sm font-semibold">{fill(title) || "Title"}</p>
            <p className="mt-0.5 whitespace-pre-line text-[0.8125rem] text-white/85">{fill(body) || "Your message"}</p>
          </div>
          <p className="mt-3 text-xs text-text-muted">
            Shown as it would look for {SAMPLE.name} of {SAMPLE.business}. Tapping it opens {linkLabel(url)}.
          </p>
        </AdminCard>
      </div>

      <AdminCard title="Sent" icon={History}>
        <BroadcastHistory rows={history.data?.items} loading={history.isLoading} />
      </AdminCard>

      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Send this notification?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button isLoading={send.isPending} onClick={() => send.mutate()}>
              Send now
            </Button>
          </div>
        }
      >
        <p className="text-sm text-text">
          <strong>{content.title}</strong>
          <br />
          {content.body}
        </p>
        <p className="mt-3 text-sm text-text-muted">
          Goes to {r ? num(r.people) : "…"} people ({audienceLabel(audience)}). A notification can't be taken back once it reaches a phone.
        </p>
      </Dialog>
    </div>
  );
}

function Field({ label, hint, htmlFor, className, children }: { label: string; hint?: string; htmlFor: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-semibold text-text">
          {label}
        </label>
        {hint ? <span className="text-xs tabular-nums text-text-muted">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

function BroadcastHistory({ rows, loading }: { rows?: BroadcastRow[]; loading: boolean }) {
  if (loading) return <p className="text-sm text-text-muted">Loading…</p>;
  if (!rows?.length) return <p className="text-sm text-text-muted">Nothing sent yet.</p>;
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[44rem] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs font-semibold text-text-muted">
            <th className="px-5 py-2">Sent</th>
            <th className="px-2 py-2">Notification</th>
            <th className="px-2 py-2 text-right">People</th>
            <th className="px-2 py-2 text-right">Phones reached</th>
            <th className="px-5 py-2 text-right">Opened</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id} className="border-b border-border/60 align-top last:border-0">
              <td className="whitespace-nowrap px-5 py-2.5 text-text-muted">
                {new Date(b.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                <span
                  className={`mt-1 block w-fit rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ${
                    b.status === "sent" ? "bg-success/10 text-success" : b.status === "failed" ? "bg-danger/10 text-danger" : "bg-primary-container text-primary"
                  }`}
                >
                  {b.status === "sent" ? "Sent" : b.status === "failed" ? "Stopped" : "Sending…"}
                </span>
              </td>
              <td className="px-2 py-2.5">
                <p className="font-semibold text-text">{b.title}</p>
                <p className="text-text-muted">{b.body}</p>
                <p className="mt-1 text-xs text-text-muted">
                  {audienceLabel(b.audience)} · opens {linkLabel(b.url)}
                </p>
              </td>
              <td className="px-2 py-2.5 text-right tabular-nums">{num(b.counts.people)}</td>
              <td className="px-2 py-2.5 text-right tabular-nums">
                {num(b.counts.delivered)}
                {b.counts.devices ? <span className="block text-xs text-text-muted">of {num(b.counts.devices)}</span> : null}
              </td>
              <td className="px-5 py-2.5 text-right tabular-nums">
                {num(b.counts.opened)}
                {b.counts.people ? <span className="block text-xs text-text-muted">{Math.round((b.counts.opened / b.counts.people) * 100)}%</span> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
