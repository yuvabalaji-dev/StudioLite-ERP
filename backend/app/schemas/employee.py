
from datetime import date, datetime
from pydantic import BaseModel, Field, EmailStr


class EmployeeCreate(BaseModel):
    first_name: str = Field(min_length=2, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: str | None = None
    department_id: int | None = None
    designation_id: int | None = None
    date_of_joining: date
    employment_status: str = "ACTIVE"


class EmployeeResponse(BaseModel):
    employee_id: int
    first_name: str
    last_name: str
    email: EmailStr
    phone: str | None
    department_id: int | None
    designation_id: int | None
    date_of_joining: date
    employment_status: str

    model_config = {"from_attributes": True}
