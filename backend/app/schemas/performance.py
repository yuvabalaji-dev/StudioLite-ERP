
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class PerformanceReviewCreate(BaseModel):
    employee_id: int
    reviewer_id: int
    review_period_start: date
    review_period_end: date
    rating: Decimal = Field(ge=1, le=5)
    strengths: str | None = None
    improvement_areas: str | None = None
    feedback: str | None = None
    review_date: date


class PerformanceReviewResponse(BaseModel):
    review_id: int
    employee_id: int
    reviewer_id: int
    review_period_start: date | None
    review_period_end: date | None
    rating: Decimal | None
    strengths: str | None
    improvement_areas: str | None
    feedback: str | None
    review_date: date | None

    model_config = {"from_attributes": True}
