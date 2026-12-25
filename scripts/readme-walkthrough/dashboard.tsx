import { useRef, useState } from "react";
import {
  AIButton,
  AIPanel,
  AIResponseCard,
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Container,
  FormField,
  Grid,
  KPICard,
  PageHeader,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea
} from "@lumen/ui";
import type { AIPanelMessage, BadgeStatus } from "@lumen/ui";

/* ------------------------------------------------------------------ */
/* Sample data                                                         */
/* ------------------------------------------------------------------ */

type TicketStatus = "Urgent" | "Open" | "Pending" | "Resolved";

interface Ticket {
  id: string;
  subject: string;
  customer: string;
  company: string;
  plan: "Enterprise" | "Business" | "Starter";
  status: TicketStatus;
  channel: "Email" | "Chat" | "Phone";
  waitingHours: number;
  updated: string;
  summary: string;
}

const tickets: Ticket[] = [
  {
    id: "TKT-4821",
    subject: "SSO login fails after Okta certificate rotation",
    customer: "Priya Raman",
    company: "Northwind Logistics",
    plan: "Enterprise",
    status: "Urgent",
    channel: "Email",
    waitingHours: 6,
    updated: "18 min ago",
    summary:
      "about 240 users can't sign in since the Okta signing certificate was rotated this morning"
  },
  {
    id: "TKT-4817",
    subject: "Charged twice for December invoice",
    customer: "Marcus Bell",
    company: "Brightline Dental",
    plan: "Business",
    status: "Urgent",
    channel: "Chat",
    waitingHours: 4,
    updated: "42 min ago",
    summary: "invoice INV-20931 for $1,180.00 was charged twice on 22 Dec"
  },
  {
    id: "TKT-4812",
    subject: "CSV export times out for reports over 50k rows",
    customer: "Elena Kowalski",
    company: "Fernhill Analytics",
    plan: "Business",
    status: "Open",
    channel: "Email",
    waitingHours: 9,
    updated: "1 hr ago",
    summary: "large CSV exports stop at about 50,000 rows with a gateway timeout"
  },
  {
    id: "TKT-4806",
    subject: "How do I add a second billing contact?",
    customer: "Tomás Ortega",
    company: "Ortega & Sons Roofing",
    plan: "Starter",
    status: "Open",
    channel: "Chat",
    waitingHours: 2,
    updated: "2 hr ago",
    summary: "wants invoices sent to their accountant as well"
  },
  {
    id: "TKT-4799",
    subject: "Webhook retries are flooding our endpoint",
    customer: "Aisha Mensah",
    company: "Kitepay",
    plan: "Enterprise",
    status: "Pending",
    channel: "Email",
    waitingHours: 20,
    updated: "Yesterday",
    summary: "waiting on their logs to confirm the retry backoff behaviour"
  },
  {
    id: "TKT-4790",
    subject: "Mobile app crashes when uploading receipts",
    customer: "Daniel Cho",
    company: "Harbor Street Cafe",
    plan: "Starter",
    status: "Resolved",
    channel: "Phone",
    waitingHours: 0,
    updated: "Yesterday",
    summary: "fixed in app version 5.8.2"
  }
];

const statusBadge: Record<TicketStatus, BadgeStatus> = {
  Urgent: "error",
  Open: "light-blue",
  Pending: "warning",
  Resolved: "success"
};

const SAMPLE_LABEL = "Sample reply";

/* ------------------------------------------------------------------ */
/* In-browser AI simulation (no network calls)                         */
/* ------------------------------------------------------------------ */

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function firstName(name: string) {
  return name.split(" ")[0];
}

function simulateDraft(ticket: Ticket): string {
  const name = firstName(ticket.customer);
  switch (ticket.id) {
    case "TKT-4821":
      return `Hi ${name},\n\nThanks for flagging this so quickly. I'm sorry your team can't sign in. The sign-in failures started when Okta's signing certificate was rotated, and our side is still checking against the old one.\n\nTo fix it, please upload the new certificate in Settings → Security → SSO, or send me the metadata URL and I'll update it for you. In the meantime, I've turned on backup email login for your admins so they can still get in.\n\nI'll stay on this ticket until everyone can sign in again.\n\nBest,\nSupport Team`;
    case "TKT-4817":
      return `Hi ${name},\n\nI'm sorry about the double charge. I can see two payments of $1,180.00 for invoice INV-20931 on 22 Dec. I've started a refund for the duplicate payment. It should reach your card in 5–10 business days.\n\nI'll send you the refund confirmation as soon as it's processed.\n\nBest,\nSupport Team`;
    case "TKT-4812":
      return `Hi ${name},\n\nThanks for the details. Exports over about 50,000 rows can hit our 60-second gateway limit. Until we raise that limit, you can either split the export by date range or use Scheduled Exports, which delivers large files by email and has no row limit.\n\nI've passed your report on to our data team and will let you know when the limit changes.\n\nBest,\nSupport Team`;
    default:
      return `Hi ${name},\n\nThanks for getting in touch about "${ticket.subject}". I've looked into it: ${ticket.summary}. Here's what we'll do next, and I'll follow up as soon as I have an update.\n\nBest,\nSupport Team`;
  }
}

