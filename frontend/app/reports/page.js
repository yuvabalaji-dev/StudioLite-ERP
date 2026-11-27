"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import {
  Users,
  FolderKanban,
  CalendarCheck,
  ClipboardList,
  Wallet,
  RefreshCw,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock3,
  IndianRupee,
} from "lucide-react";

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600",
    green: "bg-green-50 text-green-600",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-2 text-3xl font-bold text-slate-900">
            {value}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className={`rounded-xl p-3 ${colors[color]}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

function ProgressRow({ label, value, total, color = "bg-indigo-600" }) {
  const percentage =
    total > 0 ? Math.min((value / total) * 100, 100) : 0;

  return (
    <div className="space-y-2">
      <div className="flex justify-between gap-3 text-sm">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="font-semibold text-slate-900">
          {value} ({percentage.toFixed(1)}%)
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function ChartBar({ label, value, max, color = "bg-indigo-500" }) {
  const percentage =
    max > 0 ? Math.max((value / max) * 100, value > 0 ? 2 : 0) : 0;

  return (
    <div className="flex flex-1 flex-col items-center gap-3">
      <span className="text-sm font-bold text-slate-800">{value}</span>
      <div className="flex h-40 w-full items-end justify-center rounded-xl bg-slate-50 px-2">
        <div
          className={`w-full max-w-16 rounded-t-lg ${color} transition-all duration-500`}
          style={{ height: `${percentage}%` }}
          title={`${label}: ${value}`}
        />
      </div>
      <span className="text-center text-xs font-medium text-slate-500">
        {label}
      </span>
    </div>
  );
}

export default function ReportsPage() {
  const [reports, setReports] = useState({
    employees: null,
    projects: null,
    attendance: null,
    tasks: null,
    finance: null,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  async function loadReports() {
    setLoading(true);
    setErrors({});

    const endpoints = [
      ["employees", "/api/reports/employees"],
      ["projects", "/api/reports/projects"],
      ["attendance", "/api/reports/attendance"],
      ["tasks", "/api/reports/tasks"],
      ["finance", "/api/reports/finance"],
    ];

    const results = await Promise.all(
      endpoints.map(async ([key, endpoint]) => {
        try {
          const data = await apiRequest(endpoint);
          return { key, data, error: null };
        } catch (err) {
          return {
            key,
            data: null,
            error: err.message || "Unable to load report",
          };
        }
      })
    );

    const nextReports = {};
    const nextErrors = {};

    results.forEach(({ key, data, error }) => {
      nextReports[key] = data;
      if (error) nextErrors[key] = error;
    });

    setReports(nextReports);
    setErrors(nextErrors);
    setLastUpdated(new Date());
    setLoading(false);
  }

  useEffect(() => {
    loadReports();
  }, []);

  function money(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(value || 0));
  }

  function number(value) {
    return Number(value || 0).toLocaleString("en-IN");
  }

  const employee = reports.employees;
  const project = reports.projects;
  const attendance = reports.attendance;
  const task = reports.tasks;
  const finance = reports.finance;

  const netBalance = finance
    ? Number(finance.total_payments_received || 0) -
      Number(finance.total_expenses || 0)
    : 0;

  const cards = [
    {
      title: "Total Employees",
      value: employee ? number(employee.total_employees) : "—",
      subtitle: employee
        ? `${employee.active_employees} active employees`
        : "Employee report",
      icon: Users,
      color: "indigo",
    },
    {
      title: "Total Projects",
      value: project ? number(project.total_projects) : "—",
      subtitle: project
        ? `${project.in_progress_projects} currently in progress`
        : "Project report",
      icon: FolderKanban,
      color: "blue",
    },
    {
      title: "Attendance Records",
      value: attendance ? number(attendance.total_records) : "—",
      subtitle: attendance
        ? `${attendance.present_count} present records`
        : "Attendance report",
      icon: CalendarCheck,
      color: "green",
    },
    {
      title: "Total Tasks",
      value: task ? number(task.total_tasks) : "—",
      subtitle: task
        ? `${task.completed_tasks} completed tasks`
        : "Task report",
      icon: ClipboardList,
      color: "purple",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold text-indigo-600">
              STUDIO LITE ERP / ANALYTICS
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Reports & Analytics
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Monitor business performance and operational activities.
            </p>
            {lastUpdated && (
              <p className="mt-2 text-xs text-slate-400">
                Last updated: {lastUpdated.toLocaleTimeString()}
              </p>
            )}
          </div>

          <button
            onClick={loadReports}
            disabled={loading}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Refresh Reports
          </button>
        </div>

        {/* ERROR SUMMARY */}
        {Object.keys(errors).length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center gap-2 font-semibold text-amber-800">
              <AlertCircle size={18} />
              Some reports could not be loaded
            </div>
            <div className="mt-3 space-y-1 text-sm text-amber-700">
              {Object.entries(errors).map(([key, message]) => (
                <p key={key}>
                  {key.charAt(0).toUpperCase() + key.slice(1)}: {message}
                </p>
              ))}
            </div>
            <p className="mt-2 text-xs text-amber-700">
              Your account may not have permission to access every report.
            </p>
          </div>
        )}

        {/* MAIN STATISTICS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <StatCard key={card.title} {...card} />
          ))}
        </div>

        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-center text-sm text-slate-500">
            Updating reports...
          </div>
        )}

        {/* EMPLOYEE AND PROJECT ANALYTICS */}
        <div className="grid gap-6 xl:grid-cols-2">

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Employee Overview
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Workforce distribution
                </p>
              </div>
              <Users className="text-indigo-600" size={22} />
            </div>

            {employee ? (
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3 text-center">
                    <p className="text-2xl font-bold text-slate-900">
                      {employee.total_employees}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Total</p>
                  </div>
                  <div className="rounded-xl bg-green-50 p-3 text-center">
                    <p className="text-2xl font-bold text-green-700">
                      {employee.active_employees}
                    </p>
                    <p className="mt-1 text-xs text-green-700">Active</p>
                  </div>
                  <div className="rounded-xl bg-amber-50 p-3 text-center">
                    <p className="text-2xl font-bold text-amber-700">
                      {employee.inactive_employees}
                    </p>
                    <p className="mt-1 text-xs text-amber-700">Inactive</p>
                  </div>
                </div>

                <ProgressRow
                  label="Active Employees"
                  value={employee.active_employees}
                  total={employee.total_employees}
                  color="bg-green-500"
                />
                <ProgressRow
                  label="Inactive Employees"
                  value={employee.inactive_employees}
                  total={employee.total_employees}
                  color="bg-amber-500"
                />
              </div>
            ) : (
              <EmptyReport />
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Project Overview
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Project status distribution
                </p>
              </div>
              <FolderKanban className="text-blue-600" size={22} />
            </div>

            {project ? (
              <div className="space-y-5">
                <div className="grid grid-cols-4 gap-2">
                  {[
                    ["Total", project.total_projects, "text-slate-900"],
                    ["Done", project.completed_projects, "text-green-700"],
                    ["Active", project.in_progress_projects, "text-blue-700"],
                    ["Planned", project.planned_projects, "text-amber-700"],
                  ].map(([label, value, color]) => (
                    <div key={label} className="rounded-xl bg-slate-50 p-3 text-center">
                      <p className={`text-xl font-bold ${color}`}>{value}</p>
                      <p className="mt-1 text-xs text-slate-500">{label}</p>
                    </div>
                  ))}
                </div>

                <ProgressRow
                  label="Completed"
                  value={project.completed_projects}
                  total={project.total_projects}
                  color="bg-green-500"
                />
                <ProgressRow
                  label="In Progress"
                  value={project.in_progress_projects}
                  total={project.total_projects}
                  color="bg-blue-500"
                />
                <ProgressRow
                  label="Planned"
                  value={project.planned_projects}
                  total={project.total_projects}
                  color="bg-amber-500"
                />
              </div>
            ) : (
              <EmptyReport />
            )}
          </section>
        </div>

        {/* ATTENDANCE AND TASK ANALYTICS */}
        <div className="grid gap-6 xl:grid-cols-2">

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Attendance Analytics
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Recorded attendance summary
                </p>
              </div>
              <CalendarCheck className="text-green-600" size={22} />
            </div>

            {attendance ? (
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3 text-center">
                    <p className="text-2xl font-bold text-slate-900">
                      {attendance.total_records}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Records</p>
                  </div>
                  <div className="rounded-xl bg-green-50 p-3 text-center">
                    <p className="text-2xl font-bold text-green-700">
                      {attendance.present_count}
                    </p>
                    <p className="mt-1 text-xs text-green-700">Present</p>
                  </div>
                  <div className="rounded-xl bg-red-50 p-3 text-center">
                    <p className="text-2xl font-bold text-red-700">
                      {attendance.absent_count}
                    </p>
                    <p className="mt-1 text-xs text-red-700">Absent</p>
                  </div>
                </div>

                <ProgressRow
                  label="Present Records"
                  value={attendance.present_count}
                  total={attendance.total_records}
                  color="bg-green-500"
                />
                <ProgressRow
                  label="Absent Records"
                  value={attendance.absent_count}
                  total={attendance.total_records}
                  color="bg-red-500"
                />

                <div className="rounded-xl bg-indigo-50 p-4">
                  <p className="text-sm text-indigo-700">
                    Average Working Hours
                  </p>
                  <p className="mt-1 text-3xl font-bold text-indigo-900">
                    {attendance.average_working_hours == null
                      ? "—"
                      : Number(attendance.average_working_hours).toFixed(2)}
                    <span className="ml-2 text-sm font-medium">hours</span>
                  </p>
                </div>
              </div>
            ) : (
              <EmptyReport />
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Task Analytics
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Task completion and workflow
                </p>
              </div>
              <ClipboardList className="text-purple-600" size={22} />
            </div>

            {task ? (
              <div className="space-y-6">
                <div className="grid grid-cols-4 gap-2">
                  {[
                    ["Total", task.total_tasks, "text-slate-900"],
                    ["Done", task.completed_tasks, "text-green-700"],
                    ["Active", task.in_progress_tasks, "text-blue-700"],
                    ["Pending", task.pending_tasks, "text-amber-700"],
                  ].map(([label, value, color]) => (
                    <div key={label} className="rounded-xl bg-slate-50 p-3 text-center">
                      <p className={`text-xl font-bold ${color}`}>{value}</p>
                      <p className="mt-1 text-xs text-slate-500">{label}</p>
                    </div>
                  ))}
                </div>

                <ProgressRow
                  label="Completed Tasks"
                  value={task.completed_tasks}
                  total={task.total_tasks}
                  color="bg-green-500"
                />
                <ProgressRow
                  label="In Progress Tasks"
                  value={task.in_progress_tasks}
                  total={task.total_tasks}
                  color="bg-blue-500"
                />
                <ProgressRow
                  label="Pending Tasks"
                  value={task.pending_tasks}
                  total={task.total_tasks}
                  color="bg-amber-500"
                />

                <div className="rounded-xl bg-purple-50 p-4">
                  <p className="text-sm text-purple-700">Completion Rate</p>
                  <p className="mt-1 text-3xl font-bold text-purple-900">
                    {task.total_tasks > 0
                      ? ((task.completed_tasks / task.total_tasks) * 100).toFixed(1)
                      : "0.0"}
                    %
                  </p>
                </div>
              </div>
            ) : (
              <EmptyReport />
            )}
          </section>
        </div>

        {/* FINANCIAL REPORT */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Financial Overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Invoice, payment and approved expense summary
              </p>
            </div>
            <Wallet className="text-indigo-600" size={24} />
          </div>

          {finance ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Invoiced Amount"
                value={money(finance.total_invoice_amount)}
                subtitle="Non-draft invoices"
                icon={IndianRupee}
                color="indigo"
              />
              <StatCard
                title="Payments Received"
                value={money(finance.total_payments_received)}
                subtitle="Completed payments"
                icon={CheckCircle2}
                color="green"
              />
              <StatCard
                title="Approved Expenses"
                value={money(finance.total_expenses)}
                subtitle="Approved expenses"
                icon={TrendingUp}
                color="amber"
              />
              <StatCard
                title="Net Cash Balance"
                value={money(netBalance)}
                subtitle="Received payments minus expenses"
                icon={Wallet}
                color={netBalance >= 0 ? "green" : "amber"}
              />
            </div>
          ) : (
            <EmptyReport />
          )}
        </section>

        {/* CHARTS */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">
              Business Performance Charts
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Visual comparison of operational metrics
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <h3 className="mb-5 font-semibold text-slate-800">
                Project Status
              </h3>
              {project ? (
                <div className="flex items-end gap-4">
                  <ChartBar
                    label="Completed"
                    value={project.completed_projects}
                    max={project.total_projects}
                    color="bg-green-500"
                  />
                  <ChartBar
                    label="In Progress"
                    value={project.in_progress_projects}
                    max={project.total_projects}
                    color="bg-blue-500"
                  />
                  <ChartBar
                    label="Planned"
                    value={project.planned_projects}
                    max={project.total_projects}
                    color="bg-amber-500"
                  />
                </div>
              ) : (
                <EmptyReport />
              )}
            </div>

            <div>
              <h3 className="mb-5 font-semibold text-slate-800">
                Task Status
              </h3>
              {task ? (
                <div className="flex items-end gap-4">
                  <ChartBar
                    label="Completed"
                    value={task.completed_tasks}
                    max={task.total_tasks}
                    color="bg-green-500"
                  />
                  <ChartBar
                    label="In Progress"
                    value={task.in_progress_tasks}
                    max={task.total_tasks}
                    color="bg-blue-500"
                  />
                  <ChartBar
                    label="Pending"
                    value={task.pending_tasks}
                    max={task.total_tasks}
                    color="bg-amber-500"
                  />
                </div>
              ) : (
                <EmptyReport />
              )}
            </div>
          </div>
        </section>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
          <Clock3 size={16} />
          Report figures are based on the records currently stored in Studio Lite ERP.
        </div>

      </div>
    </div>
  );
}

function EmptyReport() {
  return (
    <div className="rounded-xl bg-slate-50 p-10 text-center text-sm text-slate-500">
      No report data available, or access is restricted for this account.
    </div>
  );
}