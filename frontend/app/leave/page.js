"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  XCircle,
  X,
  Clock,
  ClipboardList,
} from "lucide-react";
import { apiRequest } from "../../lib/api";

const initialForm = {
  employee_id: "",
  leave_type_id: "",
  start_date: "",
  end_date: "",
  reason: "",
};

const initialTypeForm = {
  leave_type_name: "",
  annual_allowance: "",
  description: "",
  is_paid: true,
};

export default function LeavePage() {
  const [requests, setRequests] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [typeForm, setTypeForm] = useState(initialTypeForm);
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [requestData, typeData] = await Promise.all([
        apiRequest("/api/leave/"),
        apiRequest("/api/leave/types"),
      ]);

      setRequests(Array.isArray(requestData) ? requestData : []);
      setLeaveTypes(Array.isArray(typeData) ? typeData : []);
    } catch (err) {
      setError(err.message || "Unable to load leave information.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateForm(e) {
    const { name, value } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function updateTypeForm(e) {
    const { name, value, type, checked } = e.target;
    setTypeForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleApplyLeave(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        employee_id: Number(form.employee_id),
        leave_type_id: Number(form.leave_type_id),
        start_date: form.start_date,
        end_date: form.end_date,
        reason: form.reason.trim() || null,
      };

      await apiRequest("/api/leave/", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setSuccess("Leave application submitted successfully.");
      setShowApplyForm(false);
      setForm({ ...initialForm });
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to submit leave application.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDecision(requestId, decision) {
    const action = decision === "approve" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this leave request?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiRequest(`/api/leave/${requestId}/${action}`, {
        method: "PUT",
        body: JSON.stringify({
          remarks: null,
        }),
      });

      setSuccess(`Leave request ${action}d successfully.`);
      await loadData();
    } catch (err) {
      setError(err.message || `Unable to ${action} leave request.`);
    }
  }

  async function handleCreateType(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        leave_type_name: typeForm.leave_type_name,
        annual_allowance: typeForm.annual_allowance
          ? Number(typeForm.annual_allowance)
          : null,
        description: typeForm.description.trim() || null,
        is_paid: typeForm.is_paid,
      };

      await apiRequest("/api/leave/types", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setSuccess("Leave type created successfully.");
      setShowTypeForm(false);
      setTypeForm({ ...initialTypeForm });
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to create leave type.");
    } finally {
      setSaving(false);
    }
  }

  const pendingCount = requests.filter(
    (item) => item.request_status === "PENDING"
  ).length;

  const approvedCount = requests.filter(
    (item) => item.request_status === "APPROVED"
  ).length;

  const rejectedCount = requests.filter(
    (item) => item.request_status === "REJECTED"
  ).length;

  const filteredRequests = requests.filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch =
      String(item.employee_id).includes(query) ||
      String(item.leave_request_id).includes(query) ||
      String(item.leave_type_id).includes(query);

    const matchesStatus =
      statusFilter === "ALL" || item.request_status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  function getLeaveTypeName(id) {
    const type = leaveTypes.find(
      (item) => item.leave_type_id === id
    );

    return type?.leave_type_name || `Type #${id}`;
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-700";

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <CalendarDays size={16} />
              Human Resources
            </div>

            <h1 className="mt-2 text-3xl font-bold">
              Leave Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage employee leave applications and approvals.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadData}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium hover:bg-slate-100"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={() => {
                setError("");
                setSuccess("");
                setShowTypeForm(true);
              }}
              className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              <Plus size={17} />
              Leave Type
            </button>

            <button
              onClick={() => {
                setError("");
                setSuccess("");
                setShowApplyForm(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={18} />
              Apply Leave
            </button>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total Requests</p>
              <ClipboardList className="text-indigo-600" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-bold">{requests.length}</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Pending</p>
              <Clock className="text-orange-600" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-orange-600">
              {pendingCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Approved</p>
              <CheckCircle className="text-green-600" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-green-600">
              {approvedCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Rejected</p>
              <XCircle className="text-red-600" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-red-600">
              {rejectedCount}
            </h2>
          </div>
        </div>

        {/* Leave Types */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Leave Types</h2>
              <p className="mt-1 text-sm text-slate-500">
                Available leave categories.
              </p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {leaveTypes.length} Types
            </span>
          </div>

          {leaveTypes.length === 0 ? (
            <p className="text-sm text-slate-500">
              No active leave types available.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {leaveTypes.map((type) => (
                <div
                  key={type.leave_type_id}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                >
                  <p className="font-semibold text-slate-800">
                    {type.leave_type_name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Annual allowance: {type.annual_allowance ?? "Not specified"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {type.is_paid ? "Paid leave" : "Unpaid leave"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Requests Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">Leave Applications</h2>
              <p className="mt-1 text-sm text-slate-500">
                {filteredRequests.length} requests found
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search employee ID..."
                  className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 sm:w-52"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-500">
              Loading leave requests...
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="p-12 text-center">
              <CalendarDays className="mx-auto text-slate-300" size={40} />
              <p className="mt-3 font-medium text-slate-700">
                No leave requests found
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Request ID</th>
                    <th className="px-5 py-4">Employee ID</th>
                    <th className="px-5 py-4">Leave Type</th>
                    <th className="px-5 py-4">Start Date</th>
                    <th className="px-5 py-4">End Date</th>
                    <th className="px-5 py-4">Days</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredRequests.map((item) => (
                    <tr
                      key={item.leave_request_id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-medium">
                        #{item.leave_request_id}
                      </td>

                      <td className="px-5 py-4">
                        EMP{String(item.employee_id).padStart(4, "0")}
                      </td>

                      <td className="px-5 py-4">
                        {getLeaveTypeName(item.leave_type_id)}
                      </td>

                      <td className="px-5 py-4">{item.start_date}</td>
                      <td className="px-5 py-4">{item.end_date}</td>

                      <td className="px-5 py-4 font-medium">
                        {Number(item.total_days).toFixed(1)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.request_status === "APPROVED"
                              ? "bg-green-100 text-green-700"
                              : item.request_status === "REJECTED"
                              ? "bg-red-100 text-red-700"
                              : "bg-orange-100 text-orange-700"
                          }`}
                        >
                          {item.request_status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {item.request_status === "PENDING" ? (
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() =>
                                handleDecision(
                                  item.leave_request_id,
                                  "approve"
                                )
                              }
                              className="rounded-lg p-2 text-green-600 hover:bg-green-50"
                              title="Approve"
                            >
                              <CheckCircle size={19} />
                            </button>

                            <button
                              onClick={() =>
                                handleDecision(
                                  item.leave_request_id,
                                  "reject"
                                )
                              }
                              className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                              title="Reject"
                            >
                              <XCircle size={19} />
                            </button>
                          </div>
                        ) : (
                          <div className="text-right text-xs text-slate-400">
                            No actions
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Apply Leave Modal */}
        {showApplyForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
            <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <h2 className="text-xl font-bold">Apply for Leave</h2>
                <button
                  onClick={() => setShowApplyForm(false)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleApplyLeave} className="space-y-4 p-5">
                <div>
                  <label className={labelClass}>Employee ID *</label>
                  <input
                    type="number"
                    min="1"
                    name="employee_id"
                    value={form.employee_id}
                    onChange={updateForm}
                    required
                    className={inputClass}
                    placeholder="Enter employee ID"
                  />
                </div>

                <div>
                  <label className={labelClass}>Leave Type *</label>
                  <select
                    name="leave_type_id"
                    value={form.leave_type_id}
                    onChange={updateForm}
                    required
                    className={inputClass}
                  >
                    <option value="">Select leave type</option>
                    {leaveTypes.map((type) => (
                      <option
                        key={type.leave_type_id}
                        value={type.leave_type_id}
                      >
                        {type.leave_type_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Start Date *</label>
                    <input
                      type="date"
                      name="start_date"
                      value={form.start_date}
                      onChange={updateForm}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>End Date *</label>
                    <input
                      type="date"
                      name="end_date"
                      value={form.end_date}
                      onChange={updateForm}
                      min={form.start_date || undefined}
                      required
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Reason</label>
                  <textarea
                    name="reason"
                    value={form.reason}
                    onChange={updateForm}
                    rows={3}
                    className={inputClass}
                    placeholder="Enter reason for leave..."
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowApplyForm(false)}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || leaveTypes.length === 0}
                    className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {saving ? "Submitting..." : "Submit Application"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Create Leave Type Modal */}
        {showTypeForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
            <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <h2 className="text-xl font-bold">Create Leave Type</h2>
                <button
                  onClick={() => setShowTypeForm(false)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateType} className="space-y-4 p-5">
                <div>
                  <label className={labelClass}>Leave Type Name *</label>
                  <input
                    name="leave_type_name"
                    value={typeForm.leave_type_name}
                    onChange={updateTypeForm}
                    required
                    minLength={2}
                    maxLength={100}
                    className={inputClass}
                    placeholder="e.g. Casual Leave"
                  />
                </div>

                <div>
                  <label className={labelClass}>Annual Allowance</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    name="annual_allowance"
                    value={typeForm.annual_allowance}
                    onChange={updateTypeForm}
                    className={inputClass}
                    placeholder="e.g. 12"
                  />
                </div>

                <div>
                  <label className={labelClass}>Description</label>
                  <textarea
                    name="description"
                    value={typeForm.description}
                    onChange={updateTypeForm}
                    rows={3}
                    className={inputClass}
                    placeholder="Describe this leave type..."
                  />
                </div>

                <label className="flex items-center gap-3 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    name="is_paid"
                    checked={typeForm.is_paid}
                    onChange={updateTypeForm}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  This is paid leave
                </label>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowTypeForm(false)}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {saving ? "Creating..." : "Create Leave Type"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}