function simulateAnswer(question: string): string {
  const q = question.toLowerCase();
  const open = tickets.filter((t) => t.status !== "Resolved");
  const urgent = tickets.filter((t) => t.status === "Urgent");

  if (q.includes("urgent") || q.includes("priority") || q.includes("first")) {
    return `There are ${urgent.length} urgent tickets. Start with ${urgent
      .map((t) => `${t.id} (${t.company}: ${t.subject.toLowerCase()})`)
      .join(", then ")}. Northwind is on the Enterprise plan, and about 240 users can't sign in.`;
  }
  if (q.includes("oldest") || q.includes("waiting") || q.includes("sla") || q.includes("longest")) {
    const oldest = [...open].sort((a, b) => b.waitingHours - a.waitingHours)[0];
    return `${oldest.id} from ${oldest.company} has waited longest: ${oldest.waitingHours} hours. It's pending because we're ${oldest.summary}. Send a short check-in so it doesn't miss the 24-hour Enterprise SLA.`;
  }
  if (
    q.includes("refund") ||
    q.includes("billing") ||
    q.includes("charge") ||
    q.includes("invoice")
  ) {
    const billing = tickets.filter((t) => /charge|billing|invoice/i.test(t.subject));
    return `${billing.length} tickets are about billing: ${billing
      .map((t) => `${t.id} (${t.status.toLowerCase()})`)
      .join(" and ")}. TKT-4817 needs a refund for the duplicate $1,180.00 payment.`;
  }
  if (q.includes("enterprise")) {
    const ent = open.filter((t) => t.plan === "Enterprise");
    return `${ent.length} open tickets are from Enterprise customers: ${ent
      .map((t) => `${t.id} (${t.company}, ${t.status.toLowerCase()})`)
      .join(" and ")}.`;
  }
  if (q.includes("how many") || q.includes("count") || q.includes("open")) {
    return `${open.length} of the ${tickets.length} tickets are unresolved: ${urgent.length} urgent, ${
      open.filter((t) => t.status === "Open").length
    } open and ${open.filter((t) => t.status === "Pending").length} pending.`;
  }
  return `I can answer questions about the ${tickets.length} tickets on this page. Try asking which tickets are urgent, which has waited longest, or which are about billing.`;
}

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

interface Draft {
  ticketId: string;
  text: string;
  approved: boolean;
}

function SampleLabel() {
  return (
    <Badge status="gray" size="sm">
      {SAMPLE_LABEL}
    </Badge>
  );
}

function answerMessage(text: string): AIPanelMessage {
  return {
    role: "assistant",
    content: (
      <Stack gap={8}>
        <SampleLabel />
        <span>{text}</span>
      </Stack>
    )
  };
}

const welcome: AIPanelMessage[] = [
  {
    ...answerMessage(
      "Hi! Ask me about today's tickets. Answers are simulated in your browser from the sample data on this page."
    ),
    timestamp: "Today · 9:05 AM"
  }
];

