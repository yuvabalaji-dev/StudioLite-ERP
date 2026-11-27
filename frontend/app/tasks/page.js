
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, RefreshCw, X, Eye, Pencil, ClipboardList,
  CheckCircle2, Clock, AlertCircle, MessageSquare, Timer,
  ShieldCheck, Flag, CalendarDays, User, FolderKanban
} from "lucide-react";
import { apiRequest } from "../../lib/api";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const buttonClass =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";

const emptyTask = {
  project_id: "",
  parent_task_id: "",
  task_title: "",
  description: "",
  assigned_to: "",
  created_by: "",
  priority: "MEDIUM",
  start_date: "",
  due_date: "",
  estimated_hours: "",
};

const statuses = ["TODO", "IN_PROGRESS", "IN_REVIEW", "COMPLETED", "CANCELLED"];

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState(emptyTask);
  const [saving, setSaving] = useState(false);

  const [selectedTask, setSelectedTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [sessionWorkLogs, setSessionWorkLogs] = useState([]);
  const [sessionApprovals, setSessionApprovals] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("comments");

  const [commentText, setCommentText] = useState("");
  const [commentUserId, setCommentUserId] = useState("");
  const [workLogForm, setWorkLogForm] = useState({
    employee_id: "",
    work_date: new Date().toISOString().split("T")[0],
    hours_worked: "",
    description: "",
  });
  const [statusForm, setStatusForm] = useState({
    task_status: "",
    changed_by: "",
    change_reason: "",
  });
  const [approvalForm, setApprovalForm] = useState({
    approver_id: "",
    comments: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadTasks() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/tasks/");
      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load tasks.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTaskComments(taskId) {
    try {
      const data = await apiRequest(`/api/tasks/${taskId}/comments`);
      setComments(Array.isArray(data) ? data : []);
    } catch (err) {
      setComments([]);
      setError(err.message || "Unable to load comments.");
    }
  }

  async function openTaskDetails(task) {
    setSelectedTask(task);
    setComments([]);
    setSessionWorkLogs([]);
    setSessionApprovals([]);
    setActiveTab("comments");
    setError("");
    setSuccess("");
    setDetailLoading(true);

    await loadTaskComments(task.task_id);
    setDetailLoading(false);
  }

  function updateTaskForm(e) {
    const { name, value } = e.target;
    setTaskForm((previous) => ({ ...previous, [name]: value }));
  }

  function openCreateForm() {
    setEditingTask(null);
    setTaskForm(emptyTask);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(task) {
    setEditingTask(task);
    setTaskForm({
      project_id: task.project_id,
      parent_task_id: task.parent_task_id ?? "",
      task_title: task.task_title || "",
      description: task.description || "",
      assigned_to: task.assigned_to ?? "",
      created_by: task.created_by,
      priority: task.priority || "MEDIUM",
      start_date: task.start_date || "",
      due_date: task.due_date || "",
      estimated_hours: task.estimated_hours ?? "",
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  async function handleTaskSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      taskForm.start_date &&
      taskForm.due_date &&
      taskForm.due_date < taskForm.start_date
    ) {
      setError("Due date cannot be before start date.");
      return;
    }

    const payload = {
      task_title: taskForm.task_title.trim(),
      description: taskForm.description.trim() || null,
      assigned_to: taskForm.assigned_to
        ? Number(taskForm.assigned_to)
        : null,
      priority: taskForm.priority,
      start_date: taskForm.start_date || null,
      due_date: taskForm.due_date || null,
      estimated_hours: taskForm.estimated_hours
        ? Number(taskForm.estimated_hours)
        : null,
    };

    setSaving(true);

    try {
      if (editingTask) {
        await apiRequest(`/api/tasks/${editingTask.task_id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Task updated successfully.");
      } else {
        await apiRequest("/api/tasks/", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            project_id: Number(taskForm.project_id),
            parent_task_id: taskForm.parent_task_id
              ? Number(taskForm.parent_task_id)
              : null,
            created_by: Number(taskForm.created_by),
          }),
        });
        setSuccess("Task created successfully.");
      }

      setShowForm(false);
      await loadTasks();
    } catch (err) {
      setError(err.message || "Unable to save task.");
    } finally {
      setSaving(false);
    }
  }

  async function updateTaskStatus(e) {
    e.preventDefault();
    if (!selectedTask) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updated = await apiRequest(
        `/api/tasks/${selectedTask.task_id}/status`,
        {
          method: "PUT",
          body: JSON.stringify({
            task_status: statusForm.task_status,
            changed_by: Number(statusForm.changed_by),
            change_reason: statusForm.change_reason.trim() || null,
          }),
        }
      );

      setSelectedTask(updated);
      setStatusForm({
        task_status: "",
        changed_by: "",
        change_reason: "",
      });
      setSuccess("Task status updated successfully.");
      await loadTasks();
    } catch (err) {
      setError(err.message || "Unable to update task status.");
    } finally {
      setSaving(false);
    }
  }

  async function addComment(e) {
    e.preventDefault();
    if (!selectedTask) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/tasks/${selectedTask.task_id}/comments`,
        {
          method: "POST",
          body: JSON.stringify({
            user_id: Number(commentUserId),
            comment_text: commentText.trim(),
          }),
        }
      );

      setCommentText("");
      setSuccess("Comment added successfully.");
      await loadTaskComments(selectedTask.task_id);
    } catch (err) {
      setError(err.message || "Unable to add comment.");
    } finally {
      setSaving(false);
    }
  }

  async function addWorkLog(e) {
    e.preventDefault();
    if (!selectedTask) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await apiRequest(
        `/api/tasks/${selectedTask.task_id}/work-logs`,
        {
          method: "POST",
          body: JSON.stringify({
            employee_id: Number(workLogForm.employee_id),
            work_date: workLogForm.work_date,
            hours_worked: Number(workLogForm.hours_worked),
            description: workLogForm.description.trim() || null,
          }),
        }
      );

      setSessionWorkLogs((previous) => [result, ...previous]);
      setWorkLogForm({
        employee_id: "",
        work_date: new Date().toISOString().split("T")[0],
        hours_worked: "",
        description: "",
      });
      setSuccess("Work log added successfully.");
    } catch (err) {
      setError(err.message || "Unable to add work log.");
    } finally {
      setSaving(false);
    }
  }

  async function createApproval(e) {
    e.preventDefault();
    if (!selectedTask) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await apiRequest(
        `/api/tasks/${selectedTask.task_id}/approvals`,
        {
          method: "POST",
          body: JSON.stringify({
            approver_id: Number(approvalForm.approver_id),
          }),
        }
      );

      setSessionApprovals((previous) => [result, ...previous]);
      setApprovalForm({ approver_id: "", comments: "" });
      setSuccess("Approval request created successfully.");
    } catch (err) {
      setError(err.message || "Unable to create approval request.");
    } finally {
      setSaving(false);
    }
  }

  async function decideApproval(approvalId, decision) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await apiRequest(
        `/api/tasks/approvals/${approvalId}`,
        {
          method: "PUT",
          body: JSON.stringify({
            approval_status: decision,
            comments: approvalForm.comments.trim() || null,
          }),
        }
      );

      setSessionApprovals((previous) =>
        previous.map((item) =>
          item.task_approval_id === approvalId ? result : item
        )
      );

      setApprovalForm((previous) => ({
        ...previous,
        comments: "",
      }));

      setSuccess(`Approval ${decision.toLowerCase()} successfully.`);
    } catch (err) {
      setError(err.message || "Unable to process approval.");
    } finally {
      setSaving(false);
    }
  }

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const query = search.toLowerCase();

      const matchesSearch =
        String(task.task_title || "").toLowerCase().includes(query) ||
        String(task.task_id).includes(query) ||
        String(task.project_id).includes(query) ||
        String(task.assigned_to || "").includes(query);

      const matchesStatus =
        statusFilter === "ALL" || task.task_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tasks, search, statusFilter]);

  const completedCount = tasks.filter(
    (task) => task.task_status === "COMPLETED"
  ).length;

  const inProgressCount = tasks.filter(
    (task) => task.task_status === "IN_PROGRESS"
  ).length;

  const pendingCount = tasks.filter(
    (task) => ["TODO", "IN_REVIEW"].includes(task.task_status)
  ).length;

  const overdueCount = tasks.filter(
    (task) =>
      task.due_date &&
      task.due_date < new Date().toISOString().split("T")[0] &&
      !["COMPLETED", "CANCELLED"].includes(task.task_status)
  ).length;

  function statusStyle(status) {
    const styles = {
      TODO: "bg-slate-100 text-slate-700",
      IN_PROGRESS: "bg-blue-100 text-blue-700",
      IN_REVIEW: "bg-purple-100 text-purple-700",
      COMPLETED: "bg-green-100 text-green-700",
      CANCELLED: "bg-red-100 text-red-700",
    };
    return styles[status] || "bg-slate-100 text-slate-700";
  }

  function priorityStyle(priority) {
    const styles = {
      LOW: "bg-slate-100 text-slate-600",
      MEDIUM: "bg-blue-50 text-blue-700",
      HIGH: "bg-orange-100 text-orange-700",
      CRITICAL: "bg-red-100 text-red-700",
    };
    return styles[priority] || "bg-slate-100 text-slate-700";
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Project Operations
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Tasks & Workflow
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Create tasks, assign employees, track progress, and manage approvals.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadTasks}
              className={`${buttonClass} border border-slate-300 bg-white text-slate-700 hover:bg-slate-100`}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
            <button
              onClick={openCreateForm}
              className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
            >
              <Plus size={17} />
              New Task
            </button>
          </div>
        </div>

        {/* Alerts */}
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

        {/* Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Tasks"
            value={tasks.length}
            icon={<ClipboardList size={21} />}
            color="blue"
          />
          <SummaryCard
            title="In Progress"
            value={inProgressCount}
            icon={<Clock size={21} />}
            color="purple"
          />
          <SummaryCard
            title="Completed"
            value={completedCount}
            icon={<CheckCircle2 size={21} />}
            color="green"
          />
          <SummaryCard
            title="Overdue"
            value={overdueCount}
            icon={<AlertCircle size={21} />}
            color="red"
          />
        </div>

        {/* Task list */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-bold">Task Directory</h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage and monitor all project tasks.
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
                  placeholder="Search tasks..."
                  className={`${inputClass} pl-9 sm:w-56`}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`${inputClass} sm:w-44`}
              >
                <option value="ALL">All Statuses</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading tasks...
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="p-12 text-center">
              <ClipboardList size={38} className="mx-auto text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700">
                No tasks found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Create a task or change your search filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Task</th>
                    <th className="px-5 py-4">Project</th>
                    <th className="px-5 py-4">Assigned To</th>
                    <th className="px-5 py-4">Priority</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Due Date</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredTasks.map((task) => (
                    <tr key={task.task_id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {task.task_title}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Task #{task.task_id}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        Project #{task.project_id}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {task.assigned_to
                          ? `Employee #${task.assigned_to}`
                          : "Unassigned"}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${priorityStyle(task.priority)}`}>
                          {task.priority || "N/A"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(task.task_status)}`}>
                          {(task.task_status || "UNKNOWN").replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {task.due_date || "Not set"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openTaskDetails(task)}
                            title="View task"
                            className="cursor-pointer rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                          >
                            <Eye size={17} />
                          </button>
                          <button
                            onClick={() => openEditForm(task)}
                            title="Edit task"
                            className="cursor-pointer rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
            Showing {filteredTasks.length} of {tasks.length} tasks
          </div>
        </div>

        {/* Task Details */}
        {selectedTask && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                  Task Details
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  {selectedTask.task_title}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Task #{selectedTask.task_id} · Project #{selectedTask.project_id}
                </p>
              </div>

              <button
                onClick={() => setSelectedTask(null)}
                className={`${buttonClass} self-start border border-slate-300 text-slate-600 hover:bg-slate-50`}
              >
                <X size={16} />
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 border-b border-slate-200 p-5 sm:grid-cols-3">
              <DetailItem
                label="Current Status"
                value={(selectedTask.task_status || "N/A").replaceAll("_", " ")}
              />
              <DetailItem
                label="Priority"
                value={selectedTask.priority || "N/A"}
              />
              <DetailItem
                label="Estimated Hours"
                value={selectedTask.estimated_hours ?? "Not set"}
              />
            </div>

            <div className="border-b border-slate-200 p-5">
              <h3 className="mb-3 font-bold">Update Task Status</h3>
              <form
                onSubmit={updateTaskStatus}
                className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
              >
                <FormField label="New Status" required>
                  <select
                    required
                    value={statusForm.task_status}
                    onChange={(e) =>
                      setStatusForm({ ...statusForm, task_status: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="">Select status</option>
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Changed By (Employee ID)" required>
                  <input
                    type="number"
                    min="1"
                    required
                    value={statusForm.changed_by}
                    onChange={(e) =>
                      setStatusForm({ ...statusForm, changed_by: e.target.value })
                    }
                    placeholder="Employee ID"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Change Reason">
                  <input
                    value={statusForm.change_reason}
                    onChange={(e) =>
                      setStatusForm({ ...statusForm, change_reason: e.target.value })
                    }
                    placeholder="Optional reason"
                    className={inputClass}
                  />
                </FormField>

                <div className="flex items-end">
                  <button
                    disabled={saving}
                    className={`${buttonClass} w-full bg-blue-600 text-white hover:bg-blue-700`}
                  >
                    Update Status
                  </button>
                </div>
              </form>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-slate-200 p-4">
              <TabButton active={activeTab === "comments"} onClick={() => setActiveTab("comments")}>
                <MessageSquare size={16} /> Comments
              </TabButton>
              <TabButton active={activeTab === "worklogs"} onClick={() => setActiveTab("worklogs")}>
                <Timer size={16} /> Work Logs
              </TabButton>
              <TabButton active={activeTab === "approvals"} onClick={() => setActiveTab("approvals")}>
                <ShieldCheck size={16} /> Approvals
              </TabButton>
            </div>

            <div className="p-5">
              {detailLoading ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Loading task details...
                </p>
              ) : (
                <>
                  {activeTab === "comments" && (
                    <div className="space-y-5">
                      <form onSubmit={addComment} className="space-y-3 rounded-xl bg-slate-50 p-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <FormField label="User ID" required>
                            <input
                              type="number"
                              min="1"
                              required
                              value={commentUserId}
                              onChange={(e) => setCommentUserId(e.target.value)}
                              placeholder="Account user ID"
                              className={inputClass}
                            />
                          </FormField>
                          <div className="flex items-end">
                            <p className="text-xs text-slate-500">
                              Enter the account's User ID, not the employee ID.
                            </p>
                          </div>
                        </div>

                        <FormField label="Comment" required>
                          <textarea
                            required
                            rows="3"
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Write a task comment..."
                            className={inputClass}
                          />
                        </FormField>

                        <button disabled={saving} className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}>
                          <Plus size={16} /> Add Comment
                        </button>
                      </form>

                      <SectionHeading title="Discussion" count={comments.length} />

                      {comments.length === 0 ? (
                        <EmptyMessage message="No comments available for this task." />
                      ) : (
                        <div className="space-y-3">
                          {comments.map((comment) => (
                            <div key={comment.comment_id} className="rounded-lg border border-slate-200 p-4">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-slate-800">
                                  User #{comment.user_id}
                                </p>
                                <span className="text-xs text-slate-400">
                                  {comment.created_at
                                    ? new Date(comment.created_at).toLocaleString()
                                    : ""}
                                </span>
                              </div>
                              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                                {comment.comment_text}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "worklogs" && (
                    <div className="space-y-5">
                      <form onSubmit={addWorkLog} className="space-y-3 rounded-xl bg-slate-50 p-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <FormField label="Employee ID" required>
                            <input
                              type="number"
                              min="1"
                              required
                              value={workLogForm.employee_id}
                              onChange={(e) => setWorkLogForm({ ...workLogForm, employee_id: e.target.value })}
                              placeholder="Employee ID"
                              className={inputClass}
                            />
                          </FormField>

                          <FormField label="Work Date" required>
                            <input
                              type="date"
                              required
                              value={workLogForm.work_date}
                              onChange={(e) => setWorkLogForm({ ...workLogForm, work_date: e.target.value })}
                              className={inputClass}
                            />
                          </FormField>

                          <FormField label="Hours Worked" required>
                            <input
                              type="number"
                              min="0.01"
                              max="24"
                              step="0.01"
                              required
                              value={workLogForm.hours_worked}
                              onChange={(e) => setWorkLogForm({ ...workLogForm, hours_worked: e.target.value })}
                              placeholder="e.g. 4"
                              className={inputClass}
                            />
                          </FormField>
                        </div>

                        <FormField label="Description">
                          <textarea
                            rows="2"
                            value={workLogForm.description}
                            onChange={(e) => setWorkLogForm({ ...workLogForm, description: e.target.value })}
                            placeholder="Describe work completed..."
                            className={inputClass}
                          />
                        </FormField>

                        <button disabled={saving} className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}>
                          <Plus size={16} /> Add Work Log
                        </button>
                      </form>

                      <SectionHeading title="Work Logs Added This Session" count={sessionWorkLogs.length} />

                      {sessionWorkLogs.length === 0 ? (
                        <EmptyMessage message="No work logs added during this page session." />
                      ) : (
                        <div className="space-y-3">
                          {sessionWorkLogs.map((log) => (
                            <div key={log.work_log_id} className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center">
                              <div>
                                <p className="font-semibold text-slate-800">
                                  Employee #{log.employee_id}
                                </p>
                                <p className="mt-1 text-sm text-slate-500">
                                  {log.description || "No description"}
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                  {log.work_date}
                                </p>
                              </div>
                              <span className="font-bold text-blue-600">
                                {log.hours_worked} hours
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "approvals" && (
                    <div className="space-y-5">
                      <form onSubmit={createApproval} className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 sm:items-end">
                        <FormField label="Approver Employee ID" required>
                          <input
                            type="number"
                            min="1"
                            required
                            value={approvalForm.approver_id}
                            onChange={(e) => setApprovalForm({ ...approvalForm, approver_id: e.target.value })}
                            placeholder="Approver ID"
                            className={inputClass}
                          />
                        </FormField>

                        <button disabled={saving} className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}>
                          <Plus size={16} /> Request Approval
                        </button>
                      </form>

                      <FormField label="Decision Comments">
                        <textarea
                          rows="2"
                          value={approvalForm.comments}
                          onChange={(e) => setApprovalForm({ ...approvalForm, comments: e.target.value })}
                          placeholder="Optional comments for approval decision..."
                          className={inputClass}
                        />
                      </FormField>

                      <SectionHeading title="Approval Requests Created This Session" count={sessionApprovals.length} />

                      {sessionApprovals.length === 0 ? (
                        <EmptyMessage message="No approval requests created during this page session." />
                      ) : (
                        <div className="space-y-3">
                          {sessionApprovals.map((approval) => (
                            <div key={approval.task_approval_id} className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center">
                              <div>
                                <p className="font-semibold text-slate-800">
                                  Approval #{approval.task_approval_id}
                                </p>
                                <p className="mt-1 text-sm text-slate-500">
                                  Approver: Employee #{approval.approver_id}
                                </p>
                                <span className="mt-2 inline-block rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                                  {approval.approval_status}
                                </span>
                              </div>

                              {approval.approval_status === "PENDING" && (
                                <div className="flex gap-2">
                                  <button
                                    disabled={saving}
                                    onClick={() => decideApproval(approval.task_approval_id, "APPROVED")}
                                    className={`${buttonClass} bg-green-600 text-white hover:bg-green-700`}
                                  >
                                    Approve
                                  </button>
                                  <button
                                    disabled={saving}
                                    onClick={() => decideApproval(approval.task_approval_id, "REJECTED")}
                                    className={`${buttonClass} bg-red-600 text-white hover:bg-red-700`}
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Task Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold">
                  {editingTask ? "Edit Task" : "Create New Task"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter task details and assignment information.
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

            <form onSubmit={handleTaskSubmit} className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {!editingTask && (
                  <>
                    <FormField label="Project ID" required>
                      <input
                        type="number"
                        min="1"
                        required
                        name="project_id"
                        value={taskForm.project_id}
                        onChange={updateTaskForm}
                        placeholder="Project ID"
                        className={inputClass}
                      />
                    </FormField>

                    <FormField label="Created By (Employee ID)" required>
                      <input
                        type="number"
                        min="1"
                        required
                        name="created_by"
                        value={taskForm.created_by}
                        onChange={updateTaskForm}
                        placeholder="Creator employee ID"
                        className={inputClass}
                      />
                    </FormField>

                    <FormField label="Parent Task ID">
                      <input
                        type="number"
                        min="1"
                        name="parent_task_id"
                        value={taskForm.parent_task_id}
                        onChange={updateTaskForm}
                        placeholder="Optional parent task ID"
                        className={inputClass}
                      />
                    </FormField>
                  </>
                )}

                <FormField label="Task Title" required>
                  <input
                    name="task_title"
                    required
                    minLength={2}
                    maxLength={200}
                    value={taskForm.task_title}
                    onChange={updateTaskForm}
                    placeholder="Enter task title"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Assigned Employee ID">
                  <input
                    type="number"
                    min="1"
                    name="assigned_to"
                    value={taskForm.assigned_to}
                    onChange={updateTaskForm}
                    placeholder="Optional employee ID"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Priority">
                  <select
                    name="priority"
                    value={taskForm.priority}
                    onChange={updateTaskForm}
                    className={inputClass}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </FormField>

                <FormField label="Start Date">
                  <input
                    type="date"
                    name="start_date"
                    value={taskForm.start_date}
                    onChange={updateTaskForm}
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Due Date">
                  <input
                    type="date"
                    name="due_date"
                    value={taskForm.due_date}
                    onChange={updateTaskForm}
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Estimated Hours">
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    name="estimated_hours"
                    value={taskForm.estimated_hours}
                    onChange={updateTaskForm}
                    placeholder="e.g. 8"
                    className={inputClass}
                  />
                </FormField>
              </div>

              <FormField label="Description">
                <textarea
                  name="description"
                  rows="4"
                  value={taskForm.description}
                  onChange={updateTaskForm}
                  placeholder="Describe the task..."
                  className={inputClass}
                />
              </FormField>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className={`${buttonClass} border border-slate-300 text-slate-700 hover:bg-slate-50`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                >
                  {saving
                    ? "Saving..."
                    : editingTask
                      ? "Update Task"
                      : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-lg p-2.5 ${colors[color]}`}>{icon}</div>
      </div>
      <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>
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

function DetailItem({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
      <p className="mt-1 font-bold text-slate-900">{value}</p>
    </div>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold ${
        active
          ? "bg-blue-600 text-white"
          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
      }`}
    >
      {children}
    </button>
  );
}

function SectionHeading({ title, count }) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="font-bold text-slate-900">{title}</h3>
      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
        {count}
      </span>
    </div>
  );
}

function EmptyMessage({ message }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}
