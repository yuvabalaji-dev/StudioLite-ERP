
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, RefreshCw, X, Pencil, Eye, Building2,
  Users, Target, MessageSquare, FileText, Phone,
  Mail, Globe, MapPin, CheckCircle2, Clock, AlertCircle,
  ArrowRightLeft, Package, CalendarDays
} from "lucide-react";
import { apiRequest } from "../../lib/api";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const buttonClass =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";

const tabs = [
  { id: "clients", label: "Clients", icon: Building2 },
  { id: "leads", label: "Leads", icon: Target },
  { id: "contacts", label: "Contacts", icon: Users },
  { id: "communications", label: "Communications", icon: MessageSquare },
  { id: "proposals", label: "Proposals", icon: FileText },
];

const emptyClient = {
  client_code: "",
  company_name: "",
  industry: "",
  email: "",
  phone: "",
  website: "",
  address: "",
  client_status: "ACTIVE",
};

const emptyLead = {
  lead_name: "",
  company_name: "",
  email: "",
  phone: "",
  source: "",
  assigned_to: "",
  estimated_value: "",
};

const emptyContact = {
  contact_name: "",
  designation: "",
  email: "",
  phone: "",
  is_primary: false,
};

const emptyCommunication = {
  contact_id: "",
  employee_id: "",
  communication_type: "CALL",
  subject: "",
  communication_notes: "",
  communication_date: new Date().toISOString().slice(0, 16),
};

const emptyProposal = {
  proposal_code: "",
  client_id: "",
  project_id: "",
  created_by: "",
  proposal_title: "",
  description: "",
  valid_until: "",
};

const emptyProposalItem = {
  item_description: "",
  quantity: "1",
  unit_price: "",
};

