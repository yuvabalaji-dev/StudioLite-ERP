"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import {
  Bell,
  Megaphone,
  Mail,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Building2,
  Send,
} from "lucide-react";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const buttonClass =
  "cursor-pointer flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition";

export default function CommunicationPage() {
  const [activeTab, setActiveTab] = useState("announcements");
  const [announcements, setAnnouncements] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    title: "",
    content: "",
    publish_at: "",
    expires_at: "",
  });

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [announcementData, notificationData, emailData] =
        await Promise.all([
          apiRequest("/api/communication/announcements"),
          apiRequest("/api/communication/notifications"),
          apiRequest("/api/communication/email-logs"),
        ]);

      setAnnouncements(announcementData);
      setNotifications(notificationData);
      setEmailLogs(emailData);

      try {
        const settingsData = await apiRequest(
          "/api/communication/settings"
        );
        setSettings(settingsData);
      } catch {
        setSettings([]);
      }
    } catch (err) {
      setError(err.message || "Unable to load communication data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function createAnnouncement(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      await apiRequest("/api/communication/announcements", {
        method: "POST",
        body: JSON.stringify({
          title: form.title.trim(),
          content: form.content.trim(),
          publish_at: form.publish_at
            ? new Date(form.publish_at).toISOString()
            : null,
          expires_at: form.expires_at
            ? new Date(form.expires_at).toISOString()
            : null,
        }),
      });

      setSuccess("Announcement created successfully!");

      setForm({
        title: "",
        content: "",
        publish_at: "",
        expires_at: "",
      });

      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function publishAnnouncement(id) {
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/communication/announcements/${id}/publish`,
        { method: "PUT" }
      );

      setSuccess("Announcement published successfully!");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function markAsRead(id) {
    setError("");

    try {
      await apiRequest(
        `/api/communication/notifications/${id}/read`,
        { method: "PUT" }
      );

      setNotifications((previous) =>
        previous.map((item) =>
          item.notification_id === id
            ? { ...item, is_read: true }
            : item
        )
      );

      setSuccess("Notification marked as read.");
    } catch (err) {
      setError(err.message);
    }
  }

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  const stats = [
    { label: "Announcements", value: announcements.length, icon: Megaphone },
    { label: "Notifications", value: notifications.length, icon: Bell },
    { label: "Unread", value: unreadCount, icon: AlertCircle },
    { label: "Email Logs", value: emailLogs.length, icon: Mail },
  ];

  const tabs = [
    { id: "announcements", label: "Announcements", icon: Megaphone },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "emails", label: "Email Logs", icon: Mail },
    { id: "settings", label: "Settings", icon: Building2 },
  ];

  function formatDate(value) {
    if (!value) return "—";
    return new Date(value).toLocaleString();
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-medium text-indigo-600">
              STUDIO LITE ERP / MANAGEMENT
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Communication Center
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage announcements, notifications and communication activity.
            </p>
          </div>

          <button
            onClick={loadData}
            className={`${buttonClass} border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100`}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              className="cursor-pointer ml-auto"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 size={18} />
            <span>{success}</span>
            <button
              onClick={() => setSuccess("")}
              className="cursor-pointer ml-auto"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{stat.label}</p>
                    <h2 className="mt-2 text-3xl font-bold text-slate-900">
                      {stat.value}
                    </h2>
                  </div>

                  <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                    <Icon size={23} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* NAVIGATION */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`${buttonClass} ${
                  activeTab === tab.id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon size={17} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* CONTENT */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
            Loading communication data...
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            {/* ANNOUNCEMENTS */}
            {activeTab === "announcements" && (
              <div className="space-y-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Company Announcements
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Create and publish company-wide announcements.
                    </p>
                  </div>

                  <button
                    onClick={() => setShowForm(!showForm)}
                    className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-700`}
                  >
                    <Plus size={17} />
                    Create Announcement
                  </button>
                </div>

                {showForm && (
                  <form
                    onSubmit={createAnnouncement}
                    className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <h3 className="font-bold text-slate-800">
                      New Announcement
                    </h3>

                    <input
                      required
                      minLength={2}
                      maxLength={200}
                      placeholder="Announcement title"
                      value={form.title}
                      onChange={(e) =>
                        setForm({ ...form, title: e.target.value })
                      }
                      className={inputClass}
                    />

                    <textarea
                      required
                      rows={5}
                      placeholder="Write announcement details..."
                      value={form.content}
                      onChange={(e) =>
                        setForm({ ...form, content: e.target.value })
                      }
                      className={`${inputClass} resize-y`}
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                          Publish At (Optional)
                        </label>

                        <input
                          type="datetime-local"
                          value={form.publish_at}
                          onChange={(e) =>
                            setForm({ ...form, publish_at: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                          Expires At (Optional)
                        </label>

                        <input
                          type="datetime-local"
                          value={form.expires_at}
                          onChange={(e) =>
                            setForm({ ...form, expires_at: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-700`}
                      >
                        Save Announcement
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowForm(false)}
                        className={`${buttonClass} border border-slate-300 bg-white text-slate-700 hover:bg-slate-100`}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {announcements.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 p-10 text-center text-slate-500">
                    No announcements available.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {announcements.map((item) => (
                      <div
                        key={item.announcement_id}
                        className="rounded-xl border border-slate-200 p-5"
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row">
                          <div>
                            <h3 className="font-bold text-slate-900">
                              {item.title}
                            </h3>

                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                              {item.content}
                            </p>

                            <p className="mt-3 text-xs text-slate-400">
                              Created: {formatDate(item.created_at)}
                            </p>
                          </div>

                          <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold ${
                                item.status === "PUBLISHED"
                                  ? "bg-green-100 text-green-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {item.status || "DRAFT"}
                            </span>

                            {item.status !== "PUBLISHED" && (
                              <button
                                onClick={() =>
                                  publishAnnouncement(item.announcement_id)
                                }
                                className={`${buttonClass} bg-indigo-600 px-3 py-2 text-xs text-white hover:bg-indigo-700`}
                              >
                                <Send size={14} />
                                Publish
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* NOTIFICATIONS */}
            {activeTab === "notifications" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    My Notifications
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    View your notifications and mark them as read.
                  </p>
                </div>

                {notifications.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 p-10 text-center text-slate-500">
                    <Bell className="mx-auto mb-3 text-slate-400" size={30} />
                    No notifications available.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {notifications.map((item) => (
                      <div
                        key={item.notification_id}
                        className={`flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${
                          item.is_read
                            ? "border-slate-200 bg-white"
                            : "border-indigo-200 bg-indigo-50/50"
                        }`}
                      >
                        <div className="flex gap-3">
                          <div className="mt-1 rounded-lg bg-white p-2 text-indigo-600">
                            <Bell size={18} />
                          </div>

                          <div>
                            <h3 className="font-semibold text-slate-900">
                              {item.title}
                            </h3>

                            <p className="mt-1 text-sm text-slate-700">
                              {item.message || "No additional message"}
                            </p>

                            <p className="mt-2 text-xs text-slate-400">
                              {item.notification_type || "General"} ·{" "}
                              {formatDate(item.created_at)}
                            </p>
                          </div>
                        </div>

                        {!item.is_read ? (
                          <button
                            onClick={() => markAsRead(item.notification_id)}
                            className={`${buttonClass} shrink-0 bg-indigo-600 px-3 py-2 text-xs text-white hover:bg-indigo-700`}
                          >
                            <CheckCircle2 size={14} />
                            Mark as Read
                          </button>
                        ) : (
                          <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-green-700">
                            <CheckCircle2 size={15} />
                            Read
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* EMAIL LOGS */}
            {activeTab === "emails" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Email Activity Logs
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Track email records and their delivery statuses.
                  </p>
                </div>

                {emailLogs.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 p-10 text-center text-slate-500">
                    No email logs available.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="p-4">Recipient</th>
                          <th className="p-4">Subject</th>
                          <th className="p-4">Type</th>
                          <th className="p-4">Status</th>
                          <th className="p-4">Created</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {emailLogs.map((item) => (
                          <tr key={item.email_log_id}>
                            <td className="p-4 font-medium text-slate-800">
                              {item.recipient_email}
                            </td>
                            <td className="p-4 text-slate-700">
                              {item.subject || "—"}
                            </td>
                            <td className="p-4 text-slate-700">
                              {item.email_type || "General"}
                            </td>
                            <td className="p-4">
                              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                                {item.delivery_status || "UNKNOWN"}
                              </span>
                            </td>
                            <td className="p-4 text-slate-500">
                              {formatDate(item.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SETTINGS */}
            {activeTab === "settings" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Company Settings
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    View configured communication settings.
                  </p>
                </div>

                {settings.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 p-10 text-center text-slate-500">
                    No company settings configured, or your account does not
                    have administrator access.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[500px] text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="p-4">Setting</th>
                          <th className="p-4">Value</th>
                          <th className="p-4">Group</th>
                          <th className="p-4">Updated</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {settings.map((item) => (
                          <tr key={item.setting_id}>
                            <td className="p-4 font-semibold text-slate-800">
                              {item.setting_key}
                            </td>
                            <td className="p-4 text-slate-700">
                              {item.setting_value || "—"}
                            </td>
                            <td className="p-4 text-slate-700">
                              {item.setting_group || "General"}
                            </td>
                            <td className="p-4 text-slate-500">
                              {formatDate(item.updated_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
}