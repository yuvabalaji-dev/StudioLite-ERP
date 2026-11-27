"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { apiRequest } from "../../lib/api";

const emptyForm = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  department_id: "",
  designation_id: "",
  date_of_joining: new Date().toISOString().split("T")[0],
  employment_status: "ACTIVE",
};

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadEmployees() {
    try {
      setLoading(true);
      setError("");
      const data = await apiRequest("/api/employees/");
      setEmployees(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load employees.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEmployees();
  }, []);

  function updateField(e) {
    const { name, value } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(employee) {
    setEditingId(employee.employee_id);
    setForm({
      first_name: employee.first_name || "",
      last_name: employee.last_name || "",
      email: employee.email || "",
      phone: employee.phone || "",
      department_id: employee.department_id ?? "",
      designation_id: employee.designation_id ?? "",
      date_of_joining: employee.date_of_joining || "",
      employment_status: employee.employment_status || "ACTIVE",
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        phone: form.phone.trim() || null,
        department_id: form.department_id
          ? Number(form.department_id)
          : null,
        designation_id: form.designation_id
          ? Number(form.designation_id)
          : null,
      };

      if (editingId) {
        await apiRequest(`/api/employees/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Employee updated successfully.");
      } else {
        await apiRequest("/api/employees/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Employee added successfully.");
      }

      closeForm();
      await loadEmployees();
    } catch (err) {
      setError(err.message || "Unable to save employee.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(employee) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${employee.first_name} ${employee.last_name}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");
      await apiRequest(`/api/employees/${employee.employee_id}`, {
        method: "DELETE",
      });
      setSuccess("Employee deleted successfully.");
      await loadEmployees();
    } catch (err) {
      setError(err.message || "Unable to delete employee.");
    }
  }

  const filteredEmployees = employees.filter((employee) => {
    const fullName =
      `${employee.first_name} ${employee.last_name}`.toLowerCase();

    return (
      fullName.includes(search.toLowerCase()) ||
      employee.email?.toLowerCase().includes(search.toLowerCase()) ||
      employee.employee_code?.toLowerCase().includes(search.toLowerCase())
    );
  });

  const activeCount = employees.filter(
    (employee) => employee.employment_status === "ACTIVE"
  ).length;

  const inactiveCount = employees.length - activeCount;

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-700";

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Users size={16} />
              Human Resources
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              Employees
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage employee records and information.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadEmployees}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium hover:bg-slate-100"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={openAddForm}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={18} />
              Add Employee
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

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total Employees</p>
              <Users className="text-indigo-600" size={22} />
            </div>
            <h2 className="mt-3 text-3xl font-bold">{employees.length}</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Active Employees</p>
            <h2 className="mt-3 text-3xl font-bold text-green-600">
              {activeCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Inactive Employees</p>
            <h2 className="mt-3 text-3xl font-bold text-orange-600">
              {inactiveCount}
            </h2>
          </div>
        </div>

        {/* Employee Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">Employee Directory</h2>
              <p className="mt-1 text-sm text-slate-500">
                {filteredEmployees.length} employee records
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
                placeholder="Search employees..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-500">
              Loading employees...
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="p-12 text-center">
              <UserRound className="mx-auto text-slate-300" size={40} />
              <p className="mt-3 font-medium text-slate-700">
                No employees found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Add an employee or change your search.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Employee</th>
                    <th className="px-5 py-4">Employee ID</th>
                    <th className="px-5 py-4">Department ID</th>
                    <th className="px-5 py-4">Joining Date</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredEmployees.map((employee) => (
                    <tr
                      key={employee.employee_id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {employee.first_name} {employee.last_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {employee.email}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {employee.employee_code ||
                          `EMP${String(employee.employee_id).padStart(4, "0")}`}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {employee.department_id ?? "—"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {employee.date_of_joining}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            employee.employment_status === "ACTIVE"
                              ? "bg-green-100 text-green-700"
                              : "bg-orange-100 text-orange-700"
                          }`}
                        >
                          {employee.employment_status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditForm(employee)}
                            title="Edit employee"
                            className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => handleDelete(employee)}
                            title="Delete employee"
                            className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add / Edit Employee Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
            <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="text-xl font-bold">
                    {editingId ? "Edit Employee" : "Add Employee"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Enter the employee information below.
                  </p>
                </div>

                <button
                  onClick={closeForm}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>First Name *</label>
                    <input
                      name="first_name"
                      value={form.first_name}
                      onChange={updateField}
                      required
                      minLength={2}
                      maxLength={100}
                      className={inputClass}
                      placeholder="Enter first name"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Last Name *</label>
                    <input
                      name="last_name"
                      value={form.last_name}
                      onChange={updateField}
                      required
                      minLength={1}
                      maxLength={100}
                      className={inputClass}
                      placeholder="Enter last name"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={updateField}
                      required
                      className={inputClass}
                      placeholder="employee@example.com"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Phone</label>
                    <input
                      name="phone"
                      value={form.phone}
                      onChange={updateField}
                      className={inputClass}
                      placeholder="Enter phone number"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Department ID</label>
                    <input
                      type="number"
                      min="1"
                      name="department_id"
                      value={form.department_id}
                      onChange={updateField}
                      className={inputClass}
                      placeholder="Optional department ID"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Designation ID</label>
                    <input
                      type="number"
                      min="1"
                      name="designation_id"
                      value={form.designation_id}
                      onChange={updateField}
                      className={inputClass}
                      placeholder="Optional designation ID"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Date of Joining *</label>
                    <input
                      type="date"
                      name="date_of_joining"
                      value={form.date_of_joining}
                      onChange={updateField}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Employment Status *</label>
                    <select
                      name="employment_status"
                      value={form.employment_status}
                      onChange={updateField}
                      required
                      className={inputClass}
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                      ? "Update Employee"
                      : "Save Employee"}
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