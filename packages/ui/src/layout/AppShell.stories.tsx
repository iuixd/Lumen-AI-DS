import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { AppShell, type NavSection } from "./AppShell";
import { Avatar, AvatarFallback } from "../components/avatar/Avatar";
import { Badge } from "../primitives/Badge";
import { Button } from "../components/button/Button";
import { TextLink } from "../primitives/TextLink";
import { Input } from "../components/input/Input";
import { Kbd } from "../components/kbd/Kbd";
import { KPICard } from "../primitives/KPICard";
import { LumenLogo } from "../primitives/LumenLogo";
import { ThemeToggle } from "../primitives/ThemeToggle";
import { AIPanel, type AIPanelMessage } from "../composite/AIPanel";
import { PageHeader } from "../composite/PageHeader";
import { Footer } from "./Footer";
import {
  ArrowLeftIcon,
  BatteryFullIcon,
  BellIcon,
  BotIcon,
  ChartBarIcon,
  DatabaseIcon,
  FileChartColumnIcon,
  FolderIcon,
  HomeIcon,
  HouseIcon,
  IdCardLanyardIcon,
  InboxIcon,
  LmAiOutlineIcon,
  LmAuditLogIcon,
  LmBotAnimatedIcon,
  LmProjectIcon,
  MenuIcon,
  PlusIcon,
  ReceiptTextIcon,
  SearchIcon,
  SignalIcon,
  TrendingUpIcon,
  WifiIcon
} from "../icons/generated";

// Icons here match Figma node 1498:2877 ("SideNav") exactly by glyph name —
// e.g. Home is HouseIcon ("house" in Figma), not the generic HomeIcon;
// Agents is LmAiOutlineIcon ("lm-ai-outline"), not BotIcon; Reports is
// FileChartColumnIcon ("file-chart-column"), not the plainer ChartColumnIcon;
// Members is IdCardLanyardIcon ("id-card-lanyard"), not IdCardIcon; Billing
// is ReceiptTextIcon ("receipt-text"), not ReceiptIcon.
const nav: NavSection[] = [
  {
    items: [
      { label: "Home", href: "#home", icon: <HouseIcon className="size-full" /> },
      {
        label: "Inbox",
        href: "#inbox",
        badge: 5,
        icon: <InboxIcon className="size-full" />
      },
      {
        label: "Projects",
        href: "#projects",
        active: true,
        icon: <LmProjectIcon className="size-full" />
      },
      { label: "Agents", href: "#agents", icon: <LmAiOutlineIcon className="size-full" /> },
      { label: "Data", href: "#data", icon: <DatabaseIcon className="size-full" /> },
      {
        label: "Reports",
        href: "#reports",
        icon: <FileChartColumnIcon className="size-full" />
      }
    ]
  },
  {
    label: "Admin",
    items: [
      {
        label: "Members",
        href: "#members",
        icon: <IdCardLanyardIcon className="size-full" />
      },
      { label: "Billing", href: "#billing", icon: <ReceiptTextIcon className="size-full" /> },
      { label: "Audit log", href: "#audit-log", icon: <LmAuditLogIcon className="size-full" /> }
    ]
  }
];

const accounts = [
  {
    name: "Meridian Health",
    value: "$380K",
    days: "15 days",
    status: "Draft ready",
    tone: "success" as const
  },
  {
    name: "Kestrel Logistics",
    value: "$215K",
    days: "28 days",
    status: "Pending",
    tone: "warning" as const
  },
  {
    name: "Aurora Fintech",
    value: "$490K",
    days: "44 days",
    status: "On track",
    tone: "success" as const
  }
];