export default function CRMPage() {
  const [activeTab, setActiveTab] = useState("clients");

  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);
  const [proposals, setProposals] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modal, setModal] = useState("");
  const [editingClient, setEditingClient] = useState(null);

  const [clientForm, setClientForm] = useState(emptyClient);
  const [leadForm, setLeadForm] = useState(emptyLead);
  const [contactForm, setContactForm] = useState(emptyContact);
  const [communicationForm, setCommunicationForm] = useState(emptyCommunication);
  const [proposalForm, setProposalForm] = useState(emptyProposal);
  const [proposalItemForm, setProposalItemForm] = useState(emptyProposalItem);

  const [selectedClient, setSelectedClient] = useState(null);
  const [clientContacts, setClientContacts] = useState([]);
  const [clientCommunications, setClientCommunications] = useState([]);

  const [selectedProposal, setSelectedProposal] = useState(null);
  const [proposalItems, setProposalItems] = useState([]);

  const [conversionLead, setConversionLead] = useState(null);
  const [conversionCode, setConversionCode] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadAllData() {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        apiRequest("/api/crm/clients"),
        apiRequest("/api/crm/leads"),
        apiRequest("/api/crm/proposals"),
      ]);

      setClients(Array.isArray(results[0]) ? results[0] : []);
      setLeads(Array.isArray(results[1]) ? results[1] : []);
      setProposals(Array.isArray(results[2]) ? results[2] : []);
    } catch (err) {
      setError(err.message || "Unable to load CRM data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllData();
  }, []);

  function showMessage(message) {
    setSuccess(message);
    setError("");
  }

  function showError(err) {
    setError(err.message || "Something went wrong.");
    setSuccess("");
  }

  function closeModal() {
    setModal("");
    setEditingClient(null);
    setConversionLead(null);
  }

  // -------------------------
  // CLIENT OPERATIONS
  // -------------------------

  function openCreateClient() {
    setEditingClient(null);
    setClientForm(emptyClient);
    setModal("client");
    setError("");
  }

  function openEditClient(client) {
    setEditingClient(client);
    setClientForm({
      client_code: client.client_code || "",
      company_name: client.company_name || "",
      industry: client.industry || "",
      email: client.email || "",
      phone: client.phone || "",
      website: client.website || "",
      address: client.address || "",
      client_status: client.client_status || "ACTIVE",
    });
    setModal("client");
    setError("");
  }

  async function saveClient(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      ...clientForm,
      client_code: clientForm.client_code.trim(),
      company_name: clientForm.company_name.trim(),
      industry: clientForm.industry.trim() || null,
      email: clientForm.email.trim() || null,
      phone: clientForm.phone.trim() || null,
      website: clientForm.website.trim() || null,
      address: clientForm.address.trim() || null,
    };

    try {
      if (editingClient) {
        await apiRequest(`/api/crm/clients/${editingClient.client_id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        showMessage("Client updated successfully.");
      } else {
        await apiRequest("/api/crm/clients", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showMessage("Client created successfully.");
      }

      closeModal();
      await loadAllData();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  }

  async function openClientDetails(client) {
    setSelectedClient(client);
    setClientContacts([]);
    setClientCommunications([]);
    setError("");
    setDetailLoading(true);

    try {
      const [contacts, communications] = await Promise.all([
        apiRequest(`/api/crm/clients/${client.client_id}/contacts`),
        apiRequest(`/api/crm/clients/${client.client_id}/communications`),
      ]);

      setClientContacts(Array.isArray(contacts) ? contacts : []);
      setClientCommunications(
        Array.isArray(communications) ? communications : []
      );
    } catch (err) {
      showError(err);
    } finally {
      setDetailLoading(false);
    }
  }

  // -------------------------
  // LEAD OPERATIONS
  // -------------------------

  async function createLead(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      lead_name: leadForm.lead_name.trim(),
      company_name: leadForm.company_name.trim() || null,
      email: leadForm.email.trim() || null,
      phone: leadForm.phone.trim() || null,
      source: leadForm.source.trim() || null,
      assigned_to: leadForm.assigned_to
        ? Number(leadForm.assigned_to)
        : null,
      estimated_value: leadForm.estimated_value
        ? Number(leadForm.estimated_value)
        : null,
    };

    try {
      await apiRequest("/api/crm/leads", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      closeModal();
      setLeadForm(emptyLead);
      showMessage("Lead created successfully.");
      await loadAllData();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  }

  async function updateLeadStatus(leadId, newStatus) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/crm/leads/${leadId}/status?lead_status=${encodeURIComponent(newStatus)}`,
        { method: "PUT" }
      );

      showMessage("Lead status updated successfully.");
      await loadAllData();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  }

  function openConversion(lead) {
    setConversionLead(lead);
    setConversionCode(
      `CLI-${String(Date.now()).slice(-6)}`
    );
    setModal("convert");
    setError("");
  }

  async function convertLead(e) {
    e.preventDefault();
    if (!conversionLead) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/crm/leads/${conversionLead.lead_id}/convert?client_code=${encodeURIComponent(conversionCode.trim())}`,
        { method: "POST" }
      );

      closeModal();
      showMessage("Lead successfully converted into a client.");
      await loadAllData();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  }

  // -------------------------
  // CONTACT OPERATIONS
  // -------------------------

  async function createContact(e) {
    e.preventDefault();
    if (!selectedClient) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      contact_name: contactForm.contact_name.trim(),
      designation: contactForm.designation.trim() || null,
      email: contactForm.email.trim() || null,
      phone: contactForm.phone.trim() || null,
      is_primary: contactForm.is_primary,
    };

    try {
      await apiRequest(
        `/api/crm/clients/${selectedClient.client_id}/contacts`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );

      setContactForm(emptyContact);
      showMessage("Client contact added successfully.");
      await refreshClientDetails(selectedClient.client_id);
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  }

  // -------------------------
  // COMMUNICATION OPERATIONS
  // -------------------------

  async function createCommunication(e) {
    e.preventDefault();
    if (!selectedClient) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      contact_id: communicationForm.contact_id
        ? Number(communicationForm.contact_id)
        : null,
      employee_id: Number(communicationForm.employee_id),
      communication_type: communicationForm.communication_type,
      subject: communicationForm.subject.trim() || null,
      communication_notes:
        communicationForm.communication_notes.trim() || null,
      communication_date: new Date(
        communicationForm.communication_date
      ).toISOString(),
    };

    try {
      await apiRequest(
        `/api/crm/clients/${selectedClient.client_id}/communications`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );

      setCommunicationForm(emptyCommunication);
      showMessage("Communication recorded successfully.");
      await refreshClientDetails(selectedClient.client_id);
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  }

  async function refreshClientDetails(clientId) {
    try {
      const [contacts, communications] = await Promise.all([
        apiRequest(`/api/crm/clients/${clientId}/contacts`),
        apiRequest(`/api/crm/clients/${clientId}/communications`),
      ]);

      setClientContacts(Array.isArray(contacts) ? contacts : []);
      setClientCommunications(
        Array.isArray(communications) ? communications : []
      );
    } catch (err) {
      showError(err);
    }
  }

  // -------------------------
  // PROPOSAL OPERATIONS
  // -------------------------

  async function createProposal(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      proposal_code: proposalForm.proposal_code.trim(),
      client_id: Number(proposalForm.client_id),
      project_id: proposalForm.project_id
        ? Number(proposalForm.project_id)
        : null,
      created_by: Number(proposalForm.created_by),
      proposal_title: proposalForm.proposal_title.trim(),
      description: proposalForm.description.trim() || null,
      valid_until: proposalForm.valid_until || null,
    };

    try {
      await apiRequest("/api/crm/proposals", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      closeModal();
      setProposalForm(emptyProposal);
      showMessage("Proposal created successfully.");
      await loadAllData();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  }

  async function openProposalDetails(proposal) {
    setSelectedProposal(proposal);
    setProposalItems([]);
    setError("");

    try {
      const data = await apiRequest(
        `/api/crm/proposals/${proposal.proposal_id}/items`
      );
      setProposalItems(Array.isArray(data) ? data : []);
    } catch (err) {
      showError(err);
    }
  }

  async function addProposalItem(e) {
    e.preventDefault();
    if (!selectedProposal) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/crm/proposals/${selectedProposal.proposal_id}/items`,
        {
          method: "POST",
          body: JSON.stringify({
            item_description: proposalItemForm.item_description.trim(),
            quantity: Number(proposalItemForm.quantity),
            unit_price: Number(proposalItemForm.unit_price),
          }),
        }
      );

      setProposalItemForm(emptyProposalItem);
      showMessage("Proposal item added successfully.");
      await refreshProposalDetails(selectedProposal.proposal_id);
      await loadAllData();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  }

  async function refreshProposalDetails(proposalId) {
    try {
      const [items, updatedProposal] = await Promise.all([
        apiRequest(`/api/crm/proposals/${proposalId}/items`),
        apiRequest("/api/crm/proposals"),
      ]);

      setProposalItems(Array.isArray(items) ? items : []);

      const proposalList = Array.isArray(updatedProposal)
        ? updatedProposal
        : [];

      setProposals(proposalList);

      const updated = proposalList.find(
        (item) => item.proposal_id === proposalId
      );

      if (updated) setSelectedProposal(updated);
    } catch (err) {
      showError(err);
    }
  }

  async function updateProposalStatus(proposalId, newStatus) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/api/crm/proposals/${proposalId}/status?proposal_status=${encodeURIComponent(newStatus)}`,
        { method: "PUT" }
      );

      showMessage("Proposal status updated successfully.");
      await loadAllData();

      if (selectedProposal?.proposal_id === proposalId) {
        const refreshed = await apiRequest("/api/crm/proposals");
        const updated = refreshed.find(
          (item) => item.proposal_id === proposalId
        );
        if (updated) setSelectedProposal(updated);
      }
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  }

  // -------------------------
  // FILTERING AND SUMMARY
  // -------------------------

  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      const q = search.toLowerCase();

      const matchesSearch =
        String(client.company_name || "").toLowerCase().includes(q) ||
        String(client.client_code || "").toLowerCase().includes(q) ||
        String(client.email || "").toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "ALL" || client.client_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [clients, search, statusFilter]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const q = search.toLowerCase();

      const matchesSearch =
        String(lead.lead_name || "").toLowerCase().includes(q) ||
        String(lead.company_name || "").toLowerCase().includes(q) ||
        String(lead.email || "").toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "ALL" || lead.lead_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [leads, search, statusFilter]);

  const filteredProposals = useMemo(() => {
    return proposals.filter((proposal) => {
      const q = search.toLowerCase();

      const matchesSearch =
        String(proposal.proposal_title || "").toLowerCase().includes(q) ||
        String(proposal.proposal_code || "").toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "ALL" ||
        proposal.proposal_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [proposals, search, statusFilter]);

  const activeClients = clients.filter(
    (client) => client.client_status === "ACTIVE"
  ).length;

  const convertedLeads = leads.filter(
    (lead) => lead.lead_status === "CONVERTED"
  ).length;

  const totalProposalValue = proposals.reduce(
    (sum, proposal) => sum + Number(proposal.total_amount || 0),
    0
  );

  const detailLoading = false;

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Business Management
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Clients & CRM
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Manage client relationships, sales leads, communications, and proposals.
            </p>
          </div>

          <button
            onClick={loadAllData}
            className={`${buttonClass} border border-slate-300 bg-white text-slate-700 hover:bg-slate-100`}
          >
            <RefreshCw size={16} />
            Refresh Data
          </button>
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
            title="Total Clients"
            value={clients.length}
            icon={<Building2 size={21} />}
            color="blue"
          />
          <SummaryCard
            title="Active Clients"
            value={activeClients}
            icon={<CheckCircle2 size={21} />}
            color="green"
          />
          <SummaryCard
            title="Total Leads"
            value={leads.length}
            icon={<Target size={21} />}
            color="purple"
          />
          <SummaryCard
            title="Proposal Value"
            value={formatCurrency(totalProposalValue)}
            icon={<FileText size={21} />}
            color="orange"
          />
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearch("");
                  setStatusFilter("ALL");
                  setError("");
                }}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon size={17} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${activeTab}...`}
              className={`${inputClass} pl-9`}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(activeTab === "clients" ||
              activeTab === "leads" ||
              activeTab === "proposals") && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`${inputClass} sm:w-48`}
              >
                <option value="ALL">All Statuses</option>

                {activeTab === "clients" &&
                  ["ACTIVE", "INACTIVE"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}

                {activeTab === "leads" &&
                  ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "CONVERTED", "LOST"].map((s) => (
                    <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
                  ))}

                {activeTab === "proposals" &&
                  ["DRAFT", "SENT", "ACCEPTED", "REJECTED", "EXPIRED"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
              </select>
            )}

            {activeTab === "clients" && (
              <button
                onClick={openCreateClient}
                className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
              >
                <Plus size={17} /> Add Client
              </button>
            )}

            {activeTab === "leads" && (
              <button
                onClick={() => {
                  setLeadForm(emptyLead);
                  setModal("lead");
                  setError("");
                }}
                className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
              >
                <Plus size={17} /> Add Lead
              </button>
            )}

            {activeTab === "proposals" && (
              <button
                onClick={() => {
                  setProposalForm(emptyProposal);
                  setModal("proposal");
                  setError("");
                }}
                className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
              >
                <Plus size={17} /> New Proposal
              </button>
            )}
          </div>
        </div>

        {/* CLIENTS */}
        {activeTab === "clients" && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <TableHeading
              title="Client Directory"
              description="Manage your organization's client accounts."
            />

            {loading ? (
              <Loading />
            ) : filteredClients.length === 0 ? (
              <EmptyState message="No clients found." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Client</th>
                      <th className="px-5 py-4">Industry</th>
                      <th className="px-5 py-4">Email</th>
                      <th className="px-5 py-4">Phone</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredClients.map((client) => (
                      <tr key={client.client_id} className="hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold">{client.company_name}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {client.client_code} · #{client.client_id}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {client.industry || "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {client.email || "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {client.phone || "—"}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={client.client_status} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex gap-2">
                            <ActionButton
                              title="View details"
                              onClick={() => openClientDetails(client)}
                            >
                              <Eye size={17} />
                            </ActionButton>
                            <ActionButton
                              title="Edit client"
                              onClick={() => openEditClient(client)}
                            >
                              <Pencil size={17} />
                            </ActionButton>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <TableFooter count={filteredClients.length} />
          </div>
        )}

        {/* LEADS */}
        {activeTab === "leads" && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <TableHeading
              title="Sales Pipeline"
              description="Track potential clients and convert qualified leads."
            />

            {loading ? (
              <Loading />
            ) : filteredLeads.length === 0 ? (
              <EmptyState message="No leads found." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Lead</th>
                      <th className="px-5 py-4">Contact</th>
                      <th className="px-5 py-4">Source</th>
                      <th className="px-5 py-4">Assigned</th>
                      <th className="px-5 py-4">Value</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLeads.map((lead) => (
                      <tr key={lead.lead_id} className="hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold">{lead.lead_name}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {lead.company_name || "Individual"} · #{lead.lead_id}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {lead.email || lead.phone || "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {lead.source || "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {lead.assigned_to
                            ? `Employee #${lead.assigned_to}`
                            : "Unassigned"}
                        </td>
                        <td className="px-5 py-4 font-medium">
                          {lead.estimated_value != null
                            ? formatCurrency(lead.estimated_value)
                            : "—"}
                        </td>
                        <td className="px-5 py-4">
                          <select
                            disabled={saving || lead.lead_status === "CONVERTED"}
                            value={lead.lead_status || "NEW"}
                            onChange={(e) =>
                              updateLeadStatus(lead.lead_id, e.target.value)
                            }
                            className="max-w-40 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold"
                          >
                            {["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "CONVERTED", "LOST"].map((s) => (
                              <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-4">
                          {lead.lead_status !== "CONVERTED" &&
                            lead.lead_status !== "LOST" &&
                            !lead.converted_client_id && (
                              <button
                                onClick={() => openConversion(lead)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-100"
                              >
                                <ArrowRightLeft size={14} />
                                Convert
                              </button>
                            )}
                          {lead.converted_client_id && (
                            <span className="text-xs font-semibold text-green-700">
                              Client #{lead.converted_client_id}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <TableFooter count={filteredLeads.length} />
          </div>
        )}

        {/* CONTACTS */}
        {activeTab === "contacts" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold">Client Contacts</h2>
              <p className="mt-1 text-sm text-slate-500">
                Select a client to manage their contact persons.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {clients.map((client) => (
                  <button
                    key={client.client_id}
                    onClick={() => openClientDetails(client)}
                    className={`flex cursor-pointer items-center justify-between rounded-lg border p-4 text-left transition ${
                      selectedClient?.client_id === client.client_id
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <p className="font-semibold">{client.company_name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {client.client_code}
                      </p>
                    </div>
                    <ArrowRightLeft size={17} className="text-slate-400" />
                  </button>
                ))}
              </div>
            </div>

            {selectedClient && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-bold">
                      {selectedClient.company_name}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Contact directory · Client #{selectedClient.client_id}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setContactForm(emptyContact);
                      setModal("contact");
                    }}
                    className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                  >
                    <Plus size={16} /> Add Contact
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {clientContacts.map((contact) => (
                    <div key={contact.contact_id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold">{contact.contact_name}</p>
                        {contact.is_primary && (
                          <span className="rounded-full bg-green-50 px-2 py-1 text-xs font-semibold text-green-700">
                            Primary
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        {contact.designation || "Contact"}
                      </p>
                      <div className="mt-3 space-y-2 text-sm text-slate-600">
                        {contact.email && (
                          <p className="flex items-center gap-2">
                            <Mail size={14} /> {contact.email}
                          </p>
                        )}
                        {contact.phone && (
                          <p className="flex items-center gap-2">
                            <Phone size={14} /> {contact.phone}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                  {clientContacts.length === 0 && (
                    <EmptyState message="No contacts added for this client." />
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* COMMUNICATIONS */}
        {activeTab === "communications" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold">Communication History</h2>
              <p className="mt-1 text-sm text-slate-500">
                Select a client to record calls, meetings, and other interactions.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {clients.map((client) => (
                  <button
                    key={client.client_id}
                    onClick={() => openClientDetails(client)}
                    className={`flex cursor-pointer items-center justify-between rounded-lg border p-4 text-left transition ${
                      selectedClient?.client_id === client.client_id
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <p className="font-semibold">{client.company_name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {client.client_code}
                      </p>
                    </div>
                    <MessageSquare size={17} className="text-slate-400" />
                  </button>
                ))}
              </div>
            </div>

            {selectedClient && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-bold">
                      {selectedClient.company_name}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Communication records
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setCommunicationForm(emptyCommunication);
                      setModal("communication");
                    }}
                    className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                  >
                    <Plus size={16} /> Record Interaction
                  </button>
                </div>

                <div className="mt-5 space-y-3">
                  {clientCommunications.map((communication) => (
                    <div key={communication.communication_id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row">
                        <div>
                          <p className="font-semibold">
                            {communication.subject || communication.communication_type}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {communication.communication_type} · Employee #{communication.employee_id}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500">
                          {communication.communication_date
                            ? new Date(communication.communication_date).toLocaleString()
                            : ""}
                        </p>
                      </div>
                      {communication.communication_notes && (
                        <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
                          {communication.communication_notes}
                        </p>
                      )}
                      {communication.contact_id && (
                        <p className="mt-2 text-xs text-slate-400">
                          Contact #{communication.contact_id}
                        </p>
                      )}
                    </div>
                  ))}
                  {clientCommunications.length === 0 && (
                    <EmptyState message="No communication records for this client." />
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PROPOSALS */}
        {activeTab === "proposals" && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <TableHeading
                title="Business Proposals"
                description="Create proposals, add line items, and track their status."
              />

              {loading ? (
                <Loading />
              ) : filteredProposals.length === 0 ? (
                <EmptyState message="No proposals found." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[950px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Proposal</th>
                        <th className="px-5 py-4">Client</th>
                        <th className="px-5 py-4">Project</th>
                        <th className="px-5 py-4">Total Amount</th>
                        <th className="px-5 py-4">Valid Until</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProposals.map((proposal) => (
                        <tr key={proposal.proposal_id} className="hover:bg-slate-50">
                          <td className="px-5 py-4">
                            <p className="font-semibold">{proposal.proposal_title}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {proposal.proposal_code}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            {clients.find((c) => c.client_id === proposal.client_id)?.company_name ||
                              `Client #${proposal.client_id}`}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {proposal.project_id
                              ? `Project #${proposal.project_id}`
                              : "—"}
                          </td>
                          <td className="px-5 py-4 font-semibold">
                            {formatCurrency(proposal.total_amount)}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {proposal.valid_until || "—"}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={proposal.proposal_status} />
                          </td>
                          <td className="px-5 py-4">
                            <button
                              onClick={() => openProposalDetails(proposal)}
                              className="cursor-pointer rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                              title="View proposal and items"
                            >
                              <Eye size={17} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <TableFooter count={filteredProposals.length} />
            </div>

            {selectedProposal && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-semibold uppercase text-blue-600">
                      Proposal Details
                    </p>
                    <h2 className="mt-1 text-xl font-bold">
                      {selectedProposal.proposal_title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {selectedProposal.proposal_code} · Proposal #{selectedProposal.proposal_id}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedProposal(null)}
                    className={`${buttonClass} border border-slate-300 text-slate-600 hover:bg-slate-50`}
                  >
                    <X size={16} /> Close
                  </button>
                </div>

                {selectedProposal.description && (
                  <p className="mt-4 text-sm text-slate-600">
                    {selectedProposal.description}
                  </p>
                )}

                <div className="mt-4 flex flex-col gap-3 rounded-lg bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs uppercase text-slate-500">
                      Current Proposal Total
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {formatCurrency(selectedProposal.total_amount)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={selectedProposal.proposal_status || "DRAFT"}
                      disabled={saving}
                      onChange={(e) =>
                        updateProposalStatus(
                          selectedProposal.proposal_id,
                          e.target.value
                        )
                      }
                      className={`${inputClass} sm:w-44`}
                    >
                      {["DRAFT", "SENT", "ACCEPTED", "REJECTED", "EXPIRED"].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-6">
                  <h3 className="font-bold">Proposal Line Items</h3>

                  <form onSubmit={addProposalItem} className="mt-3 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
                    <div className="sm:col-span-2">
                      <FormField label="Description" required>
                        <input
                          required
                          value={proposalItemForm.item_description}
                          onChange={(e) =>
                            setProposalItemForm({
                              ...proposalItemForm,
                              item_description: e.target.value,
                            })
                          }
                          placeholder="Service or item"
                          className={inputClass}
                        />
                      </FormField>
                    </div>

                    <FormField label="Quantity" required>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={proposalItemForm.quantity}
                        onChange={(e) =>
                          setProposalItemForm({
                            ...proposalItemForm,
                            quantity: e.target.value,
                          })
                        }
                        className={inputClass}
                      />
                    </FormField>

                    <FormField label="Unit Price" required>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={proposalItemForm.unit_price}
                        onChange={(e) =>
                          setProposalItemForm({
                            ...proposalItemForm,
                            unit_price: e.target.value,
                          })
                        }
                        placeholder="Amount"
                        className={inputClass}
                      />
                    </FormField>

                    <div className="sm:col-span-4">
                      <button
                        disabled={saving}
                        className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                      >
                        <Plus size={16} /> Add Proposal Item
                      </button>
                    </div>
                  </form>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[550px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Description</th>
                          <th className="px-4 py-3">Quantity</th>
                          <th className="px-4 py-3">Unit Price</th>
                          <th className="px-4 py-3">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {proposalItems.map((item) => (
                          <tr key={item.proposal_item_id}>
                            <td className="px-4 py-3 font-medium">
                              {item.item_description}
                            </td>
                            <td className="px-4 py-3">{item.quantity}</td>
                            <td className="px-4 py-3">
                              {formatCurrency(item.unit_price)}
                            </td>
                            <td className="px-4 py-3 font-semibold">
                              {formatCurrency(item.subtotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {proposalItems.length === 0 && (
                      <EmptyState message="No line items have been added." />
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* CREATE / EDIT CLIENT MODAL */}
      {modal === "client" && (
        <Modal
          title={editingClient ? "Edit Client" : "Create Client"}
          onClose={closeModal}
        >
          <form onSubmit={saveClient} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Client Code" required>
                <input
                  required
                  minLength={2}
                  maxLength={50}
                  value={clientForm.client_code}
                  onChange={(e) => setClientForm({ ...clientForm, client_code: e.target.value })}
                  placeholder="CLI-001"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Company Name" required>
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={clientForm.company_name}
                  onChange={(e) => setClientForm({ ...clientForm, company_name: e.target.value })}
                  placeholder="Company name"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Industry">
                <input
                  value={clientForm.industry}
                  onChange={(e) => setClientForm({ ...clientForm, industry: e.target.value })}
                  placeholder="Technology"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Email">
                <input
                  type="email"
                  value={clientForm.email}
                  onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                  placeholder="company@example.com"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Phone">
                <input
                  value={clientForm.phone}
                  onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                  placeholder="Phone number"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Website">
                <input
                  value={clientForm.website}
                  onChange={(e) => setClientForm({ ...clientForm, website: e.target.value })}
                  placeholder="https://example.com"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Status">
                <select
                  value={clientForm.client_status}
                  onChange={(e) => setClientForm({ ...clientForm, client_status: e.target.value })}
                  className={inputClass}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </FormField>
            </div>

            <FormField label="Address">
              <textarea
                rows="3"
                value={clientForm.address}
                onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })}
                placeholder="Company address"
                className={inputClass}
              />
            </FormField>

            <ModalActions onClose={closeModal} saving={saving} submitLabel={editingClient ? "Save Changes" : "Create Client"} />
          </form>
        </Modal>
      )}

      {/* CREATE LEAD MODAL */}
      {modal === "lead" && (
        <Modal title="Create New Lead" onClose={closeModal}>
          <form onSubmit={createLead} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Lead Name" required>
                <input
                  required
                  minLength={2}
                  value={leadForm.lead_name}
                  onChange={(e) => setLeadForm({ ...leadForm, lead_name: e.target.value })}
                  placeholder="Contact person"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Company">
                <input
                  value={leadForm.company_name}
                  onChange={(e) => setLeadForm({ ...leadForm, company_name: e.target.value })}
                  placeholder="Company name"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Email">
                <input
                  type="email"
                  value={leadForm.email}
                  onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                  placeholder="Email"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Phone">
                <input
                  value={leadForm.phone}
                  onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                  placeholder="Phone"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Lead Source">
                <input
                  value={leadForm.source}
                  onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })}
                  placeholder="Website, Referral, LinkedIn..."
                  className={inputClass}
                />
              </FormField>

              <FormField label="Assigned Employee ID">
                <input
                  type="number"
                  min="1"
                  value={leadForm.assigned_to}
                  onChange={(e) => setLeadForm({ ...leadForm, assigned_to: e.target.value })}
                  placeholder="Optional employee ID"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Estimated Value">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={leadForm.estimated_value}
                  onChange={(e) => setLeadForm({ ...leadForm, estimated_value: e.target.value })}
                  placeholder="0.00"
                  className={inputClass}
                />
              </FormField>
            </div>

            <ModalActions onClose={closeModal} saving={saving} submitLabel="Create Lead" />
          </form>
        </Modal>
      )}

      {/* CONVERT LEAD MODAL */}
      {modal === "convert" && conversionLead && (
        <Modal title="Convert Lead into Client" onClose={closeModal}>
          <form onSubmit={convertLead} className="space-y-4">
            <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
              <p className="font-semibold">{conversionLead.lead_name}</p>
              <p className="mt-1">{conversionLead.company_name || "Individual lead"}</p>
              <p className="mt-2 text-xs">
                This will create a new active client using the lead's contact information.
              </p>
            </div>

            <FormField label="New Client Code" required>
              <input
                required
                minLength={2}
                maxLength={50}
                value={conversionCode}
                onChange={(e) => setConversionCode(e.target.value)}
                className={inputClass}
              />
            </FormField>

            <ModalActions onClose={closeModal} saving={saving} submitLabel="Convert to Client" />
          </form>
        </Modal>
      )}

      {/* ADD CONTACT MODAL */}
      {modal === "contact" && selectedClient && (
        <Modal title="Add Client Contact" onClose={closeModal}>
          <form onSubmit={createContact} className="space-y-4">
            <p className="text-sm text-slate-500">
              Client: <strong>{selectedClient.company_name}</strong>
            </p>

            <FormField label="Contact Name" required>
              <input
                required
                minLength={2}
                value={contactForm.contact_name}
                onChange={(e) => setContactForm({ ...contactForm, contact_name: e.target.value })}
                placeholder="Full name"
                className={inputClass}
              />
            </FormField>

            <FormField label="Designation">
              <input
                value={contactForm.designation}
                onChange={(e) => setContactForm({ ...contactForm, designation: e.target.value })}
                placeholder="Manager, Director..."
                className={inputClass}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Email">
                <input
                  type="email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  className={inputClass}
                />
              </FormField>

              <FormField label="Phone">
                <input
                  value={contactForm.phone}
                  onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                  className={inputClass}
                />
              </FormField>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={contactForm.is_primary}
                onChange={(e) => setContactForm({ ...contactForm, is_primary: e.target.checked })}
                className="h-4 w-4"
              />
              Set as primary contact
            </label>

            <ModalActions onClose={closeModal} saving={saving} submitLabel="Add Contact" />
          </form>
        </Modal>
      )}

      {/* ADD COMMUNICATION MODAL */}
      {modal === "communication" && selectedClient && (
        <Modal title="Record Communication" onClose={closeModal}>
          <form onSubmit={createCommunication} className="space-y-4">
            <p className="text-sm text-slate-500">
              Client: <strong>{selectedClient.company_name}</strong>
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Employee ID" required>
                <input
                  type="number"
                  min="1"
                  required
                  value={communicationForm.employee_id}
                  onChange={(e) => setCommunicationForm({ ...communicationForm, employee_id: e.target.value })}
                  placeholder="Employee ID"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Contact Person">
                <select
                  value={communicationForm.contact_id}
                  onChange={(e) => setCommunicationForm({ ...communicationForm, contact_id: e.target.value })}
                  className={inputClass}
                >
                  <option value="">No specific contact</option>
                  {clientContacts.map((contact) => (
                    <option key={contact.contact_id} value={contact.contact_id}>
                      {contact.contact_name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Communication Type" required>
                <select
                  required
                  value={communicationForm.communication_type}
                  onChange={(e) => setCommunicationForm({ ...communicationForm, communication_type: e.target.value })}
                  className={inputClass}
                >
                  {["CALL", "EMAIL", "MEETING", "VIDEO_CALL", "OTHER"].map((type) => (
                    <option key={type} value={type}>{type.replaceAll("_", " ")}</option>
                  ))}
                </select>
              </FormField>

              <FormField label="Date & Time" required>
                <input
                  type="datetime-local"
                  required
                  value={communicationForm.communication_date}
                  onChange={(e) => setCommunicationForm({ ...communicationForm, communication_date: e.target.value })}
                  className={inputClass}
                />
              </FormField>
            </div>

            <FormField label="Subject">
              <input
                value={communicationForm.subject}
                onChange={(e) => setCommunicationForm({ ...communicationForm, subject: e.target.value })}
                placeholder="Interaction subject"
                className={inputClass}
              />
            </FormField>

            <FormField label="Communication Notes">
              <textarea
                rows="4"
                value={communicationForm.communication_notes}
                onChange={(e) => setCommunicationForm({ ...communicationForm, communication_notes: e.target.value })}
                placeholder="Enter interaction details..."
                className={inputClass}
              />
            </FormField>

            <ModalActions onClose={closeModal} saving={saving} submitLabel="Save Communication" />
          </form>
        </Modal>
      )}

      {/* CREATE PROPOSAL MODAL */}
      {modal === "proposal" && (
        <Modal title="Create Business Proposal" onClose={closeModal}>
          <form onSubmit={createProposal} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Proposal Code" required>
                <input
                  required
                  minLength={2}
                  maxLength={50}
                  value={proposalForm.proposal_code}
                  onChange={(e) => setProposalForm({ ...proposalForm, proposal_code: e.target.value })}
                  placeholder="PROP-001"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Proposal Title" required>
                <input
                  required
                  minLength={2}
                  maxLength={200}
                  value={proposalForm.proposal_title}
                  onChange={(e) => setProposalForm({ ...proposalForm, proposal_title: e.target.value })}
                  placeholder="Proposal title"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Client" required>
                <select
                  required
                  value={proposalForm.client_id}
                  onChange={(e) => setProposalForm({ ...proposalForm, client_id: e.target.value })}
                  className={inputClass}
                >
                  <option value="">Select client</option>
                  {clients.map((client) => (
                    <option key={client.client_id} value={client.client_id}>
                      {client.company_name} ({client.client_code})
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Project ID">
                <input
                  type="number"
                  min="1"
                  value={proposalForm.project_id}
                  onChange={(e) => setProposalForm({ ...proposalForm, project_id: e.target.value })}
                  placeholder="Optional project ID"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Created By (Employee ID)" required>
                <input
                  type="number"
                  min="1"
                  required
                  value={proposalForm.created_by}
                  onChange={(e) => setProposalForm({ ...proposalForm, created_by: e.target.value })}
                  placeholder="Employee ID"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Valid Until">
                <input
                  type="date"
                  value={proposalForm.valid_until}
                  onChange={(e) => setProposalForm({ ...proposalForm, valid_until: e.target.value })}
                  className={inputClass}
                />
              </FormField>
            </div>

            <FormField label="Description">
              <textarea
                rows="3"
                value={proposalForm.description}
                onChange={(e) => setProposalForm({ ...proposalForm, description: e.target.value })}
                placeholder="Proposal details..."
                className={inputClass}
              />
            </FormField>

            <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
              Create the proposal first. You can add individual items and their prices from the proposal details panel afterward.
            </p>

            <ModalActions onClose={closeModal} saving={saving} submitLabel="Create Proposal" />
          </form>
        </Modal>
      )}
    </div>
  );
}

// -------------------------
// REUSABLE COMPONENTS
// -------------------------

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function SummaryCard({ title, value, icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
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

function StatusBadge({ status }) {
  const styles = {
    ACTIVE: "bg-green-100 text-green-700",
    INACTIVE: "bg-slate-100 text-slate-600",
    NEW: "bg-blue-100 text-blue-700",
    CONTACTED: "bg-cyan-100 text-cyan-700",
    QUALIFIED: "bg-purple-100 text-purple-700",
    PROPOSAL_SENT: "bg-orange-100 text-orange-700",
    CONVERTED: "bg-green-100 text-green-700",
    LOST: "bg-red-100 text-red-700",
    DRAFT: "bg-slate-100 text-slate-700",
    SENT: "bg-blue-100 text-blue-700",
    ACCEPTED: "bg-green-100 text-green-700",
    REJECTED: "bg-red-100 text-red-700",
    EXPIRED: "bg-orange-100 text-orange-700",
  };

  return (
    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] || "bg-slate-100 text-slate-700"}`}>
      {(status || "UNKNOWN").replaceAll("_", " ")}
    </span>
  );
}

function ActionButton({ title, onClick, children }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="cursor-pointer rounded-lg p-2 text-blue-600 hover:bg-blue-50"
    >
      {children}
    </button>
  );
}

function TableHeading({ title, description }) {
  return (
    <div className="border-b border-slate-200 p-5">
      <h2 className="font-bold">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}

function TableFooter({ count }) {
  return (
    <div className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
      Showing {count} records
    </div>
  );
}

function Loading() {
  return (
    <div className="p-12 text-center text-sm text-slate-500">
      Loading CRM records...
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="p-10 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
      <div className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function ModalActions({ onClose, saving, submitLabel }) {
  return (
    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-5 sm:flex-row">
      <button
        type="button"
        onClick={onClose}
        className={`${buttonClass} border border-slate-300 text-slate-700 hover:bg-slate-50`}
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={saving}
        className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
      >
        {saving ? "Saving..." : submitLabel}
      </button>
    </div>
  );
}
