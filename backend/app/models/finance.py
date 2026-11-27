
from sqlalchemy import (
    Column, BigInteger, String, Text, Date,
    DateTime, DECIMAL, ForeignKey
)
from sqlalchemy.sql import func

from app.database.connection import Base


class ProjectBudget(Base):
    __tablename__ = "project_budgets"

    budget_id = Column(BigInteger, primary_key=True, index=True)
    project_id = Column(BigInteger, ForeignKey("projects.project_id"), nullable=False)
    budget_name = Column(String(150), nullable=False)
    budget_category = Column(String(100))
    allocated_amount = Column(DECIMAL(12, 2), nullable=False)
    currency_code = Column(String(3), default="INR")
    approved_by = Column(BigInteger, ForeignKey("employees.employee_id"))
    budget_status = Column(String(30), default="ACTIVE")


class Invoice(Base):
    __tablename__ = "invoices"

    invoice_id = Column(BigInteger, primary_key=True, index=True)
    invoice_number = Column(String(50), nullable=False, unique=True)
    client_id = Column(BigInteger, ForeignKey("clients.client_id"), nullable=False)
    project_id = Column(BigInteger, ForeignKey("projects.project_id"))
    issue_date = Column(Date, nullable=False)
    due_date = Column(Date)
    subtotal = Column(DECIMAL(12, 2), default=0)
    tax_amount = Column(DECIMAL(12, 2), default=0)
    discount_amount = Column(DECIMAL(12, 2), default=0)
    total_amount = Column(DECIMAL(12, 2), default=0)
    invoice_status = Column(String(30), default="DRAFT")
    created_by = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    notes = Column(Text)


class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    invoice_item_id = Column(BigInteger, primary_key=True, index=True)
    invoice_id = Column(BigInteger, ForeignKey("invoices.invoice_id"), nullable=False)
    item_description = Column(Text, nullable=False)
    quantity = Column(DECIMAL(10, 2), nullable=False)
    unit_price = Column(DECIMAL(12, 2), nullable=False)
    tax_rate = Column(DECIMAL(5, 2), default=0)
    line_total = Column(DECIMAL(12, 2), nullable=False)


class Payment(Base):
    __tablename__ = "payments"

    payment_id = Column(BigInteger, primary_key=True, index=True)
    invoice_id = Column(BigInteger, ForeignKey("invoices.invoice_id"), nullable=False)
    payment_reference = Column(String(100), unique=True)
    payment_date = Column(Date, nullable=False)
    amount = Column(DECIMAL(12, 2), nullable=False)
    payment_method = Column(String(50))
    payment_status = Column(String(30), default="RECEIVED")
    received_by = Column(BigInteger, ForeignKey("employees.employee_id"))
    notes = Column(Text)


class Expense(Base):
    __tablename__ = "expenses"

    expense_id = Column(BigInteger, primary_key=True, index=True)
    project_id = Column(BigInteger, ForeignKey("projects.project_id"))
    employee_id = Column(BigInteger, ForeignKey("employees.employee_id"))
    recorded_by = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    expense_category = Column(String(100), nullable=False)
    description = Column(Text)
    amount = Column(DECIMAL(12, 2), nullable=False)
    expense_date = Column(Date, nullable=False)
    receipt_file_url = Column(String(500))
    approval_status = Column(String(30), default="PENDING")
    approved_by = Column(BigInteger, ForeignKey("employees.employee_id"))
    approved_at = Column(DateTime)


class SalaryRecord(Base):
    __tablename__ = "salary_records"

    salary_id = Column(BigInteger, primary_key=True, index=True)
    employee_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    pay_period_start = Column(Date, nullable=False)
    pay_period_end = Column(Date, nullable=False)
    basic_salary = Column(DECIMAL(12, 2), nullable=False)
    allowances = Column(DECIMAL(12, 2), default=0)
    deductions = Column(DECIMAL(12, 2), default=0)
    gross_salary = Column(DECIMAL(12, 2), nullable=False)
    net_salary = Column(DECIMAL(12, 2), nullable=False)
    payment_status = Column(String(30), default="PENDING")
    payment_date = Column(Date)
