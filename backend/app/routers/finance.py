
from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.finance import (
    ProjectBudget,
    Invoice,
    InvoiceItem,
    Payment,
    Expense,
    SalaryRecord
)
from app.models.projects import Project
from app.models.CRM import Client
from app.models.employee import Employee
from app.schemas.finance import (
    ProjectBudgetCreate,
    ProjectBudgetResponse,
    InvoiceCreate,
    InvoiceResponse,
    InvoiceItemCreate,
    InvoiceItemResponse,
    PaymentCreate,
    PaymentResponse,
    ExpenseCreate,
    ExpenseDecision,
    ExpenseResponse,
    SalaryRecordCreate,
    SalaryRecordResponse
)
from app.core.rbac import require_roles
from app.core.dependencies import get_current_user

router = APIRouter(
    prefix="/api/finance",
    tags=["Finance & Accounts"]
)


# -------------------------
# PROJECT BUDGETS
# -------------------------

@router.post("/budgets", response_model=ProjectBudgetResponse, status_code=201)
def create_budget(
    data: ProjectBudgetCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER", "FINANCE"))
):
    project = db.query(Project).filter(
        Project.project_id == data.project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if data.approved_by:
        employee = db.query(Employee).filter(
            Employee.employee_id == data.approved_by
        ).first()

        if not employee:
            raise HTTPException(status_code=404, detail="Approver employee not found")

    budget = ProjectBudget(**data.model_dump())

    db.add(budget)
    db.commit()
    db.refresh(budget)

    return budget


@router.get("/budgets", response_model=list[ProjectBudgetResponse])
def get_budgets(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER", "FINANCE"))
):
    return db.query(ProjectBudget).order_by(
        ProjectBudget.budget_id.desc()
    ).all()


# -------------------------
# INVOICES
# -------------------------


# CREATE INVOICE
@router.post("/invoices", response_model=InvoiceResponse, status_code=201)
def create_invoice(
    data: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    existing = db.query(Invoice).filter(
        Invoice.invoice_number == data.invoice_number
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Invoice number already exists")

    client = db.query(Client).filter(
        Client.client_id == data.client_id
    ).first()

    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    if data.project_id:
        project = db.query(Project).filter(
            Project.project_id == data.project_id
        ).first()

        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

    creator = db.query(Employee).filter(
        Employee.employee_id == data.created_by
    ).first()

    if not creator:
        raise HTTPException(status_code=404, detail="Creator employee not found")

    if data.due_date and data.due_date < data.issue_date:
        raise HTTPException(status_code=400, detail="Due date cannot be before issue date")

    invoice_data = data.model_dump()
    invoice_data["subtotal"] = Decimal("0.00")
    invoice_data["tax_amount"] = Decimal("0.00")
    invoice_data["total_amount"] = Decimal("0.00")
    invoice_data["invoice_status"] = "DRAFT"

    invoice = Invoice(**invoice_data)

    db.add(invoice)
    db.commit()
    db.refresh(invoice)

    return invoice


# GET ALL INVOICES
@router.get("/invoices", response_model=list[InvoiceResponse])
def get_invoices(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    return db.query(Invoice).order_by(
        Invoice.invoice_id.desc()
    ).all()


# GET INVOICE BY ID
@router.get("/invoices/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    invoice = db.query(Invoice).filter(
        Invoice.invoice_id == invoice_id
    ).first()

    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    return invoice


# UPDATE INVOICE STATUS
@router.put("/invoices/{invoice_id}/status", response_model=InvoiceResponse)
def update_invoice_status(
    invoice_id: int,
    invoice_status: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    invoice = db.query(Invoice).filter(
        Invoice.invoice_id == invoice_id
    ).first()

    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    allowed_statuses = {
        "DRAFT", "SENT", "PARTIALLY_PAID",
        "PAID", "OVERDUE", "CANCELLED"
    }

    new_status = invoice_status.upper()

    if new_status not in allowed_statuses:
        raise HTTPException(status_code=400, detail="Invalid invoice status")

    invoice.invoice_status = new_status

    db.commit()
    db.refresh(invoice)

    return invoice


@router.post(
    "/invoices/{invoice_id}/items",
    response_model=InvoiceItemResponse,
    status_code=201
)
def add_invoice_item(
    invoice_id: int,
    data: InvoiceItemCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    invoice = db.query(Invoice).filter(
        Invoice.invoice_id == invoice_id
    ).first()

    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    if invoice.invoice_status != "DRAFT":
        raise HTTPException(status_code=400, detail="Only draft invoices can be edited")

    item_subtotal = data.quantity * data.unit_price
    item_tax = item_subtotal * data.tax_rate / Decimal("100")

    line_total = item_subtotal + item_tax

    item = InvoiceItem(
        invoice_id=invoice_id,
        item_description=data.item_description,
        quantity=data.quantity,
        unit_price=data.unit_price,
        tax_rate=data.tax_rate,
        line_total=line_total
    )

    db.add(item)

    # Recalculate invoice totals from all its line items.
    db.flush()

    items = db.query(InvoiceItem).filter(
        InvoiceItem.invoice_id == invoice_id
    ).all()

    subtotal = sum(
        (item.quantity * item.unit_price for item in items),
        Decimal("0.00")
    )

    tax_amount = sum(
        (
            item.quantity * item.unit_price
            * item.tax_rate / Decimal("100")
            for item in items
        ),
        Decimal("0.00")
    )

    invoice.subtotal = subtotal
    invoice.tax_amount = tax_amount
    invoice.total_amount = (
        subtotal
        + tax_amount
        - Decimal(str(invoice.discount_amount or 0))
    )

    db.commit()
    db.refresh(item)

    return item


# -------------------------
# PAYMENTS
# -------------------------

@router.post(
    "/invoices/{invoice_id}/payments",
    response_model=PaymentResponse,
    status_code=201
)
def record_payment(
    invoice_id: int,
    data: PaymentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    invoice = db.query(Invoice).filter(
        Invoice.invoice_id == invoice_id
    ).first()

    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    if invoice.invoice_status == "CANCELLED":
        raise HTTPException(status_code=400, detail="Cannot pay a cancelled invoice")

    if data.received_by:
        employee = db.query(Employee).filter(
            Employee.employee_id == data.received_by
        ).first()

        if not employee:
            raise HTTPException(status_code=404, detail="Receiving employee not found")

    if data.payment_reference:
        existing = db.query(Payment).filter(
            Payment.payment_reference == data.payment_reference
        ).first()

        if existing:
            raise HTTPException(status_code=400, detail="Payment reference already exists")

    paid_amount = db.query(Payment).filter(
        Payment.invoice_id == invoice_id,
        Payment.payment_status == "RECEIVED"
    ).with_entities(Payment.amount).all()

    total_paid = sum(
        (Decimal(str(row[0])) for row in paid_amount),
        Decimal("0")
    )

    balance = Decimal(str(invoice.total_amount or 0)) - total_paid

    if data.amount > balance:
        raise HTTPException(status_code=400, detail="Payment exceeds invoice balance")

    payment = Payment(
        invoice_id=invoice_id,
        **data.model_dump(),
        payment_status="RECEIVED"
    )

    db.add(payment)

    total_paid += data.amount

    if total_paid >= Decimal(str(invoice.total_amount or 0)):
        invoice.invoice_status = "PAID"
    elif total_paid > 0:
        invoice.invoice_status = "PARTIALLY_PAID"

    db.commit()
    db.refresh(payment)

    return payment


@router.get(
    "/invoices/{invoice_id}/payments",
    response_model=list[PaymentResponse]
)
def get_payments(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    return db.query(Payment).filter(
        Payment.invoice_id == invoice_id
    ).all()


# -------------------------
# EXPENSES
# -------------------------

@router.post("/expenses", response_model=ExpenseResponse, status_code=201)
def create_expense(
    data: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE", "PROJECT_MANAGER"))
):
    recorder = db.query(Employee).filter(
        Employee.employee_id == data.recorded_by
    ).first()

    if not recorder:
        raise HTTPException(status_code=404, detail="Recorder employee not found")

    if data.project_id:
        project = db.query(Project).filter(
            Project.project_id == data.project_id
        ).first()

        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

    if data.employee_id:
        employee = db.query(Employee).filter(
            Employee.employee_id == data.employee_id
        ).first()

        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")

    expense = Expense(**data.model_dump())

    db.add(expense)
    db.commit()
    db.refresh(expense)

    return expense


@router.get("/expenses", response_model=list[ExpenseResponse])
def get_expenses(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    return db.query(Expense).order_by(
        Expense.expense_id.desc()
    ).all()


@router.put("/expenses/{expense_id}/decision", response_model=ExpenseResponse)
def decide_expense(
    expense_id: int,
    decision: ExpenseDecision,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    expense = db.query(Expense).filter(
        Expense.expense_id == expense_id
    ).first()

    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")

    if expense.approval_status != "PENDING":
        raise HTTPException(status_code=400, detail="Expense already processed")

    if decision.approval_status.upper() not in {"APPROVED", "REJECTED"}:
        raise HTTPException(status_code=400, detail="Status must be APPROVED or REJECTED")

    approver = db.query(Employee).filter(
        Employee.employee_id == decision.approved_by
    ).first()

    if not approver:
        raise HTTPException(status_code=404, detail="Approver employee not found")

    expense.approval_status = decision.approval_status.upper()
    expense.approved_by = decision.approved_by
    expense.approved_at = datetime.now()

    db.commit()
    db.refresh(expense)

    return expense


# -------------------------
# SALARY RECORDS
# -------------------------

@router.post("/salaries", response_model=SalaryRecordResponse, status_code=201)
def create_salary_record(
    data: SalaryRecordCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE", "HR"))
):
    employee = db.query(Employee).filter(
        Employee.employee_id == data.employee_id
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    if data.pay_period_end < data.pay_period_start:
        raise HTTPException(status_code=400, detail="Invalid salary pay period")

    existing = db.query(SalaryRecord).filter(
        SalaryRecord.employee_id == data.employee_id,
        SalaryRecord.pay_period_start == data.pay_period_start,
        SalaryRecord.pay_period_end == data.pay_period_end
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Salary record already exists for this period")

    gross_salary = data.basic_salary + data.allowances
    net_salary = gross_salary - data.deductions

    if net_salary < 0:
        raise HTTPException(status_code=400, detail="Deductions cannot exceed gross salary")

    salary = SalaryRecord(
        employee_id=data.employee_id,
        pay_period_start=data.pay_period_start,
        pay_period_end=data.pay_period_end,
        basic_salary=data.basic_salary,
        allowances=data.allowances,
        deductions=data.deductions,
        gross_salary=gross_salary,
        net_salary=net_salary,
        payment_status="PENDING",
        payment_date=data.payment_date
    )

    db.add(salary)
    db.commit()
    db.refresh(salary)

    return salary


@router.get("/salaries", response_model=list[SalaryRecordResponse])
def get_salary_records(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE", "HR"))
):
    return db.query(SalaryRecord).order_by(
        SalaryRecord.salary_id.desc()
    ).all()


@router.put("/salaries/{salary_id}/paid", response_model=SalaryRecordResponse)
def mark_salary_paid(
    salary_id: int,
    payment_date: datetime,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    salary = db.query(SalaryRecord).filter(
        SalaryRecord.salary_id == salary_id
    ).first()

    if not salary:
        raise HTTPException(status_code=404, detail="Salary record not found")

    if salary.payment_status == "PAID":
        raise HTTPException(status_code=400, detail="Salary already marked as paid")

    salary.payment_status = "PAID"
    salary.payment_date = payment_date.date()

    db.commit()
    db.refresh(salary)

    return salary
