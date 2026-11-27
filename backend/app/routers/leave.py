
from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.employee import Employee, LeaveType, LeaveRequest
from app.schemas.leave import (
    LeaveTypeCreate,
    LeaveTypeResponse,
    LeaveRequestCreate,
    LeaveRequestResponse,
    LeaveDecision
)
from app.core.rbac import require_roles


router = APIRouter(
    prefix="/api/leave",
    tags=["Leave Management"]
)


@router.post("/types", response_model=LeaveTypeResponse,
             status_code=status.HTTP_201_CREATED)
def create_leave_type(
    data: LeaveTypeCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR"))
):
    existing = db.query(LeaveType).filter(
        LeaveType.leave_type_name == data.leave_type_name
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Leave type already exists")

    leave_type = LeaveType(**data.model_dump())
    db.add(leave_type)
    db.commit()
    db.refresh(leave_type)

    return leave_type


@router.get("/types", response_model=list[LeaveTypeResponse])
def get_leave_types(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "EMPLOYEE"))
):
    return db.query(LeaveType).filter(
        LeaveType.is_active == True
    ).all()


@router.post("/", response_model=LeaveRequestResponse,
             status_code=status.HTTP_201_CREATED)
def apply_leave(
    data: LeaveRequestCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "EMPLOYEE"))
):
    if data.end_date < data.start_date:
        raise HTTPException(status_code=400, detail="End date cannot be before start date")

    employee = db.query(Employee).filter(
        Employee.employee_id == data.employee_id
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    leave_type = db.query(LeaveType).filter(
        LeaveType.leave_type_id == data.leave_type_id,
        LeaveType.is_active == True
    ).first()

    if not leave_type:
        raise HTTPException(status_code=404, detail="Active leave type not found")

    overlapping = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == data.employee_id,
        LeaveRequest.request_status.in_(["PENDING", "APPROVED"]),
        LeaveRequest.start_date <= data.end_date,
        LeaveRequest.end_date >= data.start_date
    ).first()

    if overlapping:
        raise HTTPException(status_code=400, detail="An overlapping leave request already exists")

    total_days = Decimal((data.end_date - data.start_date).days + 1)

    leave_request = LeaveRequest(
        **data.model_dump(),
        total_days=total_days,
        request_status="PENDING"
    )

    db.add(leave_request)
    db.commit()
    db.refresh(leave_request)

    return leave_request


@router.get("/", response_model=list[LeaveRequestResponse])
def get_leave_requests(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER"))
):
    return db.query(LeaveRequest).order_by(
        LeaveRequest.applied_at.desc()
    ).all()


@router.put("/{leave_request_id}/approve",
            response_model=LeaveRequestResponse)
def approve_leave(
    leave_request_id: int,
    data: LeaveDecision,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR"))
):
    request = db.query(LeaveRequest).filter(
        LeaveRequest.leave_request_id == leave_request_id
    ).first()

    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")

    if request.request_status != "PENDING":
        raise HTTPException(status_code=400, detail="Only pending requests can be approved")

    request.request_status = "APPROVED"
    db.commit()
    db.refresh(request)

    return request


@router.put("/{leave_request_id}/reject",
            response_model=LeaveRequestResponse)
def reject_leave(
    leave_request_id: int,
    data: LeaveDecision,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR"))
):
    request = db.query(LeaveRequest).filter(
        LeaveRequest.leave_request_id == leave_request_id
    ).first()

    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")

    if request.request_status != "PENDING":
        raise HTTPException(status_code=400, detail="Only pending requests can be rejected")

    request.request_status = "REJECTED"
    db.commit()
    db.refresh(request)

    return request
