
"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import {
  Wallet, FileText, CreditCard, Receipt, Plus, RefreshCw,
  CheckCircle2, Clock, XCircle, IndianRupee, BriefcaseBusiness
} from "lucide-react";

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-blue-500";
const buttonClass =
  "rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50";
const cardClass = "rounded-xl border border-gray-200 bg-white p-5 shadow-sm";

const today = new Date().toISOString().slice(0, 10);

export default function FinancePage() {
  const [activeTab, setActiveTab] = useState("invoices");
  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [salaries, setSalaries] = useState([]);
  const [payments, setPayments] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [invoiceForm, setInvoiceForm] = useState({
    invoice_number: "INV-2026-002",
    client_id: "1",
    project_id: "1",
    issue_date: today,
    due_date: "",
    discount_amount: "0",
    created_by: "2",
    notes: ""
  });

  const [itemForm, setItemForm] = useState({
    item_description: "",
    quantity: "1",
    unit_price: "",
    tax_rate: "18"
  });

  const [paymentForm, setPaymentForm] = useState({
    payment_reference: "",
    payment_date: today,
    amount: "",
    payment_method: "BANK_TRANSFER",
    received_by: "2",
    notes: ""
  });

  const [expenseForm, setExpenseForm] = useState({
    project_id: "1",
    employee_id: "2",
    recorded_by: "2",
    expense_category: "Travel",
    description: "",
    amount: "",
    expense_date: today,
    receipt_file_url: ""
  });

  const [budgetForm, setBudgetForm] = useState({
    project_id: "1",
    budget_name: "",
    budget_category: "Development",
    allocated_amount: "",
    currency_code: "INR",
    approved_by: "2"
  });

  const [salaryForm, setSalaryForm] = useState({
    employee_id: "2",
    pay_period_start: today.slice(0, 7) + "-01",
    pay_period_end: today,
    basic_salary: "",
    allowances: "0",
    deductions: "0",
    payment_date: ""
  });

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [invoiceData, expenseData, budgetData, salaryData] =
        await Promise.all([
          apiRequest("/api/finance/invoices"),
          apiRequest("/api/finance/expenses"),
          apiRequest("/api/finance/budgets"),
          apiRequest("/api/finance/salaries")
        ]);

      setInvoices(invoiceData);
      setExpenses(expenseData);
      setBudgets(budgetData);
      setSalaries(salaryData);
    } catch (err) {
      setError(err.message || "Unable to load finance data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function notify(text) {
    setMessage(text);
    setError("");
    setTimeout(() => setMessage(""), 3500);
  }

  function showError(err) {
    setError(err.message || "Something went wrong.");
    setMessage("");
  }

  async function submitRequest(endpoint, method, body, successText) {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await apiRequest(endpoint, {
        method,
        body: JSON.stringify(body)
      });
      notify(successText);
      await loadData();
      return true;
    } catch (err) {
      showError(err);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function createInvoice(e) {
    e.preventDefault();

    const success = await submitRequest(
      "/api/finance/invoices",
      "POST",
      {
        ...invoiceForm,
        client_id: Number(invoiceForm.client_id),
        project_id: invoiceForm.project_id
          ? Number(invoiceForm.project_id)
          : null,
        due_date: invoiceForm.due_date || null,
        discount_amount: Number(invoiceForm.discount_amount),
        created_by: Number(invoiceForm.created_by)
      },
      "Invoice created successfully."
    );

    if (success) {
      setInvoiceForm((prev) => ({
        ...prev,
        invoice_number: `INV-2026-${String(Date.now()).slice(-4)}`,
        notes: ""
      }));
    }
  }

  async function createItem(e) {
    e.preventDefault();
    if (!selectedInvoice) return;

    const success = await submitRequest(
      `/api/finance/invoices/${selectedInvoice}/items`,
      "POST",
      {
        ...itemForm,
        quantity: Number(itemForm.quantity),
        unit_price: Number(itemForm.unit_price),
        tax_rate: Number(itemForm.tax_rate)
      },
      "Invoice item added."
    );

    if (success) {
      setItemForm({
        item_description: "",
        quantity: "1",
        unit_price: "",
        tax_rate: "18"
      });
    }
  }

  async function updateInvoiceStatus(id, status) {
    await submitRequest(
      `/api/finance/invoices/${id}/status?invoice_status=${encodeURIComponent(status)}`,
      "PUT",
      {},
      "Invoice status updated."
    );
  }

  async function loadPayments(invoiceId) {
    setSelectedInvoice(invoiceId);
    setError("");

    try {
      const data = await apiRequest(
        `/api/finance/invoices/${invoiceId}/payments`
      );
      setPayments(data);
    } catch (err) {
      showError(err);
    }
  }

  async function recordPayment(e) {
    e.preventDefault();
    if (!selectedInvoice) return;

    const success = await submitRequest(
      `/api/finance/invoices/${selectedInvoice}/payments`,
      "POST",
      {
        ...paymentForm,
        amount: Number(paymentForm.amount),
        received_by: paymentForm.received_by
          ? Number(paymentForm.received_by)
          : null
      },
      "Payment recorded successfully."
    );

    if (success) {
      setPaymentForm({
        payment_reference: "",
        payment_date: today,
        amount: "",
        payment_method: "BANK_TRANSFER",
        received_by: "2",
        notes: ""
      });
      await loadPayments(selectedInvoice);
    }
  }

  async function createExpense(e) {
    e.preventDefault();

    const success = await submitRequest(
      "/api/finance/expenses",
      "POST",
      {
        ...expenseForm,
        project_id: expenseForm.project_id
          ? Number(expenseForm.project_id)
          : null,
        employee_id: expenseForm.employee_id
          ? Number(expenseForm.employee_id)
          : null,
        recorded_by: Number(expenseForm.recorded_by),
        amount: Number(expenseForm.amount)
      },
      "Expense recorded successfully."
    );

    if (success) {
      setExpenseForm((prev) => ({
        ...prev,
        description: "",
        amount: ""
      }));
    }
  }

  async function decideExpense(id, status) {
    await submitRequest(
      `/api/finance/expenses/${id}/decision`,
      "PUT",
      {
        approval_status: status,
        approved_by: 2
      },
      `Expense ${status.toLowerCase()}.`
    );
  }

  async function createBudget(e) {
    e.preventDefault();

    const success = await submitRequest(
      "/api/finance/budgets",
      "POST",
      {
        ...budgetForm,
        project_id: Number(budgetForm.project_id),
        allocated_amount: Number(budgetForm.allocated_amount),
        approved_by: budgetForm.approved_by
          ? Number(budgetForm.approved_by)
          : null
      },
      "Project budget created."
    );

    if (success) {
      setBudgetForm((prev) => ({
        ...prev,
        budget_name: "",
        allocated_amount: ""
      }));
    }
  }

  async function createSalary(e) {
    e.preventDefault();

    const success = await submitRequest(
      "/api/finance/salaries",
      "POST",
      {
        ...salaryForm,
        employee_id: Number(salaryForm.employee_id),
        basic_salary: Number(salaryForm.basic_salary),
        allowances: Number(salaryForm.allowances),
        deductions: Number(salaryForm.deductions),
        payment_date: salaryForm.payment_date || null
      },
      "Salary record created."
    );

    if (success) {
      setSalaryForm((prev) => ({
        ...prev,
        basic_salary: "",
        allowances: "0",
        deductions: "0",
        payment_date: ""
      }));
    }
  }

  async function markSalaryPaid(id) {
    await submitRequest(
      `/api/finance/salaries/${id}/paid?payment_date=${today}`,
      "PUT",
      {},
      "Salary marked as paid."
    );
  }

  const money = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format(Number(value || 0));

  const totalInvoiced = invoices
    .filter((i) => !["DRAFT", "CANCELLED"].includes(i.invoice_status))
    .reduce((sum, i) => sum + Number(i.total_amount || 0), 0);

  const totalReceived = invoices.reduce(
    (sum, i) =>
      sum +
      (i.invoice_status === "PAID"
        ? Number(i.total_amount || 0)
        : 0),
    0
  );

  const approvedExpenses = expenses
    .filter((e) => e.approval_status === "APPROVED")
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const pendingExpenses = expenses.filter(
    (e) => e.approval_status === "PENDING"
  ).length;

  const tabs = [
    ["invoices", "Invoices", FileText],
    ["expenses", "Expenses", Receipt],
    ["budgets", "Budgets", BriefcaseBusiness],
    ["salaries", "Salaries", Wallet]
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <RefreshCw className="mr-2 animate-spin" />
        Loading finance data...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 text-gray-900 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">Studio Lite ERP / Finance</p>
            <h1 className="mt-1 text-3xl font-bold">Finance Management</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage invoices, payments, expenses, budgets and salaries.
            </p>
          </div>
          <button onClick={loadData} className={buttonClass}>
            <RefreshCw size={15} className="mr-2 inline" />
            Refresh
          </button>
        </div>

        {message && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total Invoiced", money(totalInvoiced), FileText],
            ["Fully Paid Invoices", money(totalReceived), CreditCard],
            ["Approved Expenses", money(approvedExpenses), Receipt],
            ["Pending Expenses", pendingExpenses, Clock]
          ].map(([label, value, Icon]) => (
            <div className={cardClass} key={label}>
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{label}</p>
                <Icon className="text-blue-600" size={21} />
              </div>
              <p className="mt-3 text-2xl font-bold">{value}</p>
            </div>
          ))}
        </section>

        <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
          {tabs.map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium ${
                activeTab === key
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        {activeTab === "invoices" && (
          <div className="grid gap-6 xl:grid-cols-2">
            <section className={cardClass}>
              <h2 className="mb-4 text-lg font-semibold">Create Invoice</h2>
              <form onSubmit={createInvoice} className="grid gap-3 sm:grid-cols-2">
                <Field label="Invoice Number">
                  <input required className={inputClass} value={invoiceForm.invoice_number}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_number: e.target.value })} />
                </Field>
                <Field label="Client ID">
                  <input required type="number" min="1" className={inputClass} value={invoiceForm.client_id}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, client_id: e.target.value })} />
                </Field>
                <Field label="Project ID">
                  <input type="number" min="1" className={inputClass} value={invoiceForm.project_id}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, project_id: e.target.value })} />
                </Field>
                <Field label="Created By (Employee ID)">
                  <input required type="number" min="1" className={inputClass} value={invoiceForm.created_by}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, created_by: e.target.value })} />
                </Field>
                <Field label="Issue Date">
                  <input required type="date" className={inputClass} value={invoiceForm.issue_date}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, issue_date: e.target.value })} />
                </Field>
                <Field label="Due Date">
                  <input type="date" className={inputClass} value={invoiceForm.due_date}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, due_date: e.target.value })} />
                </Field>
                <Field label="Discount Amount (₹)">
                  <input type="number" min="0" className={inputClass} value={invoiceForm.discount_amount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, discount_amount: e.target.value })} />
                </Field>
                <Field label="Notes">
                  <input className={inputClass} value={invoiceForm.notes}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, notes: e.target.value })} />
                </Field>
                <button disabled={saving} className={`${buttonClass} sm:col-span-2`}>
                  <Plus size={16} className="mr-1 inline" /> Create Draft Invoice
                </button>
              </form>
            </section>

            <section className={cardClass}>
              <h2 className="mb-4 text-lg font-semibold">Invoice Register</h2>
              <div className="space-y-3">
                {invoices.length === 0 && <Empty text="No invoices found." />}
                {invoices.map((invoice) => (
                  <div key={invoice.invoice_id} className="rounded-lg border border-gray-200 p-4">
                    <div className="flex flex-wrap justify-between gap-2">
                      <div>
                        <p className="font-semibold">{invoice.invoice_number}</p>
                        <p className="text-xs text-gray-500">
                          Client #{invoice.client_id} · {invoice.issue_date}
                        </p>
                      </div>
                      <p className="font-bold">{money(invoice.total_amount)}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium">
                        {invoice.invoice_status}
                      </span>
                      <select
                        className={`${inputClass} max-w-44`}
                        value={invoice.invoice_status}
                        onChange={(e) => updateInvoiceStatus(invoice.invoice_id, e.target.value)}
                      >
                        {["DRAFT", "SENT", "PARTIALLY_PAID", "PAID", "OVERDUE", "CANCELLED"].map((s) =>
                          <option key={s}>{s}</option>
                        )}
                      </select>
                      <button className="text-sm font-medium text-blue-600"
                        onClick={() => setSelectedInvoice(invoice.invoice_id)}>
                        Add item
                      </button>
                      <button className="text-sm font-medium text-blue-600"
                        onClick={() => loadPayments(invoice.invoice_id)}>
                        Payments
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {selectedInvoice && (
              <section className={`${cardClass} xl:col-span-2`}>
                <div className="mb-4 flex flex-wrap justify-between gap-2">
                  <h2 className="text-lg font-semibold">
                    Invoice #{selectedInvoice} — Items and Payments
                  </h2>
                  <button onClick={() => { setSelectedInvoice(null); setPayments([]); }}
                    className="text-sm text-gray-500">Close</button>
                </div>
                <div className="grid gap-6 lg:grid-cols-2">
                  <form onSubmit={createItem} className="space-y-3">
                    <h3 className="font-medium">Add Invoice Item</h3>
                    <Field label="Description">
                      <input required className={inputClass} value={itemForm.item_description}
                        onChange={(e) => setItemForm({ ...itemForm, item_description: e.target.value })} />
                    </Field>
                    <div className="grid grid-cols-3 gap-2">
                      <Field label="Quantity">
                        <input required type="number" min="0.01" step="0.01" className={inputClass} value={itemForm.quantity}
                          onChange={(e) => setItemForm({ ...itemForm, quantity: e.target.value })} />
                      </Field>
                      <Field label="Unit Price">
                        <input required type="number" min="0" step="0.01" className={inputClass} value={itemForm.unit_price}
                          onChange={(e) => setItemForm({ ...itemForm, unit_price: e.target.value })} />
                      </Field>
                      <Field label="Tax %">
                        <input type="number" min="0" max="100" step="0.01" className={inputClass} value={itemForm.tax_rate}
                          onChange={(e) => setItemForm({ ...itemForm, tax_rate: e.target.value })} />
                      </Field>
                    </div>
                    <button disabled={saving} className={buttonClass}>Add Item</button>
                  </form>

                  <div className="space-y-3">
                    <h3 className="font-medium">Record Payment</h3>
                    <form onSubmit={recordPayment} className="space-y-3">
                      <Field label="Amount (₹)">
                        <input required type="number" min="0.01" step="0.01" className={inputClass} value={paymentForm.amount}
                          onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} />
                      </Field>
                      <div className="grid grid-cols-2 gap-2">
                        <Field label="Payment Date">
                          <input required type="date" className={inputClass} value={paymentForm.payment_date}
                            onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })} />
                        </Field>
                        <Field label="Method">
                          <select className={inputClass} value={paymentForm.payment_method}
                            onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}>
                            <option value="BANK_TRANSFER">Bank Transfer</option>
                            <option value="CASH">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="CARD">Card</option>
                            <option value="CHEQUE">Cheque</option>
                          </select>
                        </Field>
                      </div>
                      <Field label="Payment Reference">
                        <input className={inputClass} value={paymentForm.payment_reference}
                          onChange={(e) => setPaymentForm({ ...paymentForm, payment_reference: e.target.value })} />
                      </Field>
                      <button disabled={saving} className={buttonClass}>Record Payment</button>
                    </form>
                    <h3 className="pt-2 font-medium">Payment History</h3>
                    {payments.map((p) => (
                      <div key={p.payment_id} className="flex justify-between rounded-lg bg-gray-50 p-3 text-sm">
                        <span>{p.payment_reference || `Payment #${p.payment_id}`} · {p.payment_date}</span>
                        <b>{money(p.amount)}</b>
                      </div>
                    ))}
                    {payments.length === 0 && <Empty text="No payments loaded." />}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        {activeTab === "expenses" && (
          <div className="grid gap-6 xl:grid-cols-2">
            <section className={cardClass}>
              <h2 className="mb-4 text-lg font-semibold">Record Expense</h2>
              <form onSubmit={createExpense} className="grid gap-3 sm:grid-cols-2">
                <Field label="Category">
                  <input required className={inputClass} value={expenseForm.expense_category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, expense_category: e.target.value })} />
                </Field>
                <Field label="Amount (₹)">
                  <input required type="number" min="0.01" step="0.01" className={inputClass} value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} />
                </Field>
                <Field label="Project ID">
                  <input type="number" min="1" className={inputClass} value={expenseForm.project_id}
                    onChange={(e) => setExpenseForm({ ...expenseForm, project_id: e.target.value })} />
                </Field>
                <Field label="Employee ID">
                  <input type="number" min="1" className={inputClass} value={expenseForm.employee_id}
                    onChange={(e) => setExpenseForm({ ...expenseForm, employee_id: e.target.value })} />
                </Field>
                <Field label="Recorded By">
                  <input required type="number" min="1" className={inputClass} value={expenseForm.recorded_by}
                    onChange={(e) => setExpenseForm({ ...expenseForm, recorded_by: e.target.value })} />
                </Field>
                <Field label="Expense Date">
                  <input required type="date" className={inputClass} value={expenseForm.expense_date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })} />
                </Field>
                <Field label="Description">
                  <input className={inputClass} value={expenseForm.description}
                    onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })} />
                </Field>
                <Field label="Receipt URL">
                  <input className={inputClass} value={expenseForm.receipt_file_url}
                    onChange={(e) => setExpenseForm({ ...expenseForm, receipt_file_url: e.target.value })} />
                </Field>
                <button disabled={saving} className={`${buttonClass} sm:col-span-2`}>Submit Expense</button>
              </form>
            </section>

            <section className={cardClass}>
              <h2 className="mb-4 text-lg font-semibold">Expense Register</h2>
              <div className="space-y-3">
                {expenses.length === 0 && <Empty text="No expenses found." />}
                {expenses.map((expense) => (
                  <div key={expense.expense_id} className="rounded-lg border border-gray-200 p-4">
                    <div className="flex justify-between gap-2">
                      <div>
                        <p className="font-semibold">{expense.expense_category}</p>
                        <p className="text-xs text-gray-500">{expense.description || "No description"} · {expense.expense_date}</p>
                      </div>
                      <b>{money(expense.amount)}</b>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium">{expense.approval_status}</span>
                      {expense.approval_status === "PENDING" && (
                        <div className="flex gap-2">
                          <button onClick={() => decideExpense(expense.expense_id, "APPROVED")}
                            className="rounded-lg bg-green-600 px-3 py-1.5 text-xs text-white">Approve</button>
                          <button onClick={() => decideExpense(expense.expense_id, "REJECTED")}
                            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs text-white">Reject</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === "budgets" && (
          <div className="grid gap-6 xl:grid-cols-2">
            <section className={cardClass}>
              <h2 className="mb-4 text-lg font-semibold">Create Project Budget</h2>
              <form onSubmit={createBudget} className="space-y-3">
                <Field label="Project ID">
                  <input required type="number" min="1" className={inputClass} value={budgetForm.project_id}
                    onChange={(e) => setBudgetForm({ ...budgetForm, project_id: e.target.value })} />
                </Field>
                <Field label="Budget Name">
                  <input required minLength="2" className={inputClass} value={budgetForm.budget_name}
                    onChange={(e) => setBudgetForm({ ...budgetForm, budget_name: e.target.value })} />
                </Field>
                <Field label="Category">
                  <input className={inputClass} value={budgetForm.budget_category}
                    onChange={(e) => setBudgetForm({ ...budgetForm, budget_category: e.target.value })} />
                </Field>
                <Field label="Allocated Amount (₹)">
                  <input required type="number" min="0.01" step="0.01" className={inputClass} value={budgetForm.allocated_amount}
                    onChange={(e) => setBudgetForm({ ...budgetForm, allocated_amount: e.target.value })} />
                </Field>
                <Field label="Approved By (Employee ID)">
                  <input type="number" min="1" className={inputClass} value={budgetForm.approved_by}
                    onChange={(e) => setBudgetForm({ ...budgetForm, approved_by: e.target.value })} />
                </Field>
                <button disabled={saving} className={buttonClass}>Create Budget</button>
              </form>
            </section>
            <section className={cardClass}>
              <h2 className="mb-4 text-lg font-semibold">Project Budgets</h2>
              {budgets.length === 0 && <Empty text="No budgets found." />}
              {budgets.map((b) => (
                <div key={b.budget_id} className="mb-3 rounded-lg border border-gray-200 p-4">
                  <p className="font-semibold">{b.budget_name}</p>
                  <p className="text-xs text-gray-500">Project #{b.project_id} · {b.budget_category || "General"}</p>
                  <p className="mt-2 text-xl font-bold">{money(b.allocated_amount)}</p>
                  <span className="text-xs text-gray-500">{b.budget_status || "Created"}</span>
                </div>
              ))}
            </section>
          </div>
        )}

        {activeTab === "salaries" && (
          <div className="grid gap-6 xl:grid-cols-2">
            <section className={cardClass}>
              <h2 className="mb-4 text-lg font-semibold">Create Salary Record</h2>
              <form onSubmit={createSalary} className="space-y-3">
                <Field label="Employee ID">
                  <input required type="number" min="1" className={inputClass} value={salaryForm.employee_id}
                    onChange={(e) => setSalaryForm({ ...salaryForm, employee_id: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Period Start">
                    <input required type="date" className={inputClass} value={salaryForm.pay_period_start}
                      onChange={(e) => setSalaryForm({ ...salaryForm, pay_period_start: e.target.value })} />
                  </Field>
                  <Field label="Period End">
                    <input required type="date" className={inputClass} value={salaryForm.pay_period_end}
                      onChange={(e) => setSalaryForm({ ...salaryForm, pay_period_end: e.target.value })} />
                  </Field>
                </div>
                <Field label="Basic Salary (₹)">
                  <input required type="number" min="0.01" step="0.01" className={inputClass} value={salaryForm.basic_salary}
                    onChange={(e) => setSalaryForm({ ...salaryForm, basic_salary: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Allowances (₹)">
                    <input type="number" min="0" step="0.01" className={inputClass} value={salaryForm.allowances}
                      onChange={(e) => setSalaryForm({ ...salaryForm, allowances: e.target.value })} />
                  </Field>
                  <Field label="Deductions (₹)">
                    <input type="number" min="0" step="0.01" className={inputClass} value={salaryForm.deductions}
                      onChange={(e) => setSalaryForm({ ...salaryForm, deductions: e.target.value })} />
                  </Field>
                </div>
                <button disabled={saving} className={buttonClass}>Create Salary Record</button>
              </form>
            </section>
            <section className={cardClass}>
              <h2 className="mb-4 text-lg font-semibold">Salary Register</h2>
              {salaries.length === 0 && <Empty text="No salary records found." />}
              {salaries.map((s) => (
                <div key={s.salary_id} className="mb-3 rounded-lg border border-gray-200 p-4">
                  <div className="flex justify-between gap-2">
                    <p className="font-semibold">Employee #{s.employee_id}</p>
                    <b>{money(s.net_salary)}</b>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    {s.pay_period_start} to {s.pay_period_end}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs font-medium">{s.payment_status}</span>
                    {s.payment_status !== "PAID" && (
                      <button onClick={() => markSalaryPaid(s.salary_id)}
                        className="rounded-lg bg-green-600 px-3 py-1.5 text-xs text-white">
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        <p className="text-center text-xs text-gray-400">
          Studio Lite ERP · Finance & Accounts Management
        </p>
      </div>
    </main>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-gray-600">{label}</span>
      {children}
    </label>
  );
}

function Empty({ text }) {
  return (
    <div className="rounded-lg bg-gray-50 p-5 text-center text-sm text-gray-500">
      {text}
    </div>
  );
}
