"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  X,
  Users,
} from "lucide-react";
import { apiRequest } from "../../lib/api";

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const initialForm = {
  employee_id: "",
  attendance_date: getToday(),
  check_in: "09:00",
  remarks: "",
};

export default function AttendancePage() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [checkoutRecord, setCheckoutRecord] = useState(null);
  const [checkoutTime, setCheckoutTime] = useState("18:00");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadAttendance() {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/api/attendance/");
      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load attendance records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttendance();
  }, []);

  function updateForm(e) {
    const { name, value } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleCheckIn(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        employee_id: Number(form.employee_id),
        attendance_date: form.attendance_date,
        check_in: form.check_in,
        remarks: form.remarks.trim() || null,
      };

      await apiRequest("/api/attendance/check-in", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setSuccess("Employee checked in successfully.");
      setShowCheckIn(false);
      setForm({ ...initialForm });
      await loadAttendance();
    } catch (err) {
      setError(err.message || "Check-in failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckOut(e) {
    e.preventDefault();

    if (!checkoutRecord) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/attendance/${checkoutRecord.attendance_id}/check-out`,
        {
          method: "POST",
          body: JSON.stringify({
            check_out: checkoutTime,
          }),
        }
      );

      setSuccess("Check-out recorded successfully.");
      setCheckoutRecord(null);
      await loadAttendance();
    } catch (err) {
      setError(err.message || "Check-out failed.");
    } finally {
      setSaving(false);
    }
  }

  const todayRecords = records.filter(
    (record) => record.attendance_date === getToday()
  );

  const presentCount = records.filter(
    (record) => record.attendance_status === "PRESENT"
  ).length;

  const pendingCheckout = records.filter(
    (record) => record.check_in && !record.check_out
  ).length;

  const totalHours = records.reduce(
    (total, record) => total + Number(record.total_working_hours || 0),
    0
  );

  const filteredRecords = records.filter((record) => {
    const query = search.toLowerCase();

    return (
      String(record.employee_id).includes(query) ||
      String(record.attendance_id).includes(query) ||
      record.attendance_date?.includes(query)
    );
  });

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  const labelClass = "mb-2 block text-sm font-medium text-slate-700";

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
              Attendance Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Track employee check-ins, check-outs and working hours.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadAttendance}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium hover:bg-slate-100"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={() => {
                setError("");
                setSuccess("");
                setShowCheckIn(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <LogIn size={18} />
              Check In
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

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total Records</p>
              <CalendarDays className="text-indigo-600" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-bold">{records.length}</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Present Today</p>
              <Users className="text-green-600" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-green-600">
              {todayRecords.filter(
                (record) => record.attendance_status === "PRESENT"
              ).length}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Pending Check-outs</p>
              <Clock className="text-orange-600" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-orange-600">
              {pendingCheckout}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total Working Hours</p>
              <Clock className="text-purple-600" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-purple-600">
              {totalHours.toFixed(2)}
            </h2>
          </div>
        </div>

        {/* Records */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">Attendance Records</h2>
              <p className="mt-1 text-sm text-slate-500">
                {filteredRecords.length} records found
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee ID or date..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-500">
              Loading attendance records...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <CalendarDays className="mx-auto mb-3 text-slate-300" size={40} />
              No attendance records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Record ID</th>
                    <th className="px-5 py-4">Employee ID</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Check In</th>
                    <th className="px-5 py-4">Check Out</th>
                    <th className="px-5 py-4">Working Hours</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((record) => (
                    <tr
                      key={record.attendance_id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-medium">
                        #{record.attendance_id}
                      </td>

                      <td className="px-5 py-4">
                        EMP{String(record.employee_id).padStart(4, "0")}
                      </td>

                      <td className="px-5 py-4">
                        {record.attendance_date}
                      </td>

                      <td className="px-5 py-4">
                        {record.check_in || "—"}
                      </td>

                      <td className="px-5 py-4">
                        {record.check_out || "—"}
                      </td>

                      <td className="px-5 py-4 font-medium">
                        {record.total_working_hours != null
                          ? `${Number(record.total_working_hours).toFixed(2)} hrs`
                          : "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                          {record.attendance_status || "UNKNOWN"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        {record.check_in && !record.check_out ? (
                          <button
                            onClick={() => {
                              setError("");
                              setSuccess("");
                              setCheckoutRecord(record);
                              setCheckoutTime("18:00");
                            }}
                            className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            <LogOut size={15} />
                            Check Out
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Check-in Modal */}
        {showCheckIn && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
            <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="text-xl font-bold">Employee Check In</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Record an employee's attendance.
                  </p>
                </div>

                <button
                  onClick={() => setShowCheckIn(false)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCheckIn} className="space-y-4 p-5">
                <div>
                  <label className={labelClass}>Employee ID *</label>
                  <input
                    type="number"
                    name="employee_id"
                    min="1"
                    required
                    value={form.employee_id}
                    onChange={updateForm}
                    className={inputClass}
                    placeholder="Enter employee ID (e.g. 2)"
                  />
                </div>

                <div>
                  <label className={labelClass}>Attendance Date *</label>
                  <input
                    type="date"
                    name="attendance_date"
                    required
                    value={form.attendance_date}
                    onChange={updateForm}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Check-in Time *</label>
                  <input
                    type="time"
                    name="check_in"
                    required
                    value={form.check_in}
                    onChange={updateForm}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Remarks</label>
                  <textarea
                    name="remarks"
                    value={form.remarks}
                    onChange={updateForm}
                    rows={3}
                    className={inputClass}
                    placeholder="Optional remarks..."
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowCheckIn(false)}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Confirm Check In"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Check-out Modal */}
        {checkoutRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <h2 className="text-xl font-bold">Employee Check Out</h2>

                <button
                  onClick={() => setCheckoutRecord(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCheckOut} className="space-y-4 p-5">
                <p className="text-sm text-slate-600">
                  Employee ID:{" "}
                  <strong>{checkoutRecord.employee_id}</strong>
                </p>

                <p className="text-sm text-slate-600">
                  Check-in: <strong>{checkoutRecord.check_in}</strong>
                </p>

                <div>
                  <label className={labelClass}>Check-out Time *</label>
                  <input
                    type="time"
                    required
                    value={checkoutTime}
                    onChange={(e) => setCheckoutTime(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => setCheckoutRecord(null)}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Confirm Check Out"}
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