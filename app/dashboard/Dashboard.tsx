"use client";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  LockKeyhole,
  RefreshCw,
  Search,
  Users,
  UserRoundPlus,
  MousePointerClick,
  Activity,
  Link2,
  Check,
  Heart,
  MessageCircle,
  Repeat2,
  Bookmark,
  PenLine,
  Trophy,
  UserPlus,
} from "lucide-react";
import { channels } from "../model";
import { type Counts, type Report, pageSize } from "./report";
import "./dashboard.css";

const names: Record<string, string> = {
  direct: "Direct / untagged",
  instagram: "Instagram",
  tiktok: "TikTok",
  club: "Trivia club",
  friends: "Friends",
};
const metrics = [
  ["likes", "Likes", Heart],
  ["saves", "Saves", Bookmark],
  ["replies", "Comments", MessageCircle],
  ["shares", "Reposts", Repeat2],
  ["follows", "Follows", UserPlus],
  ["submissions", "Submissions", PenLine],
  ["trivia", "Trivia answers", Trophy],
] as const;
function date(time: number | null, long = false) {
  return time
    ? new Date(time).toLocaleDateString("en-US", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
        ...(long ? { year: "numeric" } : {}),
      })
    : "";
}
function total(r: Counts) {
  return metrics.reduce((sum, [key]) => sum + r[key], 0);
}
const num = (n: number) => n.toLocaleString("en-US");
function Breakdown({ data }: { data: Counts }) {
  return (
    <div className="db-mix">
      {metrics.map(([key, label, Icon]) => (
        <div key={key}>
          <Icon size={17} />
          {label}
          <b>{num(data[key])}</b>
        </div>
      ))}
    </div>
  );
}
function Insights({ report: r }: { report: Report }) {
  const o = r.overview;
  const [picked, select] = useState<number | null>(null);
  const [mode, modeTo] = useState<"active" | "signups">("active");
  const [copied, copy] = useState("");
  const [url, show] = useState("");
  const peak = Math.max(...r.trend.map((t) => t[mode]), 1);
  const current =
    r.trend.find((t) => t.day === picked) ?? r.trend[r.trend.length - 1];
  async function share(via: string) {
    const link = location.origin + "/?via=" + via;
    try {
      await navigator.clipboard.writeText(link);
      copy(via);
      show("");
      window.setTimeout(() => copy(""), 2000);
    } catch {
      show(link);
    }
  }
  const stats = [
    {
      title: "Members",
      n: o.total,
      detail: "All registered accounts",
      icon: Users,
    },
    {
      title: "New signups",
      n: o.signups,
      detail: "Completed profiles",
      icon: UserRoundPlus,
    },
    {
      title: "Active members",
      n: o.active,
      detail: "Opened Factly or acted",
      icon: Activity,
    },
    {
      title: "Actions",
      n: total(o),
      detail:
        o.creators === 1
          ? "1 fact contributor"
          : num(o.creators) + " fact contributors",
      icon: MousePointerClick,
    },
  ];
  return (
    <>
      <div className="db-stats db-box">
        {stats.map(({ title, n, detail, icon: Icon }) => (
          <section key={title}>
            <h2>
              <Icon size={19} />
              {title}
            </h2>
            <strong>{num(n)}</strong>
            <small>{detail}</small>
          </section>
        ))}
      </div>
      <div className="db-split">
        <section className="db-box db-panel">
          <div className="db-flex">
            <h2>Daily activity</h2>
            <div className="db-tabs">
              <button
                aria-pressed={mode === "active"}
                onClick={() => modeTo("active")}
              >
                Active
              </button>
              <button
                aria-pressed={mode === "signups"}
                onClick={() => modeTo("signups")}
              >
                Signups
              </button>
            </div>
          </div>
          <p className="db-readout" aria-live="polite">
            {date(current.day, true)}{" "}
            <b>
              {num(current[mode])} {mode === "active" ? "active" : "new"}
            </b>
          </p>
          <div className="db-chart" onMouseLeave={() => select(null)}>
            <div className="db-axis">
              <span>{num(peak)}</span>
              <span>0</span>
            </div>
            <div className="db-plot">
              {r.trend.map((t) => (
                <button
                  key={t.day}
                  aria-label={date(t.day, true) + ", " + mode + " " + t[mode]}
                  aria-pressed={t.day === current.day}
                  onMouseEnter={() => select(t.day)}
                  onFocus={() => select(t.day)}
                  onClick={() => select(t.day)}
                >
                  <span style={{ height: (100 * t[mode]) / peak + "%" }} />
                </button>
              ))}
            </div>
          </div>
          <div className="db-dates">
            {[0, Math.floor((r.days - 1) / 2), r.days - 1].map((i) => (
              <span key={i}>{date(r.trend[i].day)}</span>
            ))}
          </div>
          <Breakdown data={o} />
        </section>
        <section className="db-box db-panel">
          <h2>Signup sources</h2>
          <p className="db-caption">Copy a link to track new signups.</p>
          <div className="db-links">
            {[...channels, "direct"].map((v) => {
              const count = r.channels.find((c) => c.name === v)?.value ?? 0;
              const label =
                copied === v ? "Copied" : "Copy " + names[v] + " link";
              return (
                <div key={v}>
                  <div>
                    <span>{names[v]}</span>
                    <b>{num(count)}</b>
                    <div className="db-meter">
                      <i
                        style={{
                          width: (100 * count) / Math.max(o.signups, 1) + "%",
                        }}
                      />
                    </div>
                  </div>
                  {v !== "direct" ? (
                    <button
                      onClick={() => share(v)}
                      aria-label={label}
                      title={label}
                    >
                      {copied === v ? <Check size={17} /> : <Link2 size={17} />}
                    </button>
                  ) : (
                    <span />
                  )}
                </div>
              );
            })}
          </div>
          {url && (
            <input
              aria-label="Campaign URL"
              value={url}
              readOnly
              onFocus={(e) => e.target.select()}
            />
          )}
          <p className="db-foot" role="status">
            {copied
              ? names[copied] + " link copied."
              : "Based on the link used at signup."}
          </p>
        </section>
      </div>
      <section className="db-box db-cohort">
        <div>
          <h2>First week</h2>
          <p>Members whose first day or week ended in this period</p>
        </div>
        <div>
          <b>{o.eligible ? o.early + " / " + o.eligible : "—"}</b>
          <p>
            {o.eligible
              ? "Saved or commented within 24 hours"
              : "No completed first days yet"}
          </p>
        </div>
        <div>
          <b>{o.fullWeek ? o.returned + " / " + o.fullWeek : "—"}</b>
          <p>
            {o.fullWeek
              ? "Saved or commented on two days within a week"
              : "No completed first weeks yet"}
          </p>
        </div>
      </section>
    </>
  );
}

