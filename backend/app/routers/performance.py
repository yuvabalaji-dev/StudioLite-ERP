
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.employee import Employee, PerformanceReview
from app.schemas.performance import (
    PerformanceReviewCreate,
    PerformanceReviewResponse
)
from app.core.rbac import require_roles


router = APIRouter(
    prefix="/api/performance",
    tags=["Performance Management"]
)


@router.post("/", response_model=PerformanceReviewResponse,
             status_code=status.HTTP_201_CREATED)
def create_review(
    data: PerformanceReviewCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER"))
):
    if data.review_period_end < data.review_period_start:
        raise HTTPException(
            status_code=400,
            detail="Review period end cannot be before start"
        )

    if not db.query(Employee).filter(
        Employee.employee_id == data.employee_id
    ).first():
        raise HTTPException(status_code=404, detail="Employee not found")

    if not db.query(Employee).filter(
        Employee.employee_id == data.reviewer_id
    ).first():
        raise HTTPException(status_code=404, detail="Reviewer not found")

    review = PerformanceReview(**data.model_dump())

    db.add(review)
    db.commit()
    db.refresh(review)

    return review


@router.get("/", response_model=list[PerformanceReviewResponse])
def get_reviews(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER"))
):
    return db.query(PerformanceReview).order_by(
        PerformanceReview.review_date.desc()
    ).all()


@router.get("/{employee_id}", response_model=list[PerformanceReviewResponse])
def get_employee_reviews(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER"))
):
    if not db.query(Employee).filter(
        Employee.employee_id == employee_id
    ).first():
        raise HTTPException(status_code=404, detail="Employee not found")

    return db.query(PerformanceReview).filter(
        PerformanceReview.employee_id == employee_id
    ).order_by(PerformanceReview.review_date.desc()).all()