export default function App() {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [messages, setMessages] = useState<AIPanelMessage[]>(welcome);
  const draftRef = useRef<HTMLDivElement>(null);

  const openCount = tickets.filter((t) => t.status !== "Resolved").length;
  const urgentCount = tickets.filter((t) => t.status === "Urgent").length;
  const draftTicket = draft ? tickets.find((t) => t.id === draft.ticketId) : undefined;

  async function handleDraft(ticket: Ticket) {
    setLoadingId(ticket.id);
    await wait(900);
    setDraft({ ticketId: ticket.id, text: simulateDraft(ticket), approved: false });
    setLoadingId(null);
    requestAnimationFrame(() =>
      draftRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
    );
  }

  async function handleSend(question: string) {
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    await wait(700);
    setMessages((prev) => [...prev, answerMessage(simulateAnswer(question))]);
  }

  async function handleRegenerateSummary() {
    await wait(800);
  }

  return (
    <main className="min-h-screen bg-background-app py-layout-md">
      <Container size="full">
        <div className="grid gap-layout-md lg:grid-cols-[minmax(0,1fr)_var(--spacing-360)]">
          <Stack gap={24}>
            <PageHeader
              breadcrumbs={[{ label: "Support" }, { label: "Dashboard" }]}
              title="Support dashboard"
              description="Thursday, 25 December 2026 · Tier 1 queue"
            />

            <Grid columns={3} gap={16}>
              <KPICard
                label="Open tickets"
                value={String(openCount)}
                delta={`${urgentCount} urgent`}
                deltaTone="error"
              />
              <KPICard
                label="Median first response"
                value="38 min"
                delta="▼ 12 min vs last week"
                deltaTone="success"
              />
              <KPICard
                label="CSAT (7 days)"
                value="92%"
                delta="▼ 2 pts vs last week"
                deltaTone="warning"
              />
            </Grid>

            <AIResponseCard
              title="What needs attention today"
              model={`${SAMPLE_LABEL} · simulated in browser`}
              sourcesCount={tickets.length}
              sections={[
                {
                  title: "Summary",
                  bullets: [
                    "TKT-4821: about 240 Northwind Logistics users can't sign in after an Okta certificate rotation. This is an Enterprise customer, and the ticket has been open for 6 hours.",
                    "TKT-4817: Brightline Dental was charged twice for invoice INV-20931 ($1,180.00). The customer is waiting on chat.",
                    "TKT-4799: Kitepay has waited 20 hours and will miss the 24-hour Enterprise SLA without a reply."
                  ]
                },
                {
                  title: "Also worth a look",
                  bullets: [
                    "TKT-4812: CSV exports over 50k rows time out. Point the customer to Scheduled Exports for now.",
                    "CSAT fell 2 points this week. Low ratings mention slow billing replies."
                  ]
                }
              ]}
              suggestedAction={{
                label: "Draft a reply to TKT-4821 first",
                onClick: () => handleDraft(tickets[0])
              }}
              onRegenerate={handleRegenerateSummary}
            />

            <Card>
              <CardHeader>
                <CardTitle>Recent tickets</CardTitle>
                <CardDescription>
                  {tickets.length} tickets updated in the last 24 hours
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ticket</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead>
                        <span className="sr-only">AI actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tickets.map((ticket) => (
                      <TableRow key={ticket.id}>
                        <TableCell>
                          <Stack gap={2}>
                            <span className="text-body-sm text-text-heading">{ticket.subject}</span>
                            <span className="text-caption text-text-secondary">{ticket.id}</span>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Stack gap={2}>
                            <span className="text-body-sm text-text-body">{ticket.customer}</span>
                            <span className="text-caption text-text-secondary">
                              {ticket.company} · {ticket.plan}
                            </span>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Badge status={statusBadge[ticket.status]}>{ticket.status}</Badge>
                        </TableCell>
                        <TableCell className="text-body-sm text-text-body">
                          {ticket.channel}
                        </TableCell>
                        <TableCell className="text-body-sm text-text-secondary">
                          {ticket.updated}
                        </TableCell>
                        <TableCell>
                          <AIButton
                            capability="draft-reply"
                            variant="outline"
                            size="sm"
                            isLoading={loadingId === ticket.id}
                            disabled={ticket.status === "Resolved" || loadingId !== null}
                            aria-label={`Draft reply for ${ticket.id}`}
                            onClick={() => handleDraft(ticket)}
                          >
                            Draft reply
                          </AIButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {draft && draftTicket && (
              <div ref={draftRef}>
                <Card>
                  <CardHeader>
                    <Stack direction="row" justify="between" align="center" wrap gap={8}>
                      <CardTitle>Reply draft · {draftTicket.id}</CardTitle>
                      <SampleLabel />
                    </Stack>
                    <CardDescription>
                      To {draftTicket.customer} ({draftTicket.company}) about “{draftTicket.subject}
                      ”. Review and edit before approving. Approving does not send the reply.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Stack gap={16}>
                      <FormField
                        label="Reply"
                        htmlFor="draft-reply"
                        hint="Generated in your browser from sample data."
                      >
                        <Textarea
                          id="draft-reply"
                          rows={10}
                          value={draft.text}
                          onChange={(e) =>
                            setDraft({ ...draft, text: e.target.value, approved: false })
                          }
                        />
                      </FormField>
                      {draft.approved && (
                        <Alert>
                          <AlertTitle>Draft approved, not sent</AlertTitle>
                          <AlertDescription>
                            The reply to {draftTicket.id} is saved as approved. Nothing has been
                            sent to {draftTicket.customer}.
                          </AlertDescription>
                        </Alert>
                      )}
                    </Stack>
                  </CardContent>
                  <CardFooter>
                    <Stack direction="row" gap={8} justify="end" className="w-full">
                      <Button variant="ghost" onClick={() => setDraft(null)}>
                        Discard
                      </Button>
                      <Button
                        variant="primary"
                        disabled={draft.approved || draft.text.trim().length === 0}
                        onClick={() => setDraft({ ...draft, approved: true })}
                      >
                        {draft.approved ? "Approved" : "Approve draft"}
                      </Button>
                    </Stack>
                  </CardFooter>
                </Card>
              </div>
            )}
          </Stack>

          <aside className="h-[var(--spacing-400)] lg:sticky lg:top-layout-md lg:h-[calc(100vh-2*var(--spacing-layout-md))]">
            <AIPanel
              title="Ticket assistant"
              messages={messages}
              inputPlaceholder="Ask about today's tickets…"
              onSend={handleSend}
              onNewThread={() => setMessages(welcome)}
            />
          </aside>
        </div>
      </Container>
    </main>
  );
}