function Brand({ mobile = false, tablet = false }: { mobile?: boolean; tablet?: boolean }) {
  return (
    <div className="flex items-center gap-[var(--spacing-8)]">
      {/* Figma's exact rendered size (21.2423×21.8788, not a perfect square)
          inside its 28px bounding box — see LumenLogo's own docblock. */}
      <LumenLogo className="h-[21.8788px] w-[21.2423px] shrink-0" title="" />
      <span
        className={
          mobile
            ? "font-brand text-app-mobile-brand text-[var(--color-app-shell-text-primary)]"
            : tablet
              ? "font-brand text-app-brand text-[var(--color-app-shell-text-heading)]"
              : "font-brand text-app-brand text-[var(--color-app-shell-text-primary)]"
        }
      >
        Lumen
      </span>
    </div>
  );
}

function SearchBar() {
  return (
    <div className="w-[var(--spacing-400)]">
      <div className="flex h-[var(--spacing-36)] items-center gap-[var(--spacing-8)] rounded-[var(--radius-lg)] border-[1.5px] border-[var(--color-input-search-border)] bg-[var(--color-input-search-bg)] px-[var(--spacing-14)] py-[var(--spacing-7)] transition-colors hover:border-2 hover:border-[var(--color-input-search-hover-border)] has-[:focus-visible]:border-[2.5px] has-[:focus-visible]:border-[var(--color-input-search-focused-border)]">
        <SearchIcon className="size-[var(--spacing-14)] shrink-0 text-[var(--color-input-search-icon)]" aria-hidden />
        <Input
          type="search"
          aria-label="Type your question"
          placeholder="Type your question..."
          className="h-auto flex-1 border-0 bg-transparent p-0 hover:border-0 focus-visible:border-0"
          style={{ lineHeight: "var(--spacing-20)" }}
        />
        <Kbd className="h-auto shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-app-shell-border-default)] bg-[var(--color-app-shell-surface)] px-[var(--spacing-4)] py-0 text-[var(--color-input-search-icon)]">
          ⌘K
        </Kbd>
      </div>
    </div>
  );
}

function AppHeader({
  tablet = false,
  dark,
  onThemeChange
}: {
  tablet?: boolean;
  dark: boolean;
  onThemeChange: (dark: boolean) => void;
}) {
  return (
    <div
      className={
        tablet
          ? "flex w-full items-center justify-between px-[var(--spacing-24)]"
          : "flex w-full items-center justify-between px-[var(--spacing-16)]"
      }
    >
      <Brand tablet={tablet} />
      {!tablet && <SearchBar />}
      <div
        className={
          tablet
            ? "flex items-center gap-[var(--spacing-8)]"
            : "flex items-center gap-[var(--spacing-4)]"
        }
      >
        <ThemeToggle
          name={tablet ? "tablet-theme" : "desktop-theme"}
          checked={dark}
          onChange={(event) => onThemeChange(event.currentTarget.checked)}
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          className="size-[var(--spacing-32)] rounded-md text-[var(--color-app-shell-icon-default)]"
        >
          <BellIcon className="size-[var(--spacing-18)]" aria-hidden />
        </Button>
        <Avatar
          className={
            tablet
              ? "size-8 bg-[var(--color-app-shell-avatar-tablet-bg)] text-app-label-semibold text-[var(--color-app-shell-text-on-brand)]"
              : "size-8 bg-[var(--color-app-shell-avatar-bg)] text-app-label-semibold text-[var(--color-app-shell-text-on-brand)]"
          }
        >
          <AvatarFallback className="bg-transparent text-inherit">JD</AvatarFallback>
        </Avatar>
      </div>
    </div>
  );
}

function MobileStatusBar() {
  return (
    <div className="flex h-[var(--spacing-44)] items-center justify-between px-[var(--spacing-16)] font-interface text-app-status-bar text-[var(--color-app-shell-text-primary)]">
      <span>9:41</span>
      <div className="flex items-center gap-[var(--spacing-6)]" aria-hidden>
        <SignalIcon className="h-[var(--spacing-11)] w-[var(--spacing-17)]" />
        <WifiIcon className="h-[var(--spacing-11)] w-[var(--spacing-15)]" />
        <BatteryFullIcon className="h-[var(--spacing-12)] w-[var(--spacing-25)]" />
      </div>
    </div>
  );
}

