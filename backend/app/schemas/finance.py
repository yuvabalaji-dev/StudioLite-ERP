
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


# -------------------------
# Project Budget
# -------------------------

class ProjectBudgetCreate(BaseModel):
    project_id: int
    budget_name: str = Field(min_length=2, max_length=150)
    budget_category: str | None = None
    allocated_amount: Decimal = Field(gt=0)
    currency_code: str = "INR"
    approved_by: int | None = None


class ProjectBudgetResponse(BaseModel):
    budget_id: int
    project_id: int
    budget_name: str
    budget_category: str | None
    allocated_amount: Decimal
    currency_code: str | None
    approved_by: int | None
    budget_status: str | None

    model_config = {"from_attributes": True}


# -------------------------
# Invoice
# -------------------------

class InvoiceCreate(BaseModel):
    invoice_number: str = Field(min_length=2, max_length=50)
    client_id: int
    project_id: int | None = None
    issue_date: date
    due_date: date | None = None
    tax_amount: Decimal = Field(default=Decimal("0"), ge=0)
    discount_amount: Decimal = Field(default=Decimal("0"), ge=0)
    created_by: int
    notes: str | None = None


class InvoiceResponse(BaseModel):
    invoice_id: int
    invoice_number: str
    client_id: int
    project_id: int | None
    issue_date: date
    due_date: date | None
    subtotal: Decimal | None
    tax_amount: Decimal | None
    discount_amount: Decimal | None
    total_amount: Decimal | None
    invoice_status: str | None
    created_by: int
    notes: str | None

    model_config = {"from_attributes": True}


# -------------------------
# Invoice Items
# -------------------------

class InvoiceItemCreate(BaseModel):
    item_description: str
    quantity: Decimal = Field(gt=0)
    unit_price: Decimal = Field(ge=0)
    tax_rate: Decimal = Field(default=Decimal("0"), ge=0, le=100)


class InvoiceItemResponse(BaseModel):
    invoice_item_id: int
    invoice_id: int
    item_description: str
    quantity: Decimal
    unit_price: Decimal
    tax_rate: Decimal | None
    line_total: Decimal

    model_config = {"from_attributes": True}


# -------------------------
# Payments
# -------------------------

class PaymentCreate(BaseModel):
    payment_reference: str | None = None
    payment_date: date
    amount: Decimal = Field(gt=0)
    payment_method: str | None = None
    received_by: int | None = None
    notes: str | None = None


class PaymentResponse(BaseModel):
    payment_id: int
    invoice_id: int
    payment_reference: str | None
    payment_date: date
    amount: Decimal
    payment_method: str | None
    payment_status: str | None
    received_by: int | None
    notes: str | None

    model_config = {"from_attributes": True}


# -------------------------
# Expenses
# -------------------------

class ExpenseCreate(BaseModel):
    project_id: int | None = None
    employee_id: int | None = None
    recorded_by: int
    expense_category: str
    description: str | None = None
    amount: Decimal = Field(gt=0)
    expense_date: date
    receipt_file_url: str | None = None


class ExpenseDecision(BaseModel):
    approval_status: str
    approved_by: int


class ExpenseResponse(BaseModel):
    expense_id: int
    project_id: int | None
    employee_id: int | None
    recorded_by: int
    expense_category: str
    description: str | None
    amount: Decimal
    expense_date: date
    receipt_file_url: str | None
    approval_status: str | None
    approved_by: int | None
    approved_at: datetime | None

    model_config = {"from_attributes": True}


# -------------------------
# Salary Records
# -------------------------

class SalaryRecordCreate(BaseModel):
    employee_id: int
    pay_period_start: date
    pay_period_end: date
    basic_salary: Decimal = Field(gt=0)
    allowances: Decimal = Field(default=Decimal("0"), ge=0)
    deductions: Decimal = Field(default=Decimal("0"), ge=0)
    payment_date: date | None = None


class SalaryRecordResponse(BaseModel):
    salary_id: int
    employee_id: int
    pay_period_start: date
    pay_period_end: date
    basic_salary: Decimal
    allowances: Decimal | None
    deductions: Decimal | None
    gross_salary: Decimal
    net_salary: Decimal
    payment_status: str | None
    payment_date: date | None

    model_config = {"from_attributes": True}
