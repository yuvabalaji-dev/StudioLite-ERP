
"use client";

import { useEffect, useState } from "react";
import {
  FolderKanban,
  Plus,
  Search,
  RefreshCw,
  X,
  CalendarDays,
  Users,
  Target,
  TrendingUp,
  Pencil,
  Eye,
  AlertCircle,
  CheckCircle2,
  Clock,
  Flag,
  UserPlus,
  Milestone,
  BriefcaseBusiness,
  Layers,
} from "lucide-react";
import { apiRequest } from "../../lib/api";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const buttonClass =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";

const emptyProject = {
  project_code: "",
  project_name: "",
  description: "",
  client_id: "",
  project_manager_id: "",
  start_date: "",
  end_date: "",
  project_status: "PLANNED",
  priority: "MEDIUM",
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showProjectForm, setShowProjectForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [projectForm, setProjectForm] = useState(emptyProject);
  const [saving, setSaving] = useState(false);

  const [selectedProject, setSelectedProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [resources, setResources] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [memberForm, setMemberForm] = useState({
    employee_id: "",
    project_role: "",
  });

  const [milestoneForm, setMilestoneForm] = useState({
    milestone_name: "",
    description: "",
    due_date: "",
  });

  const [resourceForm, setResourceForm] = useState({
    employee_id: "",
    allocation_percentage: "100",
    start_date: "",
    end_date: "",
  });

  const [activeTab, setActiveTab] = useState("members");
  const [savingDetail, setSavingDetail] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadProjects() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/projects/");
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load projects.");
    } finally {
      setLoading(false);
    }
  }

  async function loadProjectDetails(project) {
    setDetailLoading(true);
    setError("");

    const projectId = project.project_id;

    const results = await Promise.allSettled([
      apiRequest(`/api/projects/${projectId}/members`),
      apiRequest(`/api/projects/${projectId}/milestones`),
      apiRequest(`/api/projects/${projectId}/resources`),
    ]);

    setMembers(
      results[0].status === "fulfilled" &&
        Array.isArray(results[0].value)
        ? results[0].value
        : []
    );

    setMilestones(
      results[1].status === "fulfilled" &&
        Array.isArray(results[1].value)
        ? results[1].value
        : []
    );

    setResources(
      results[2].status === "fulfilled" &&
        Array.isArray(results[2].value)
        ? results[2].value
        : []
    );

    const failed = results.find(
      (result) => result.status === "rejected"
    );

    if (failed) {
      setError(
        failed.reason?.message ||
          "Some project details could not be loaded. Check your access permissions."
      );
    }

    setDetailLoading(false);
  }

  useEffect(() => {
    loadProjects();
  }, []);

  function openCreateForm() {
    setEditingProject(null);
    setProjectForm(emptyProject);
    setError("");
    setSuccess("");
    setShowProjectForm(true);
  }

  function openEditForm(project) {
    setEditingProject(project);
    setProjectForm({
      project_code: project.project_code || "",
      project_name: project.project_name || "",
      description: project.description || "",
      client_id: project.client_id ?? "",
      project_manager_id: project.project_manager_id ?? "",
      start_date: project.start_date || "",
      end_date: project.end_date || "",
      project_status: project.project_status || "PLANNED",
      priority: project.priority || "MEDIUM",
    });
    setError("");
    setSuccess("");
    setShowProjectForm(true);
  }

  function updateProjectForm(e) {
    const { name, value } = e.target;
    setProjectForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleProjectSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      projectForm.start_date &&
      projectForm.end_date &&
      projectForm.end_date < projectForm.start_date
    ) {
      setError("Project end date cannot be before the start date.");
      return;
    }

    const payload = {
      project_code: projectForm.project_code.trim(),
      project_name: projectForm.project_name.trim(),
      description: projectForm.description.trim() || null,
      client_id: projectForm.client_id
        ? Number(projectForm.client_id)
        : null,
      project_manager_id: projectForm.project_manager_id
        ? Number(projectForm.project_manager_id)
        : null,
      start_date: projectForm.start_date || null,
      end_date: projectForm.end_date || null,
      project_status: projectForm.project_status,
      priority: projectForm.priority,
    };

    setSaving(true);

    try {
      if (editingProject) {
        await apiRequest(
          `/api/projects/${editingProject.project_id}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );
        setSuccess("Project updated successfully.");
      } else {
        await apiRequest("/api/projects/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Project created successfully.");
      }

      setShowProjectForm(false);
      await loadProjects();

      if (
        editingProject &&
        selectedProject?.project_id === editingProject.project_id
      ) {
        const updated = await apiRequest(
          `/api/projects/${editingProject.project_id}`
        );
        setSelectedProject(updated);
      }
    } catch (err) {
      setError(err.message || "Unable to save project.");
    } finally {
      setSaving(false);
    }
  }

  async function openProjectDetails(project) {
    setSelectedProject(project);
    setMembers([]);
    setMilestones([]);
    setResources([]);
    setActiveTab("members");
    setError("");
    setSuccess("");
    await loadProjectDetails(project);
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (!selectedProject) return;

    setSavingDetail(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/projects/${selectedProject.project_id}/members`,
        {
          method: "POST",
          body: JSON.stringify({
            employee_id: Number(memberForm.employee_id),
            project_role: memberForm.project_role.trim() || null,
          }),
        }
      );

      setMemberForm({ employee_id: "", project_role: "" });
      setSuccess("Project member added successfully.");
      await loadProjectDetails(selectedProject);
    } catch (err) {
      setError(err.message || "Unable to add project member.");
    } finally {
      setSavingDetail(false);
    }
  }

  async function handleAddMilestone(e) {
    e.preventDefault();
    if (!selectedProject) return;

    setSavingDetail(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/projects/${selectedProject.project_id}/milestones`,
        {
          method: "POST",
          body: JSON.stringify({
            milestone_name: milestoneForm.milestone_name.trim(),
            description: milestoneForm.description.trim() || null,
            due_date: milestoneForm.due_date || null,
          }),
        }
      );

      setMilestoneForm({
        milestone_name: "",
        description: "",
        due_date: "",
      });
      setSuccess("Milestone created successfully.");
      await loadProjectDetails(selectedProject);
    } catch (err) {
      setError(err.message || "Unable to create milestone.");
    } finally {
      setSavingDetail(false);
    }
  }

  async function handleAddResource(e) {
    e.preventDefault();
    if (!selectedProject) return;

    if (
      resourceForm.start_date &&
      resourceForm.end_date &&
      resourceForm.end_date < resourceForm.start_date
    ) {
      setError("Allocation end date cannot be before start date.");
      return;
    }

    setSavingDetail(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/projects/${selectedProject.project_id}/resources`,
        {
          method: "POST",
          body: JSON.stringify({
            employee_id: Number(resourceForm.employee_id),
            allocation_percentage: Number(
              resourceForm.allocation_percentage
            ),
            start_date: resourceForm.start_date || null,
            end_date: resourceForm.end_date || null,
          }),
        }
      );

      setResourceForm({
        employee_id: "",
        allocation_percentage: "100",
        start_date: "",
        end_date: "",
      });
      setSuccess("Resource allocated successfully.");
      await loadProjectDetails(selectedProject);
    } catch (err) {
      setError(err.message || "Unable to allocate resource.");
    } finally {
      setSavingDetail(false);
    }
  }

  const filteredProjects = projects.filter((project) => {
    const query = search.toLowerCase();

    const matchesSearch =
      String(project.project_name || "")
        .toLowerCase()
        .includes(query) ||
      String(project.project_code || "")
        .toLowerCase()
        .includes(query) ||
      String(project.project_id).includes(query);

    const matchesStatus =
      statusFilter === "ALL" ||
      project.project_status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const plannedCount = projects.filter(
    (p) => p.project_status === "PLANNED"
  ).length;

  const activeCount = projects.filter(
    (p) => p.project_status === "IN_PROGRESS"
  ).length;

  const completedCount = projects.filter(
    (p) => p.project_status === "COMPLETED"
  ).length;

  function statusStyle(status) {
    const styles = {
      PLANNED: "bg-slate-100 text-slate-700",
      IN_PROGRESS: "bg-blue-100 text-blue-700",
      COMPLETED: "bg-green-100 text-green-700",
      ON_HOLD: "bg-amber-100 text-amber-700",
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
              Projects Management
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Manage projects, team members, milestones, and resources.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadProjects}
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
              New Project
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
            title="Total Projects"
            value={projects.length}
            icon={<FolderKanban size={21} />}
            color="blue"
          />
          <SummaryCard
            title="In Progress"
            value={activeCount}
            icon={<TrendingUp size={21} />}
            color="green"
          />
          <SummaryCard
            title="Planned"
            value={plannedCount}
            icon={<Clock size={21} />}
            color="amber"
          />
          <SummaryCard
            title="Completed"
            value={completedCount}
            icon={<CheckCircle2 size={21} />}
            color="purple"
          />
        </div>

        {/* Project list */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-bold">
                Project Directory
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Browse and manage all registered projects.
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
                  placeholder="Search projects..."
                  className={`${inputClass} pl-9 sm:w-56`}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`${inputClass} sm:w-44`}
              >
                <option value="ALL">All Statuses</option>
                <option value="PLANNED">Planned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading projects...
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="p-12 text-center">
              <FolderKanban
                size={38}
                className="mx-auto text-slate-300"
              />
              <p className="mt-3 font-semibold text-slate-700">
                No projects found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Create a project or change your search filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Project</th>
                    <th className="px-5 py-4">Project Manager</th>
                    <th className="px-5 py-4">Timeline</th>
                    <th className="px-5 py-4">Priority</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Progress</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredProjects.map((project) => (
                    <tr
                      key={project.project_id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {project.project_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {project.project_code}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {project.project_manager_id
                          ? `Employee #${project.project_manager_id}`
                          : "Not assigned"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        <p>{project.start_date || "Not set"}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          to {project.end_date || "Not set"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${priorityStyle(project.priority)}`}
                        >
                          {project.priority || "N/A"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(project.project_status)}`}
                        >
                          {(project.project_status || "UNKNOWN").replaceAll(
                            "_",
                            " "
                          )}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-blue-600"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(
                                    0,
                                    Number(project.progress_percentage || 0)
                                  )
                                )}%`,
                              }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-slate-600">
                            {Number(
                              project.progress_percentage || 0
                            ).toFixed(0)}
                            %
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openProjectDetails(project)}
                            title="View project details"
                            className="cursor-pointer rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            onClick={() => openEditForm(project)}
                            title="Edit project"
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
            Showing {filteredProjects.length} of {projects.length} projects
          </div>
        </div>

        {/* Project details */}
        {selectedProject && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                  Project Details
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {selectedProject.project_name}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedProject.project_code} · Project #
                  {selectedProject.project_id}
                </p>
              </div>

              <button
                onClick={() => setSelectedProject(null)}
                className="inline-flex cursor-pointer items-center gap-2 self-start rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 sm:self-center"
              >
                <X size={16} />
                Close Details
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 border-b border-slate-200 p-5 sm:grid-cols-3">
              <DetailItem
                label="Status"
                value={(selectedProject.project_status || "N/A").replaceAll(
                  "_",
                  " "
                )}
              />
              <DetailItem
                label="Priority"
                value={selectedProject.priority || "N/A"}
              />
              <DetailItem
                label="Progress"
                value={`${Number(
                  selectedProject.progress_percentage || 0
                ).toFixed(0)}%`}
              />
            </div>

            <div className="flex flex-wrap gap-2 border-b border-slate-200 p-4">
              <TabButton
                active={activeTab === "members"}
                onClick={() => setActiveTab("members")}
              >
                <Users size={16} />
                Team Members
              </TabButton>

              <TabButton
                active={activeTab === "milestones"}
                onClick={() => setActiveTab("milestones")}
              >
                <Milestone size={16} />
                Milestones
              </TabButton>

              <TabButton
                active={activeTab === "resources"}
                onClick={() => setActiveTab("resources")}
              >
                <Layers size={16} />
                Resources
              </TabButton>
            </div>

            <div className="p-5">
              {detailLoading ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Loading project details...
                </p>
              ) : (
                <>
                  {/* Members */}
                  {activeTab === "members" && (
                    <div className="space-y-5">
                      <form
                        onSubmit={handleAddMember}
                        className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3 sm:items-end"
                      >
                        <FormField label="Employee ID" required>
                          <input
                            type="number"
                            min="1"
                            required
                            value={memberForm.employee_id}
                            onChange={(e) =>
                              setMemberForm({
                                ...memberForm,
                                employee_id: e.target.value,
                              })
                            }
                            placeholder="Employee ID"
                            className={inputClass}
                          />
                        </FormField>

                        <FormField label="Project Role">
                          <input
                            value={memberForm.project_role}
                            onChange={(e) =>
                              setMemberForm({
                                ...memberForm,
                                project_role: e.target.value,
                              })
                            }
                            placeholder="e.g. Developer"
                            className={inputClass}
                          />
                        </FormField>

                        <button
                          disabled={savingDetail}
                          className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                        >
                          <UserPlus size={16} />
                          {savingDetail ? "Adding..." : "Add Member"}
                        </button>
                      </form>

                      <SectionHeading
                        title="Assigned Team Members"
                        count={members.length}
                      />

                      {members.length === 0 ? (
                        <EmptyMessage message="No team members assigned to this project." />
                      ) : (
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {members.map((member) => (
                            <div
                              key={member.project_member_id}
                              className="flex items-center justify-between rounded-lg border border-slate-200 p-4"
                            >
                              <div className="flex items-center gap-3">
                                <div className="rounded-full bg-blue-50 p-2.5 text-blue-600">
                                  <Users size={18} />
                                </div>
                                <div>
                                  <p className="font-semibold text-slate-800">
                                    Employee #{member.employee_id}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    {member.project_role || "Team Member"}
                                  </p>
                                </div>
                              </div>

                              <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                                {member.member_status || "ACTIVE"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Milestones */}
                  {activeTab === "milestones" && (
                    <div className="space-y-5">
                      <form
                        onSubmit={handleAddMilestone}
                        className="space-y-3 rounded-xl bg-slate-50 p-4"
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <FormField label="Milestone Name" required>
                            <input
                              required
                              minLength={2}
                              value={milestoneForm.milestone_name}
                              onChange={(e) =>
                                setMilestoneForm({
                                  ...milestoneForm,
                                  milestone_name: e.target.value,
                                })
                              }
                              placeholder="Enter milestone name"
                              className={inputClass}
                            />
                          </FormField>

                          <FormField label="Due Date">
                            <input
                              type="date"
                              value={milestoneForm.due_date}
                              onChange={(e) =>
                                setMilestoneForm({
                                  ...milestoneForm,
                                  due_date: e.target.value,
                                })
                              }
                              className={inputClass}
                            />
                          </FormField>
                        </div>

                        <FormField label="Description">
                          <textarea
                            rows="2"
                            value={milestoneForm.description}
                            onChange={(e) =>
                              setMilestoneForm({
                                ...milestoneForm,
                                description: e.target.value,
                              })
                            }
                            placeholder="Describe this milestone..."
                            className={inputClass}
                          />
                        </FormField>

                        <button
                          disabled={savingDetail}
                          className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                        >
                          <Plus size={16} />
                          {savingDetail ? "Creating..." : "Add Milestone"}
                        </button>
                      </form>

                      <SectionHeading
                        title="Project Milestones"
                        count={milestones.length}
                      />

                      {milestones.length === 0 ? (
                        <EmptyMessage message="No milestones created for this project." />
                      ) : (
                        <div className="space-y-3">
                          {milestones.map((milestone) => (
                            <div
                              key={milestone.milestone_id}
                              className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center"
                            >
                              <div className="flex items-start gap-3">
                                <div className="rounded-lg bg-purple-50 p-2.5 text-purple-600">
                                  <Target size={18} />
                                </div>
                                <div>
                                  <p className="font-semibold text-slate-800">
                                    {milestone.milestone_name}
                                  </p>
                                  <p className="mt-1 text-sm text-slate-500">
                                    {milestone.description ||
                                      "No description"}
                                  </p>
                                  <p className="mt-2 text-xs text-slate-500">
                                    Due: {milestone.due_date || "Not set"}
                                  </p>
                                </div>
                              </div>

                              <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                                {milestone.milestone_status || "PENDING"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Resources */}
                  {activeTab === "resources" && (
                    <div className="space-y-5">
                      <form
                        onSubmit={handleAddResource}
                        className="space-y-3 rounded-xl bg-slate-50 p-4"
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <FormField label="Employee ID" required>
                            <input
                              type="number"
                              min="1"
                              required
                              value={resourceForm.employee_id}
                              onChange={(e) =>
                                setResourceForm({
                                  ...resourceForm,
                                  employee_id: e.target.value,
                                })
                              }
                              placeholder="Employee ID"
                              className={inputClass}
                            />
                          </FormField>

                          <FormField label="Allocation Percentage" required>
                            <input
                              type="number"
                              min="0.01"
                              max="100"
                              step="0.01"
                              required
                              value={resourceForm.allocation_percentage}
                              onChange={(e) =>
                                setResourceForm({
                                  ...resourceForm,
                                  allocation_percentage: e.target.value,
                                })
                              }
                              className={inputClass}
                            />
                          </FormField>

                          <FormField label="Start Date">
                            <input
                              type="date"
                              value={resourceForm.start_date}
                              onChange={(e) =>
                                setResourceForm({
                                  ...resourceForm,
                                  start_date: e.target.value,
                                })
                              }
                              className={inputClass}
                            />
                          </FormField>

                          <FormField label="End Date">
                            <input
                              type="date"
                              value={resourceForm.end_date}
                              onChange={(e) =>
                                setResourceForm({
                                  ...resourceForm,
                                  end_date: e.target.value,
                                })
                              }
                              className={inputClass}
                            />
                          </FormField>
                        </div>

                        <button
                          disabled={savingDetail}
                          className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                        >
                          <BriefcaseBusiness size={16} />
                          {savingDetail
                            ? "Allocating..."
                            : "Allocate Resource"}
                        </button>
                      </form>

                      <SectionHeading
                        title="Resource Allocations"
                        count={resources.length}
                      />

                      {resources.length === 0 ? (
                        <EmptyMessage message="No resources allocated to this project." />
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[650px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                              <tr>
                                <th className="px-4 py-3">Employee</th>
                                <th className="px-4 py-3">Allocation</th>
                                <th className="px-4 py-3">Start Date</th>
                                <th className="px-4 py-3">End Date</th>
                                <th className="px-4 py-3">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {resources.map((resource) => (
                                <tr key={resource.allocation_id}>
                                  <td className="px-4 py-3 font-medium">
                                    Employee #{resource.employee_id}
                                  </td>
                                  <td className="px-4 py-3">
                                    {Number(
                                      resource.allocation_percentage
                                    ).toFixed(1)}
                                    %
                                  </td>
                                  <td className="px-4 py-3 text-slate-600">
                                    {resource.start_date || "—"}
                                  </td>
                                  <td className="px-4 py-3 text-slate-600">
                                    {resource.end_date || "—"}
                                  </td>
                                  <td className="px-4 py-3">
                                    <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                                      {resource.allocation_status || "ACTIVE"}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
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

      {/* Create / Edit Project Modal */}
      {showProjectForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingProject ? "Edit Project" : "Create New Project"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the project information below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowProjectForm(false)}
                className="cursor-pointer rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleProjectSubmit}
              className="space-y-5 p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Project Code" required>
                  <input
                    name="project_code"
                    required
                    minLength={2}
                    maxLength={50}
                    value={projectForm.project_code}
                    onChange={updateProjectForm}
                    placeholder="e.g. STL-PRJ-002"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Project Name" required>
                  <input
                    name="project_name"
                    required
                    minLength={2}
                    maxLength={150}
                    value={projectForm.project_name}
                    onChange={updateProjectForm}
                    placeholder="Enter project name"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Client ID">
                  <input
                    type="number"
                    min="1"
                    name="client_id"
                    value={projectForm.client_id}
                    onChange={updateProjectForm}
                    placeholder="Optional client ID"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Project Manager ID">
                  <input
                    type="number"
                    min="1"
                    name="project_manager_id"
                    value={projectForm.project_manager_id}
                    onChange={updateProjectForm}
                    placeholder="Optional employee ID"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Start Date">
                  <input
                    type="date"
                    name="start_date"
                    value={projectForm.start_date}
                    onChange={updateProjectForm}
                    className={inputClass}
                  />
                </FormField>

                <FormField label="End Date">
                  <input
                    type="date"
                    name="end_date"
                    value={projectForm.end_date}
                    onChange={updateProjectForm}
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Project Status">
                  <select
                    name="project_status"
                    value={projectForm.project_status}
                    onChange={updateProjectForm}
                    className={inputClass}
                  >
                    <option value="PLANNED">Planned</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="ON_HOLD">On Hold</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </FormField>

                <FormField label="Priority">
                  <select
                    name="priority"
                    value={projectForm.priority}
                    onChange={updateProjectForm}
                    className={inputClass}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </FormField>
              </div>

              <FormField label="Project Description">
                <textarea
                  name="description"
                  rows="4"
                  value={projectForm.description}
                  onChange={updateProjectForm}
                  placeholder="Describe the project..."
                  className={inputClass}
                />
              </FormField>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowProjectForm(false)}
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
                    : editingProject
                      ? "Update Project"
                      : "Create Project"}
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
    green: "bg-green-50 text-green-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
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
      <p className="text-xs font-medium uppercase text-slate-500">
        {label}
      </p>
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
