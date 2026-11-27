
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Star,
  Plus,
  Search,
  RefreshCw,
  X,
  ClipboardCheck,
  Users,
  TrendingUp,
  Award,
  CalendarDays,
  MessageSquare,
  AlertCircle,
} from "lucide-react";
import { apiRequest } from "../../lib/api";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const initialForm = {
  employee_id: "",
  reviewer_id: "",
  review_period_start: "",
  review_period_end: "",
  rating: "3",
  strengths: "",
  improvement_areas: "",
  feedback: "",
  review_date: new Date().toISOString().split("T")[0],
};

export default function PerformancePage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadReviews() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/performance/");
      setReviews(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load performance reviews.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReviews();
  }, []);

  function updateForm(e) {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      new Date(form.review_period_end) <
      new Date(form.review_period_start)
    ) {
      setError("Review period end cannot be before the start date.");
      return;
    }

    const payload = {
      employee_id: Number(form.employee_id),
      reviewer_id: Number(form.reviewer_id),
      review_period_start: form.review_period_start,
      review_period_end: form.review_period_end,
      rating: Number(form.rating),
      strengths: form.strengths.trim() || null,
      improvement_areas: form.improvement_areas.trim() || null,
      feedback: form.feedback.trim() || null,
      review_date: form.review_date,
    };

    setSubmitting(true);

    try {
      await apiRequest("/api/performance/", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setSuccess("Performance review created successfully.");
      setForm(initialForm);
      setShowForm(false);
      await loadReviews();
    } catch (err) {
      setError(err.message || "Failed to create performance review.");
    } finally {
      setSubmitting(false);
    }
  }

  const filteredReviews = useMemo(() => {
    return reviews.filter((review) => {
      const matchesSearch =
        String(review.employee_id).includes(search) ||
        String(review.reviewer_id).includes(search) ||
        String(review.review_id).includes(search) ||
        String(review.feedback || "")
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesEmployee =
        !employeeFilter ||
        String(review.employee_id) === employeeFilter;

      return matchesSearch && matchesEmployee;
    });
  }, [reviews, search, employeeFilter]);

  const averageRating = reviews.length
    ? reviews.reduce(
        (total, review) => total + Number(review.rating || 0),
        0
      ) / reviews.length
    : 0;

  const highRatings = reviews.filter(
    (review) => Number(review.rating) >= 4
  ).length;

  const lowRatings = reviews.filter(
    (review) => Number(review.rating) < 3
  ).length;

  function renderStars(rating) {
    const value = Math.round(Number(rating || 0));

    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={15}
            className={
              star <= value
                ? "fill-amber-400 text-amber-400"
                : "text-slate-300"
            }
          />
        ))}
        <span className="ml-1 text-sm font-semibold text-slate-700">
          {Number(rating || 0).toFixed(1)}
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Human Resources
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Performance Management
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Monitor employee performance and manage review records.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadReviews}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={() => {
                setError("");
                setSuccess("");
                setShowForm(true);
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus size={17} />
              New Review
            </button>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Reviews"
            value={reviews.length}
            icon={<ClipboardCheck size={21} />}
            color="blue"
            description="All recorded reviews"
          />

          <SummaryCard
            title="Average Rating"
            value={`${averageRating.toFixed(1)} / 5`}
            icon={<Star size={21} />}
            color="amber"
            description="Overall performance score"
          />

          <SummaryCard
            title="High Performers"
            value={highRatings}
            icon={<Award size={21} />}
            color="green"
            description="Reviews rated 4 or above"
          />

          <SummaryCard
            title="Needs Improvement"
            value={lowRatings}
            icon={<TrendingUp size={21} />}
            color="red"
            description="Reviews rated below 3"
          />
        </div>

        {/* Reviews */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Performance Review History
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                View and filter employee performance reviews.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search reviews..."
                  className={`${inputClass} pl-9 sm:w-56`}
                />
              </div>

              <input
                type="number"
                min="1"
                value={employeeFilter}
                onChange={(e) => setEmployeeFilter(e.target.value)}
                placeholder="Filter Employee ID"
                className={`${inputClass} sm:w-48`}
              />
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading performance reviews...
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="p-12 text-center">
              <ClipboardCheck
                size={36}
                className="mx-auto text-slate-300"
              />
              <p className="mt-3 font-semibold text-slate-700">
                No performance reviews found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Create a new review to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Review ID</th>
                    <th className="px-5 py-4">Employee</th>
                    <th className="px-5 py-4">Reviewer</th>
                    <th className="px-5 py-4">Rating</th>
                    <th className="px-5 py-4">Review Period</th>
                    <th className="px-5 py-4">Review Date</th>
                    <th className="px-5 py-4">Feedback</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredReviews.map((review) => (
                    <tr
                      key={review.review_id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-semibold text-blue-600">
                        #{review.review_id}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-800">
                        Employee #{review.employee_id}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        Reviewer #{review.reviewer_id}
                      </td>

                      <td className="px-5 py-4">
                        {renderStars(review.rating)}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        <div>
                          {review.review_period_start || "—"}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          to {review.review_period_end || "—"}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {review.review_date || "—"}
                      </td>

                      <td className="max-w-xs px-5 py-4 text-slate-600">
                        <p className="line-clamp-2">
                          {review.feedback || "No feedback provided"}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
            Showing {filteredReviews.length} of {reviews.length} reviews
          </div>
        </div>

        {/* Review Details */}
        {reviews.length > 0 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <Users size={19} className="text-blue-600" />
                <h2 className="font-bold text-slate-900">
                  Employee Review Summary
                </h2>
              </div>

              <div className="space-y-3">
                {Object.entries(
                  reviews.reduce((result, review) => {
                    const id = review.employee_id;
                    if (!result[id]) {
                      result[id] = { count: 0, total: 0 };
                    }
                    result[id].count += 1;
                    result[id].total += Number(review.rating || 0);
                    return result;
                  }, {})
                ).map(([employeeId, data]) => (
                  <div
                    key={employeeId}
                    className="flex items-center justify-between rounded-lg bg-slate-50 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Employee #{employeeId}
                      </p>
                      <p className="text-xs text-slate-500">
                        {data.count} review(s)
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">
                        {(data.total / data.count).toFixed(1)} / 5
                      </p>
                      <p className="text-xs text-slate-500">
                        Average rating
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <MessageSquare size={19} className="text-purple-600" />
                <h2 className="font-bold text-slate-900">
                  Latest Feedback
                </h2>
              </div>

              <div className="space-y-3">
                {reviews.slice(0, 4).map((review) => (
                  <div
                    key={review.review_id}
                    className="rounded-lg bg-slate-50 p-3"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-800">
                        Employee #{review.employee_id}
                      </span>
                      {renderStars(review.rating)}
                    </div>
                    <p className="text-sm text-slate-600">
                      {review.feedback ||
                        review.strengths ||
                        "No feedback available."}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create Review Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Create Performance Review
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the employee review details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="cursor-pointer rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Employee ID" required>
                  <input
                    type="number"
                    name="employee_id"
                    min="1"
                    required
                    value={form.employee_id}
                    onChange={updateForm}
                    placeholder="Enter employee ID"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Reviewer ID" required>
                  <input
                    type="number"
                    name="reviewer_id"
                    min="1"
                    required
                    value={form.reviewer_id}
                    onChange={updateForm}
                    placeholder="Enter reviewer employee ID"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Review Period Start" required>
                  <input
                    type="date"
                    name="review_period_start"
                    required
                    value={form.review_period_start}
                    onChange={updateForm}
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Review Period End" required>
                  <input
                    type="date"
                    name="review_period_end"
                    required
                    value={form.review_period_end}
                    onChange={updateForm}
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Review Date" required>
                  <input
                    type="date"
                    name="review_date"
                    required
                    value={form.review_date}
                    onChange={updateForm}
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Performance Rating" required>
                  <select
                    name="rating"
                    required
                    min="1"
                    max="5"
                    value={form.rating}
                    onChange={updateForm}
                    className={inputClass}
                  >
                    <option value="1">1 - Poor</option>
                    <option value="2">2 - Needs Improvement</option>
                    <option value="3">3 - Meets Expectations</option>
                    <option value="4">4 - Very Good</option>
                    <option value="5">5 - Excellent</option>
                  </select>
                </FormField>
              </div>

              <FormField label="Strengths">
                <textarea
                  name="strengths"
                  rows="3"
                  value={form.strengths}
                  onChange={updateForm}
                  placeholder="Describe employee strengths..."
                  className={inputClass}
                />
              </FormField>

              <FormField label="Areas for Improvement">
                <textarea
                  name="improvement_areas"
                  rows="3"
                  value={form.improvement_areas}
                  onChange={updateForm}
                  placeholder="Describe areas that need improvement..."
                  className={inputClass}
                />
              </FormField>

              <FormField label="Overall Feedback">
                <textarea
                  name="feedback"
                  rows="3"
                  value={form.feedback}
                  onChange={updateForm}
                  placeholder="Enter overall performance feedback..."
                  className={inputClass}
                />
              </FormField>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="cursor-pointer rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Save Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon, color, description }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-lg p-2.5 ${colors[color]}`}>
          {icon}
        </div>
      </div>
      <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function FormField({ label, required, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}