export default function Dashboard() {
  const [days, setDays] = useState(30),
    [sort, setSort] = useState("new"),
    [page, setPage] = useState(1);
  const [query, search] = useState(""),
    [q, filter] = useState("");
  const [report, set] = useState<Report | null>(null),
    [error, fail] = useState(false),
    [busy, wait] = useState(true),
    [version, refresh] = useState(0);
  const [open, expand] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      filter(query.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    function restore(e: PageTransitionEvent) {
      if (e.persisted) location.reload();
    }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  useEffect(() => {
    const ctrl = new AbortController();
    wait(true);
    fail(false);
    expand("");
    const opts = new URLSearchParams({
      days: String(days),
      sort,
      page: String(page),
      q,
    });
    fetch("/api/dashboard?" + opts, { cache: "no-store", signal: ctrl.signal })
      .then(async (response) => {
        if ([401, 403].includes(response.status)) {
          set(null);
          location.replace("/");
          return;
        }
        if (!response.ok) throw new Error();
        const data = (await response.json()) as Report;
        if (!ctrl.signal.aborted) set(data);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          set(null);
          fail(true);
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) wait(false);
      });
    return () => ctrl.abort();
  }, [days, sort, page, q, version]);
  return (
    <div className="db">
      <header>
        <div className="db-flex">
          <a className="brand" href="/">
            <img src="/favicon.svg" alt="" />
            Factly
          </a>
          <div>
            <span className="db-private">
              <LockKeyhole size={15} />
              Owner only
            </span>
            <a className="outline" href="/">
              Back to feed
            </a>
          </div>
        </div>
      </header>
      <main>
        <div className="db-flex db-heading">
          <div>
            <h1>Community overview</h1>
            <p>Registered members only · Dates in UTC</p>
          </div>
          <div>
            <div className="db-tabs">
              {[7, 30, 90].map((n) => (
                <button
                  key={n}
                  aria-pressed={days === n}
                  onClick={() => {
                    setDays(n);
                    setPage(1);
                  }}
                >
                  {n} days
                </button>
              ))}
            </div>
            <button
              className="db-refresh"
              title="Refresh dashboard"
              aria-label="Refresh dashboard"
              disabled={busy}
              onClick={() => refresh((v) => v + 1)}
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>
        {error && (
          <p role="alert">
            Couldn’t load your dashboard.{" "}
            <button className="textLink" onClick={() => refresh((v) => v + 1)}>
              Try again
            </button>
          </p>
        )}
        {!report && busy && <p role="status">Loading community activity…</p>}
        {report && (
          <div aria-busy={busy}>
            <Insights report={report} />
            <section className="db-box db-members">
              <div className="db-flex">
                <h2>
                  Members <span>{num(report.matches)}</span>
                </h2>
                <div className="db-tools">
                  <label>
                    <Search size={17} />
                    <input
                      type="search"
                      placeholder="Name or handle"
                      aria-label="Find a member"
                      value={query}
                      onChange={(e) => search(e.target.value)}
                      maxLength={40}
                    />
                  </label>
                  <label>
                    <select
                      aria-label="Sort members"
                      value={sort}
                      onChange={(e) => {
                        setPage(1);
                        setSort(e.target.value);
                      }}
                    >
                      <option value="new">Newest first</option>
                      <option value="active">Last active</option>
                    </select>
                    <ChevronDown size={16} />
                  </label>
                </div>
              </div>
              <div className="db-line db-th">
                <span>Member</span>
                <span>Joined</span>
                <span>Source</span>
                <span>Last active</span>
                <span>Days active</span>
                <span>Actions</span>
                <span />
              </div>
              {report.accounts.map((a) => (
                <div className="db-person" key={a.handle}>
                  <button
                    className="db-line"
                    aria-expanded={open === a.handle}
                    onClick={() => expand(open === a.handle ? "" : a.handle)}
                  >
                    <span className="db-name">
                      <span>{a.avatar}</span>
                      <span>
                        <b>{a.name}</b>
                        <small>@{a.handle}</small>
                      </span>
                    </span>
                    <span>{date(a.joined, true) || "Earlier member"}</span>
                    <span>{names[a.channel ?? ""] ?? "Unknown"}</span>
                    <span>{date(a.last, true) || "No activity"}</span>
                    <span>{a.activeDays}</span>
                    <span>
                      <strong>{num(total(a))}</strong>
                    </span>
                    <ChevronDown size={17} />
                  </button>
                  {open === a.handle && (
                    <div className="db-details">
                      <p>
                        Joined {date(a.joined, true) || "before tracking"} ·{" "}
                        {names[a.channel ?? ""] ?? "Unknown source"} ·{" "}
                        {a.activeDays} active{" "}
                        {a.activeDays === 1 ? "day" : "days"} in this period
                      </p>
                      <Breakdown data={a} />
                    </div>
                  )}
                </div>
              ))}
              {!report.accounts.length && (
                <p className="db-empty">No matching members.</p>
              )}
              {report.matches > pageSize && (
                <div className="db-pager">
                  <button
                    disabled={page === 1 || busy}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <span>
                    Page {page} of {Math.ceil(report.matches / pageSize)}
                  </span>
                  <button
                    disabled={page * pageSize >= report.matches || busy}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </section>
            <p className="db-note">
              Updated {date(report.asOf, true)} at{" "}
              {new Date(report.asOf).toISOString().slice(11, 16)} UTC. Last
              active includes a daily visit or an action. Action totals count
              additions, even if later removed. Earlier accounts have no
              recorded signup date. Sample activity is excluded.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