function MobileHeader({
  dark,
  onThemeChange
}: {
  dark: boolean;
  onThemeChange: (dark: boolean) => void;
}) {
  return (
    <div className="flex h-[var(--spacing-52)] items-center justify-between border-b border-[var(--color-app-shell-border-default)] bg-[var(--color-app-shell-surface)] px-[var(--spacing-16)]">
      <div className="flex items-center gap-[var(--spacing-12)]">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open navigation"
          className="size-[var(--spacing-32)] text-[var(--color-app-shell-icon-default)]"
        >
          <MenuIcon className="size-[var(--spacing-20)]" aria-hidden />
        </Button>
        <Brand mobile />
      </div>
      <div className="flex items-center gap-[var(--spacing-8)]">
        <ThemeToggle
          name="mobile-theme"
          checked={dark}
          onChange={(event) => onThemeChange(event.currentTarget.checked)}
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          className="size-[var(--spacing-32)] text-[var(--color-app-shell-icon-default)]"
        >
          <BellIcon className="size-[var(--spacing-18)]" aria-hidden />
        </Button>
        <Avatar className="size-8 bg-[var(--color-app-shell-avatar-bg)] text-app-label-semibold text-[var(--color-app-shell-text-on-brand)]">
          <AvatarFallback className="bg-transparent text-inherit">JD</AvatarFallback>
        </Avatar>
      </div>
    </div>
  );
}

function StatusBadge({ tone, children }: { tone: "success" | "warning"; children: ReactNode }) {
  return <Badge status={tone}>{children}</Badge>;
}

const GREETINGS = ["hello", "hi", "hey", "yo", "howdy", "greetings"];
const FALLBACK_REPLIES = [
  "I don't have that cached yet, but I can pull it from the renewal pipeline if you point me at an account.",
  "Good question — I'd need to check the CRM for specifics there. Want me to look it up?",
  "That's outside what I've got on hand right now, but I can dig into the pipeline data if you'd like."
];

/** Small keyword-matched canned-response pool for the AppShell demo — not a real assistant. */
function dummyAssistantReply(question: string): string {
  const q = question.toLowerCase().trim();
  if (GREETINGS.some((greeting) => q === greeting || q.startsWith(`${greeting} `) || q.startsWith(`${greeting},`))) {
    return "Hi! I'm your renewals assistant — ask me about any account in the pipeline, this quarter's forecast, or which renewals are at risk.";
  }
  const account = accounts.find((a) => q.includes(a.name.toLowerCase().split(" ")[0]));
  if (account) {
    return `${account.name} is at ${account.value}, renewing in ${account.days}, currently marked "${account.status}".`;
  }
  if (/forecast|arr/.test(q)) {
    return "Forecast ARR for this quarter is $4.2M at 83% confidence, up 12% from last quarter.";
  }
  if (/risk|flag/.test(q)) {
    return "3 accounts are flagged at risk this quarter — Meridian Health needs the most attention, 15 days out with no exec touchpoint.";
  }
  if (/summar|pipeline|overview|renewal/.test(q)) {
    return "47 open renewals this quarter, 9 flagged at risk, forecast ARR $4.2M at 83% confidence. Meridian Health needs the most attention.";
  }
  if (/source/.test(q)) {
    return "Sources: CRM activity log, support ticket history, and the last QBR notes for each account.";
  }
  return FALLBACK_REPLIES[Math.floor(Math.random() * FALLBACK_REPLIES.length)];
}

/** ~8s so the animated bot's own 6s loop (antenna wiggle, blink, loading dots) plays fully before the reply lands. */
const THINKING_DELAY_MS = 8000;

