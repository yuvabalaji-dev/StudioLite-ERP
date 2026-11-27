
"use client";

import { useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, CalendarDays, ClipboardList,
  FolderKanban, CheckSquare, Building2, Wallet,
  Bell, Search, Settings, ChevronDown, MoreHorizontal,
  Plus, Clock3, CircleCheck, TrendingUp, BriefcaseBusiness,
  Menu, X, FileText, MessageSquare, ChartNoAxesCombined,
  LogOut, UserCircle, ShieldCheck
} from "lucide-react";

import { apiRequest } from "../lib/api";
import { useState, useEffect } from "react";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Employees", icon: Users },
  { label: "Attendance", icon: CalendarDays },
  { label: "Leave Management", icon: ClipboardList },
  { label: "Performance", icon: TrendingUp },
  { label: "Projects", icon: FolderKanban },
  { label: "Tasks & Workflow", icon: CheckSquare },
  { label: "Clients & CRM", icon: Building2 },
  { label: "Finance", icon: Wallet },
  { label: "Communication", icon: MessageSquare },
  { label: "Reports & Analytics", icon: ChartNoAxesCombined },
];

const months = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

export default function Dashboard() {
  const router = useRouter();

  const [active, setActive] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [projectList, setProjectList] = useState([]);
  const [taskList, setTaskList] = useState([]);
  const [invoiceList, setInvoiceList] = useState([]);

  const [reports, setReports] = useState({
    employees: null,
    projects: null,
    attendance: null,
    tasks: null,
    finance: null,
  });

  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  // LOGOUT

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    setProfileOpen(false);
    router.replace("/login");
  };

  // LOAD DASHBOARD DATA

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [
          employees,
          projects,
          attendance,
          tasks,
          finance,
          projectData,
          taskData,
          invoices,
        ] = await Promise.all([
          apiRequest("/api/reports/employees"),
          apiRequest("/api/reports/projects"),
          apiRequest("/api/reports/attendance"),
          apiRequest("/api/reports/tasks"),
          apiRequest("/api/reports/finance"),
          apiRequest("/api/projects/"),
          apiRequest("/api/tasks/"),
          apiRequest("/api/finance/invoices"),
        ]);

        setReports({
          employees,
          projects,
          attendance,
          tasks,
          finance,
        });

        setProjectList(
          Array.isArray(projectData) ? projectData : []
        );

        setTaskList(
          Array.isArray(taskData) ? taskData : []
        );

        setInvoiceList(
          Array.isArray(invoices) ? invoices : []
        );

      } catch (error) {
        setApiError(
          error.message || "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  // CURRENCY FORMATTER

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // DASHBOARD STATISTICS

  const stats = [
    {
      label: "Total Employees",
      value: reports.employees?.total_employees ?? "—",
      icon: Users,
      color: "blue",
      note: `${reports.employees?.active_employees ?? 0} active employees`,
    },
    {
      label: "Active Projects",
      value: reports.projects?.in_progress_projects ?? "—",
      icon: BriefcaseBusiness,
      color: "violet",
      note: `${reports.projects?.total_projects ?? 0} total projects`,
    },
    {
      label: "Pending Tasks",
      value: reports.tasks?.pending_tasks ?? "—",
      icon: CheckSquare,
      color: "amber",
      note: `${reports.tasks?.in_progress_tasks ?? 0} in progress`,
    },
    {
      label: "Payments Received",
      value: reports.finance
        ? formatCurrency(reports.finance.total_payments_received)
        : "—",
      icon: Wallet,
      color: "emerald",
      note: "Total completed payments",
    },
  ];

  // PROJECT STATISTICS

  const projectTotal = reports.projects?.total_projects || 0;
  const inProgress = reports.projects?.in_progress_projects || 0;
  const completed = reports.projects?.completed_projects || 0;
  const planned = reports.projects?.planned_projects || 0;

  const inProgressPct = projectTotal
    ? (inProgress / projectTotal) * 100
    : 0;

  const completedPct = projectTotal
    ? (completed / projectTotal) * 100
    : 0;

  // ATTENDANCE AND TASK STATISTICS

  const attendanceTotal = reports.attendance?.total_records || 0;

  const attendanceRate = attendanceTotal
    ? Math.round(
        (reports.attendance.present_count / attendanceTotal) * 100
      )
    : 0;

  const completedTasks = reports.tasks?.completed_tasks || 0;

  // FINANCE CALCULATIONS

  const currentYear = new Date().getFullYear();

  const totalInvoiceAmount = Number(
    reports.finance?.total_invoice_amount || 0
  );

  const totalPaymentsReceived = Number(
    reports.finance?.total_payments_received || 0
  );

  const totalExpenses = Number(
    reports.finance?.total_expenses || 0
  );

  const netBalance = totalPaymentsReceived - totalExpenses;

  // MONTHLY REVENUE

  const monthlyRevenue = Array.from(
    { length: 12 },
    (_, monthIndex) => {
      return invoiceList
        .filter((invoice) => {
          const date = new Date(invoice.issue_date);

          return (
            date.getFullYear() === currentYear &&
            date.getMonth() === monthIndex &&
            invoice.invoice_status !== "DRAFT"
          );
        })
        .reduce(
          (total, invoice) =>
            total + Number(invoice.total_amount || 0),
          0
        );
    }
  );

  const maxMonthlyRevenue = Math.max(...monthlyRevenue, 1);

  const revenue = monthlyRevenue.map((amount) =>
    amount > 0
      ? Math.max((amount / maxMonthlyRevenue) * 100, 3)
      : 0
  );

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-800 [&_button]:cursor-pointer">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}

        <aside
          className={`${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          } fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#111827] text-white transition-transform duration-300 lg:static lg:translate-x-0`}
        >
          <div className="flex h-[82px] items-center justify-between border-b border-white/10 px-6">
            <div>
              <h1 className="text-[22px] font-extrabold tracking-tight">
                studio<span className="text-blue-400">lite.</span>
              </h1>
              <p className="text-[10px] tracking-[2px] text-slate-400">
                ENTERPRISE PLATFORM
              </p>
            </div>

            <button
              onClick={() => setMenuOpen(false)}
              className="rounded-lg p-2 transition hover:bg-white/10 lg:hidden"
            >
              <X size={21} />
            </button>
          </div>

          <div className="px-5 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[2px] text-slate-500">
              Workspace
            </p>

            <nav className="space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const selected = active === item.label;

                return (
                  <button
                    key={item.label}
                    onClick={() => {
                      setMenuOpen(false);

                      const routes = {
                        "Overview": "/",
                        "Employees": "/employees",
                        "Attendance": "/attendance",
                        "Leave Management": "/leave",
                        "Performance": "/performance",
                        "Projects": "/projects",
                        "Tasks & Workflow": "/tasks",
                        "Clients & CRM": "/crm",
                        "Finance": "/finance",
                        "Communication": "/communication",
                        "Reports & Analytics": "/reports",
                      };

                      const route = routes[item.label];

                      if (route) {
                        setActive(item.label);
                        router.push(route);
                      }
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium transition-all duration-200 hover:translate-x-1 ${
                      selected
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-900/40"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon size={18} strokeWidth={1.8} />
                    {item.label}

                    {selected && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* WORKSPACE SETTINGS */}

          <div className="mt-auto p-5">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-blue-400/40 hover:bg-white/[0.08]">
              <div className="mb-3 flex items-center gap-2">
                <div className="rounded-lg bg-blue-500/20 p-2 text-blue-400">
                  <Settings size={17} />
                </div>
                <span className="text-xs font-semibold">
                  Workspace settings
                </span>
              </div>

              <p className="text-[11px] leading-5 text-slate-400">
                Manage your organization and preferences.
              </p>

              <button
                onClick={() => setActive("Settings")}
                className="mt-3 text-xs font-semibold text-blue-400 transition hover:text-blue-300"
              >
                Configure workspace →
              </button>
            </div>

            <p className="mt-5 text-center text-[10px] text-slate-600">
              STUDIO LITE ERP · VERSION 1.0.0
            </p>
          </div>
        </aside>

        {menuOpen && (
          <button
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-40 cursor-pointer bg-black/40 lg:hidden"
          />
        )}

        {/* MAIN AREA */}

        <main className="min-w-0 flex-1">

          {/* TOPBAR */}

          <header className="sticky top-0 z-30 flex h-[82px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl md:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMenuOpen(true)}
                className="rounded-lg p-2 transition hover:bg-slate-100 lg:hidden"
              >
                <Menu size={21} />
              </button>

              <div>
                <p className="text-[11px] font-medium text-slate-400">
                  Workspace / {active}
                </p>

                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  {active}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3 md:gap-5">

              {/* SEARCH */}

              <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition focus-within:border-blue-400 focus-within:bg-white md:flex">
                <Search size={16} className="text-slate-400" />

                <input
                  placeholder="Search anything..."
                  className="w-36 bg-transparent text-xs outline-none placeholder:text-slate-400"
                />

                <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] text-slate-400">
                  ⌘ K
                </span>
              </div>

              {/* NOTIFICATIONS */}

              <button
                aria-label="Notifications"
                className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-rose-500" />
              </button>

              <div className="h-8 w-px bg-slate-200" />

              {/* ADMIN PROFILE DROPDOWN */}

              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  aria-expanded={profileOpen}
                  aria-label="Administrator profile menu"
                  className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-100"
                >
                  <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-md shadow-blue-200">
                    Y

                    <span className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                  </div>

                  <div className="hidden text-left sm:block">
                    <p className="text-xs font-bold text-slate-800">
                      Administrator
                    </p>
                    <p className="text-[10px] text-slate-400">
                      System Admin
                    </p>
                  </div>

                  <ChevronDown
                    size={15}
                    className={`hidden text-slate-400 transition-transform duration-200 sm:block ${
                      profileOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {profileOpen && (
                  <>
                    <button
                      aria-label="Close profile menu"
                      onClick={() => setProfileOpen(false)}
                      className="fixed inset-0 z-40 cursor-default"
                    />

                    <div className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/50 animate-in fade-in slide-in-from-top-2 duration-200">

                      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-5 text-white">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/15 text-lg font-bold">
                            Y
                          </div>

                          <div>
                            <p className="text-sm font-bold">
                              Administrator
                            </p>
                            <p className="mt-0.5 text-[10px] text-blue-100">
                              System Administrator
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center gap-2 text-[10px] text-blue-100">
                          <ShieldCheck size={13} />
                          Authorized workspace account
                        </div>
                      </div>

                      <div className="p-2">
                        <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-slate-600">
                          <UserCircle size={18} className="text-slate-400" />
                          <div>
                            <p className="text-xs font-semibold text-slate-800">
                              Administrator Account
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Manage your workspace
                            </p>
                          </div>
                        </div>

                        <div className="my-1 border-t border-slate-100" />

                        <button
                          onClick={handleLogout}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 hover:text-red-700"
                        >
                          <div className="rounded-lg bg-red-50 p-2 transition group-hover:bg-red-100">
                            <LogOut size={16} />
                          </div>

                          <span>Sign out</span>

                          <span className="ml-auto text-[10px] font-medium text-red-400">
                            Logout
                          </span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* DASHBOARD CONTENT */}

          <div className="mx-auto max-w-[1600px] p-5 md:p-8">

            {/* WELCOME */}

            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-blue-600">
                  {new Date().toLocaleDateString("en-IN", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>

                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 md:text-[30px]">
                  Good morning, Administrator 👋
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Here's what's happening across your organization today.
                </p>
              </div>

              <button className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-xs font-semibold text-white shadow-lg shadow-blue-200 transition duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl active:translate-y-0">
                <Plus size={16} />
                Create New
              </button>
            </div>

            {/* STAT CARDS */}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;

                const iconColors = {
                  blue: "bg-blue-50 text-blue-600",
                  violet: "bg-violet-50 text-violet-600",
                  amber: "bg-amber-50 text-amber-600",
                  emerald: "bg-emerald-50 text-emerald-600",
                };

                return (
                  <div
                    key={stat.label}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/60"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-medium text-slate-500">
                        {stat.label}
                      </p>

                      <div className={`rounded-xl p-3 transition duration-300 group-hover:scale-110 ${iconColors[stat.color]}`}>
                        <Icon size={19} />
                      </div>
                    </div>

                    <div className="mt-4 flex items-end justify-between">
                      <h3 className="text-[30px] font-extrabold tracking-tight text-slate-900">
                        {stat.value}
                      </h3>

                      <span className="mb-1 rounded-lg bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-600">
                        {loading ? "Loading..." : "Live Data"}
                      </span>
                    </div>

                    <p className="mt-2 text-[11px] text-slate-400">
                      {stat.note}
                    </p>
                  </div>
                );
              })}
            </section>

            {apiError && (
              <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                Dashboard API Error: {apiError}
              </p>
            )}

            {/* CHARTS */}

            <section className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-3">

              {/* REVENUE OVERVIEW */}

              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:shadow-lg xl:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-[15px] font-bold text-slate-900">
                      Revenue Overview
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Monthly invoiced revenue performance
                    </p>
                  </div>

                  <button className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50">
                    This year <ChevronDown size={13} />
                  </button>
                </div>

                <div className="mt-6">
                  <p className="text-3xl font-extrabold tracking-tight text-slate-900">
                    {loading ? "Loading..." : formatCurrency(totalInvoiceAmount)}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Total invoiced amount excluding drafts
                  </p>
                </div>

                <div className="mt-6 flex h-[190px] items-end gap-2 sm:gap-4">
                  {revenue.map((height, index) => (
                    <div
                      key={index}
                      className="group flex h-full flex-1 flex-col justify-end"
                    >
                      <div
                        className="relative w-full rounded-t-lg bg-blue-100 transition-all duration-300 group-hover:bg-blue-300"
                        style={{ height: `${height}%` }}
                      >
                        <div
                          className="absolute inset-x-0 bottom-0 rounded-t-lg bg-gradient-to-t from-blue-700 to-blue-400 transition-all group-hover:from-blue-600"
                          style={{ height: "72%" }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex justify-between text-[10px] font-medium text-slate-400">
                  {months.map((month) => (
                    <span key={month}>{month}</span>
                  ))}
                </div>

                {/* FINANCE SUMMARY */}

                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
                  <div>
                    <p className="text-[10px] text-slate-400">
                      Invoiced Amount
                    </p>
                    <p className="mt-1 text-sm font-bold text-blue-600">
                      {formatCurrency(totalInvoiceAmount)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-slate-400">
                      Payments Received
                    </p>
                    <p className="mt-1 text-sm font-bold text-emerald-600">
                      {formatCurrency(totalPaymentsReceived)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-slate-400">
                      Approved Expenses
                    </p>
                    <p className="mt-1 text-sm font-bold text-rose-600">
                      {formatCurrency(totalExpenses)}
                    </p>
                  </div>

                  <div className="col-span-2 sm:col-span-3">
                    <p className="text-[10px] text-slate-400">
                      Net Cash Balance
                    </p>
                    <p className={`mt-1 text-sm font-bold ${
                      netBalance >= 0
                        ? "text-blue-600"
                        : "text-rose-600"
                    }`}>
                      {formatCurrency(netBalance)}
                    </p>
                  </div>
                </div>
              </div>

              {/* PROJECT STATUS */}

              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[15px] font-bold text-slate-900">
                      Project Status
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Current project distribution
                    </p>
                  </div>

                  <button
                    aria-label="Project options"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
                  >
                    <MoreHorizontal size={19} />
                  </button>
                </div>

                <div
                  className="relative mx-auto mt-8 flex h-44 w-44 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
                  style={{
                    background: `conic-gradient(
                      #3b82f6 0% ${inProgressPct}%,
                      #8b5cf6 ${inProgressPct}% ${inProgressPct + completedPct}%,
                      #e2e8f0 ${inProgressPct + completedPct}% 100%
                    )`
                  }}
                >
                  <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
                    <p className="text-3xl font-extrabold text-slate-900">
                      {projectTotal}
                    </p>

                    <p className="text-[10px] text-slate-400">
                      Total Projects
                    </p>
                  </div>
                </div>

                <div className="mt-7 space-y-4">
                  {[
                    {
                      label: "In Progress",
                      count: inProgress,
                      color: "bg-blue-500"
                    },
                    {
                      label: "Completed",
                      count: completed,
                      color: "bg-violet-500"
                    },
                    {
                      label: "Planned",
                      count: planned,
                      color: "bg-slate-300"
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="flex items-center gap-2 text-slate-500">
                        <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                        {item.label}
                      </span>

                      <span className="font-bold text-slate-800">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* PROJECTS + TASKS */}

            <section className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-5">

              {/* ACTIVE PROJECTS */}

              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:shadow-lg xl:col-span-3">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h3 className="text-[15px] font-bold text-slate-900">
                      Active Projects
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Monitor project delivery and progress
                    </p>
                  </div>

                  <button
                    onClick={() => router.push("/projects")}
                    className="text-xs font-bold text-blue-600 transition hover:text-blue-700"
                  >
                    View all →
                  </button>
                </div>

                <div className="space-y-6">
                  {projectList.map((project) => (
                    <div key={project.project_id}>
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-800">
                            {project.project_name}
                          </p>

                          <p className="mt-1 text-[11px] text-slate-400">
                            {project.project_code}
                          </p>
                        </div>

                        <span className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-blue-600">
                          {project.project_status}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all duration-700"
                          style={{
                            width: `${Math.min(
                              Math.max(Number(project.progress_percentage) || 0, 0),
                              100
                            )}%`
                          }}
                        />
                      </div>

                      <p className="mt-2 text-right text-[10px] font-semibold text-slate-500">
                        {Number(project.progress_percentage) || 0}% completed
                      </p>
                    </div>
                  ))}

                  {projectList.length === 0 && !loading && (
                    <p className="text-xs text-slate-400">
                      No projects available.
                    </p>
                  )}
                </div>
              </div>

              {/* RECENT TASKS */}

              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:shadow-lg xl:col-span-2">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h3 className="text-[15px] font-bold text-slate-900">
                      Recent Tasks
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Latest team assignments
                    </p>
                  </div>

                  <button
                    aria-label="Task options"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
                  >
                    <MoreHorizontal size={19} />
                  </button>
                </div>

                <div className="space-y-5">
                  {taskList.map((task) => (
                    <div
                      key={task.task_id}
                      className="flex items-start gap-3"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[11px] font-bold text-blue-600">
                        {task.task_id}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold leading-5 text-slate-800">
                          {task.task_title}
                        </p>

                        <p className="mt-1 text-[10px] text-slate-400">
                          Assigned to Employee #{task.assigned_to}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-2">
                          <span className="rounded-md bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-700">
                            {task.priority}
                          </span>

                          <span className="rounded-md bg-blue-50 px-2 py-1 text-[9px] font-bold text-blue-700">
                            {task.task_status}
                          </span>
                        </div>

                        <p className="mt-2 text-[10px] text-slate-400">
                          Due: {task.due_date}
                        </p>
                      </div>

                      <button
                        aria-label="Task details"
                        className="text-slate-300 transition hover:text-slate-600"
                      >
                        <MoreHorizontal size={17} />
                      </button>
                    </div>
                  ))}

                  {taskList.length === 0 && !loading && (
                    <p className="text-xs text-slate-400">
                      No tasks available.
                    </p>
                  )}
                </div>

                <button
                  onClick={() => router.push("/tasks")}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-3 text-xs font-semibold text-slate-500 transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600"
                >
                  <Plus size={14} />
                  Add New Task
                </button>
              </div>
            </section>

            {/* BOTTOM ACTIVITY */}

            <section className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">

              {/* QUICK INSIGHTS */}

              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:shadow-lg">
                <h3 className="text-[15px] font-bold text-slate-900">
                  Quick Insights
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  Key organization metrics
                </p>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-blue-50/70 p-4 transition hover:-translate-y-1 hover:shadow-md">
                    <Clock3 className="text-blue-600" size={19} />

                    <p className="mt-3 text-2xl font-extrabold text-slate-900">
                      {attendanceRate}%
                    </p>

                    <p className="mt-1 text-[11px] text-slate-500">
                      Attendance Rate
                    </p>
                  </div>

                  <div className="rounded-xl bg-violet-50/70 p-4 transition hover:-translate-y-1 hover:shadow-md">
                    <CircleCheck className="text-violet-600" size={19} />

                    <p className="mt-3 text-2xl font-extrabold text-slate-900">
                      {completedTasks}
                    </p>

                    <p className="mt-1 text-[11px] text-slate-500">
                      Tasks Completed
                    </p>
                  </div>
                </div>
              </div>

              {/* RECENT ACTIVITY */}

              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:shadow-lg">
                <h3 className="text-[15px] font-bold text-slate-900">
                  Recent Activity
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  Latest workspace updates
                </p>

                <div className="mt-5 space-y-5">
                  {[
                    {
                      icon: Users,
                      color: "bg-blue-50 text-blue-600",
                      title: "New employee registered",
                      time: "10 minutes ago",
                      detail: "HR team added a new employee"
                    },
                    {
                      icon: FolderKanban,
                      color: "bg-violet-50 text-violet-600",
                      title: "Project milestone updated",
                      time: "35 minutes ago",
                      detail: "ERP Development milestone updated"
                    },
                    {
                      icon: FileText,
                      color: "bg-emerald-50 text-emerald-600",
                      title: "Report generated",
                      time: "1 hour ago",
                      detail: "Monthly performance report"
                    },
                  ].map((activity) => {
                    const Icon = activity.icon;

                    return (
                      <div
                        key={activity.title}
                        className="flex items-center gap-3"
                      >
                        <div className={`rounded-xl p-2.5 ${activity.color}`}>
                          <Icon size={17} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800">
                            {activity.title}
                          </p>

                          <p className="mt-1 text-[10px] text-slate-400">
                            {activity.detail}
                          </p>
                        </div>

                        <span className="whitespace-nowrap text-[9px] text-slate-400">
                          {activity.time}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* FOOTER */}

            <footer className="py-8 text-center text-[10px] text-slate-400">
              © 2026 Studio Lite ERP · Built for smarter business management
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