function AssistantDemo() {
  const [messages, setMessages] = useState<AIPanelMessage[]>([
    { role: "user", content: "Which renewals should I focus on this week?" },
    {
      role: "assistant",
      content:
        "Start with Meridian Health — $380k closing in 15 days with no exec touchpoint since May. I've drafted an outreach email referencing support tickets.",
      followUps: [{ label: "Review draft" }, { label: "Show sources", variant: "link" }]
    }
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const timeoutRef = useRef<number>();

  useEffect(() => {
    return () => window.clearTimeout(timeoutRef.current);
  }, []);

  const handleSend = (value: string) => {
    setMessages((prev) => [...prev, { role: "user", content: value }]);
    setIsThinking(true);
    timeoutRef.current = window.setTimeout(() => {
      setMessages((prev) => [...prev, { role: "assistant", content: dummyAssistantReply(value) }]);
      setIsThinking(false);
    }, THINKING_DELAY_MS);
  };

  const thinkingMessage: AIPanelMessage = {
    role: "assistant",
    content: "Thinking…",
    avatarIcon: (
      <LmBotAnimatedIcon
        className="size-[var(--spacing-24)] shrink-0 text-[var(--color-app-shell-bot-icon)]"
        aria-hidden
      />
    )
  };

  return (
    <AIPanel
      title="Assistant"
      messages={isThinking ? [...messages, thinkingMessage] : messages}
      inputPlaceholder="Summarize pipeline..."
      onSend={handleSend}
    />
  );
}

function DesktopContent() {
  return (
    <div className="hidden h-full flex-col desktop:flex">
      <PageHeader
        breadcrumbs={[
          { label: "Workspace", href: "#workspace" },
          { label: "Projects", href: "#projects" },
          { label: "Renewal pipeline" }
        ]}
        title="Renewal pipeline"
        description="Track all risk accounts and let the assistant draft outreach before contracts lapse."
        actions={
          <>
            <Button
              variant="secondary"
              className="rounded-[var(--radius-lg)] px-[var(--spacing-14)] py-[var(--spacing-7)] text-button-md"
            >
              Share
            </Button>
            <Button
              variant="secondary"
              className="rounded-[var(--radius-lg)] px-[var(--spacing-14)] py-[var(--spacing-7)] text-button-md"
            >
              Export
            </Button>
            <Button className="rounded-[var(--radius-lg)] px-[var(--spacing-14)] py-[var(--spacing-7)] text-button-md">
              <PlusIcon className="size-[var(--spacing-14)]" aria-hidden />
              New project
            </Button>
          </>
        }
      />
      <div className="flex gap-[var(--spacing-16)] px-[var(--spacing-32)] pb-[var(--spacing-20)]">
        <KPICard label="Open renewals" value="47" delta="▲ 12% this quarter" />
        <KPICard label="At risk" value="9" delta="▲ 3 flagged" />
        <KPICard label="Forecast ARR" value="$4.2M" delta="83% confidence" />
      </div>
      <div className="px-[var(--spacing-32)] pb-[var(--spacing-24)]">
        <h2 className="pb-[var(--spacing-12)] text-app-table-heading text-[var(--color-app-shell-text-body)]">
          Accounts closing this quarter
        </h2>
        {accounts.map((account) => (
          <div
            key={account.name}
            className="flex items-center gap-[var(--spacing-12)] border border-[var(--color-app-shell-border-subtle)] bg-[var(--color-app-shell-surface)] px-[var(--spacing-16)] py-[var(--spacing-10)] text-app-nav"
          >
            <span className="size-[var(--spacing-6)] rounded-full bg-[var(--color-app-shell-brand-dark)]" />
            <span className="min-w-0 flex-1 text-[var(--color-app-shell-text-body)]">
              {account.name}
            </span>
            <span className="text-[var(--color-app-shell-text-secondary)]">{account.value}</span>
            <span className="text-[var(--color-app-shell-text-secondary)]">{account.days}</span>
            <StatusBadge tone={account.tone}>{account.status}</StatusBadge>
          </div>
        ))}
      </div>
    </div>
  );
}

function TabletContent() {
  return (
    <div className="hidden h-full flex-col gap-[var(--spacing-24)] p-[var(--spacing-32)] tablet:flex desktop:hidden">
      <div className="flex flex-col gap-[var(--spacing-16)] pb-[var(--spacing-20)]">
        <div className="flex gap-[var(--spacing-6)] text-app-breadcrumb text-[var(--color-app-shell-text-secondary)]">
          <TextLink href="#workspace" underline="hover" className="text-[var(--color-app-shell-text-link)]">
            Workspace
          </TextLink>
          <span>›</span>
          <TextLink href="#projects" underline="hover" className="text-[var(--color-app-shell-text-link)]">
            Projects
          </TextLink>
          <span>›</span>
          <span className="text-[var(--color-app-shell-text-body)]">Renewal pipeline</span>
        </div>
        <h1 className="text-app-tablet-title text-[var(--color-app-shell-text-primary)]">
          Renewal pipeline
        </h1>
        <div className="flex gap-[var(--spacing-12)]">
          <Button variant="secondary">Share</Button>
          <Button variant="secondary">Export</Button>
          <Button>
            <PlusIcon aria-hidden />
            New project
          </Button>
        </div>
        <p className="text-app-tablet-body text-[var(--color-app-shell-text-secondary)]">
          Track all risk accounts and let the assistant draft outreach before contracts lapse.
        </p>
      </div>
      <div className="flex gap-[var(--spacing-16)]">
        <KPICard label="Open renewals" value="47" delta="▲ 12% this quarter" />
        <KPICard label="At risk" value="9" delta="▲ 3 flagged" />
        <KPICard label="Forecast ARR" value="$4.2M" delta="83% confidence" />
      </div>
      <div>
        <h2 className="pb-[var(--spacing-12)] text-app-table-heading">
          Accounts closing this quarter
        </h2>
        {accounts.map((account, index) => (
          <div
            key={account.name}
            className="flex items-center gap-[var(--spacing-12)] border-b border-[var(--color-app-shell-border-subtle)] bg-[var(--color-app-shell-surface)] px-[var(--spacing-16)] py-[var(--spacing-10)] text-app-nav"
          >
            <div className="flex w-[var(--spacing-120)] items-center gap-[var(--spacing-8)]">
              <span className="size-[var(--spacing-6)] rounded-full bg-[var(--color-app-shell-brand-dark)]" />
              <span className="truncate">{index === 1 ? "Kestrel Industries" : account.name}</span>
            </div>
            <span>{account.value}</span>
            <span className="flex-1 text-[var(--color-app-shell-text-secondary)]">
              {account.days}
            </span>
            <StatusBadge tone={account.tone}>{account.status}</StatusBadge>
          </div>
        ))}
      </div>
    </div>
  );
}

function MobileMetric({
  label,
  value,
  children
}: {
  label: string;
  value: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-[var(--color-app-shell-border-subtle)] bg-[var(--color-app-shell-surface)] p-[var(--spacing-16)]">
      <div>
        <p className="text-app-label text-[var(--color-app-shell-text-secondary)]">{label}</p>
        <p className="text-app-mobile-value text-[var(--color-app-shell-text-body)]">{value}</p>
      </div>
      <div className="flex items-center gap-[var(--spacing-4)] rounded-md bg-[var(--color-app-shell-status-success-bg)] px-[var(--spacing-8)] py-[var(--spacing-4)] text-app-label-semibold text-[var(--color-text-success)]">
        {children}
      </div>
    </div>
  );
}

function MobileContent() {
  return (
    <div className="flex flex-col gap-[var(--spacing-24)] pb-[var(--spacing-32)] pt-[var(--spacing-32)] tablet:hidden">
      <div className="flex flex-col gap-[var(--spacing-12)] px-[var(--spacing-16)]">
        <a
          href="#projects"
          className="flex items-center gap-[var(--spacing-6)] text-app-button text-[var(--color-app-shell-text-link)]"
        >
          <ArrowLeftIcon className="size-[var(--spacing-20)]" />
          Projects
        </a>
        <div className="space-y-[var(--spacing-4)]">
          <h1 className="text-app-mobile-title text-[var(--color-app-shell-text-heading)]">
            Renewal pipeline
          </h1>
          <p className="text-app-mobile-body text-[var(--color-app-shell-text-secondary)]">
            Track risk accounts and coordinate customer outreach before contracts lapse.
          </p>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex gap-[var(--spacing-8)]">
            <Button variant="secondary">Share</Button>
            <Button variant="secondary">Export</Button>
          </div>
          <Button
            size="icon"
            aria-label="New project"
            className="size-[var(--spacing-40)] rounded-full bg-[var(--color-app-shell-brand-primary)] text-[var(--color-app-shell-text-on-brand)] hover:bg-[var(--color-app-shell-brand-primary)]"
          >
            <PlusIcon className="size-[var(--spacing-16)]" />
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-[var(--spacing-12)] px-[var(--spacing-16)]">
        <MobileMetric label="Open renewals" value="47">
          <TrendingUpIcon className="size-[var(--spacing-14)]" />
          +12%
        </MobileMetric>
        <MobileMetric label="At risk" value="9">
          3 flagged
        </MobileMetric>
        <MobileMetric label="Forecast ARR" value="$4.2M">
          83% conf
        </MobileMetric>
      </div>
      <div className="flex flex-col gap-[var(--spacing-12)] px-[var(--spacing-16)]">
        <h2 className="text-app-table-heading">Accounts closing this quarter</h2>
        {accounts.map((account) => (
          <div
            key={account.name}
            className="flex flex-col gap-[var(--spacing-12)] rounded-xl border border-[var(--color-app-shell-border-subtle)] bg-[var(--color-app-shell-surface)] p-[var(--spacing-16)]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-[var(--spacing-8)]">
                <span className="size-[var(--spacing-8)] rounded-full bg-[var(--color-app-shell-brand-dark)]" />
                <strong className="text-app-table-name text-[var(--color-app-shell-text-primary)]">
                  {account.name}
                </strong>
              </div>
              <StatusBadge tone={account.tone}>{account.status}</StatusBadge>
            </div>
            <div className="flex justify-between">
              <div>
                <p className="text-app-caption text-[var(--color-app-shell-text-secondary)]">
                  VALUE
                </p>
                <p className="text-app-nav text-[var(--color-app-shell-text-primary)]">
                  {account.value}
                </p>
              </div>
              <div className="text-right">
                <p className="text-app-caption text-[var(--color-app-shell-text-secondary)]">
                  CLOSING IN
                </p>
                <p className="text-app-nav text-[var(--color-app-shell-text-primary)]">
                  {account.days}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardContent() {
  return (
    <>
      <DesktopContent />
      <TabletContent />
      <MobileContent />
    </>
  );
}

function TabletFooter() {
  return (
    <Footer
      version="Lumen Platform v4.0"
      statusLabel="All systems normal"
      links={[
        { label: "Privacy", href: "#privacy" },
        { label: "Terms", href: "#terms" },
        { label: "Security", href: "#security" }
      ]}
      className="h-[var(--spacing-60)] justify-between px-[var(--spacing-24)] py-[var(--spacing-16)]"
    />
  );
}

function MobileNavigation() {
  const items = [
    { label: "Home", icon: HomeIcon },
    { label: "Inbox", icon: FolderIcon, active: true },
    { label: "Projects", icon: BotIcon },
    { label: "Agents", icon: DatabaseIcon },
    { label: "Reports", icon: ChartBarIcon }
  ];
  return (
    <div className="h-[var(--spacing-74)] border-t border-[var(--color-app-shell-border-default)] bg-[var(--color-app-shell-surface)]">
      <div className="flex items-center justify-between px-[var(--spacing-12)] pb-[var(--spacing-8)] pt-[var(--spacing-10)]">
        {items.map(({ label, icon: ItemIcon, active }) => (
          <a
            key={label}
            href={`#${label.toLowerCase()}`}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "flex w-[var(--spacing-64)] flex-col items-center gap-[var(--spacing-4)] text-app-bottom-nav text-[var(--color-app-shell-brand-primary)]"
                : "flex w-[var(--spacing-64)] flex-col items-center gap-[var(--spacing-4)] text-app-bottom-nav text-[var(--color-app-shell-text-secondary)]"
            }
          >
            <ItemIcon className="size-[var(--spacing-20)]" />
            <span>{label}</span>
          </a>
        ))}
      </div>
      <div className="flex h-[var(--spacing-20)] items-center justify-center">
        <div className="h-[var(--spacing-5)] w-[var(--spacing-140)] rounded-full bg-[var(--color-app-shell-toggle-bg)] opacity-30" />
      </div>
    </div>
  );
}

function AppShellDemo({ initialTheme }: { initialTheme: "light" | "dark" }) {
  const [theme, setTheme] = useState(initialTheme);
  const [variant, setVariant] = useState<"sidebar" | "rail">("sidebar");
  const dark = theme === "dark";
  return (
    <div data-theme={theme} className="h-screen">
      <AppShell
        nav={nav}
        variant={variant}
        onCollapse={() => setVariant("rail")}
        onExpand={() => setVariant("sidebar")}
        workspace={{
          name: "Lumen",
          logo: <LumenLogo className="h-[21.8788px] w-[21.2423px]" title="" />
        }}
        header={
          <AppHeader dark={dark} onThemeChange={(next) => setTheme(next ? "dark" : "light")} />
        }
        tabletHeader={
          <AppHeader
            tablet
            dark={dark}
            onThemeChange={(next) => setTheme(next ? "dark" : "light")}
          />
        }
        mobileStatusBar={<MobileStatusBar />}
        mobileHeader={
          <MobileHeader dark={dark} onThemeChange={(next) => setTheme(next ? "dark" : "light")} />
        }
        assistant={<AssistantDemo />}
        footer={
          <Footer
            version="Lumen Platform v4.0"
            statusLabel="All systems normal"
            links={[
              { label: "Privacy", href: "#privacy" },
              { label: "Terms", href: "#terms" },
              { label: "Security", href: "#security" }
            ]}
          />
        }
        tabletFooter={<TabletFooter />}
        mobileNavigation={<MobileNavigation />}
      >
        <DashboardContent />
      </AppShell>
    </div>
  );
}

const viewports = {
  desktop: { name: "Desktop 1440 × 900", styles: { width: "1440px", height: "900px" } },
  tablet: { name: "Tablet 768 × 1024", styles: { width: "768px", height: "1024px" } },
  mobile: { name: "Mobile 390 × 844", styles: { width: "390px", height: "844px" } }
};

const meta = {
  title: "Layout/AppShell",
  component: AppShell,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen", viewport: { viewports }, controls: { disable: true } },
  args: { nav, children: null }
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DesktopLight: Story = {
  render: () => <AppShellDemo initialTheme="light" />,
  parameters: { viewport: { defaultViewport: "desktop" } }
};
export const DesktopDark: Story = {
  render: () => <AppShellDemo initialTheme="dark" />,
  parameters: { viewport: { defaultViewport: "desktop" } }
};
export const TabletLight: Story = {
  render: () => <AppShellDemo initialTheme="light" />,
  parameters: { viewport: { defaultViewport: "tablet" } }
};
export const TabletDark: Story = {
  render: () => <AppShellDemo initialTheme="dark" />,
  parameters: { viewport: { defaultViewport: "tablet" } }
};
export const MobileLight: Story = {
  render: () => <AppShellDemo initialTheme="light" />,
  parameters: { viewport: { defaultViewport: "mobile" } }
};
export const MobileDark: Story = {
  render: () => <AppShellDemo initialTheme="dark" />,
  parameters: { viewport: { defaultViewport: "mobile" } }
};
