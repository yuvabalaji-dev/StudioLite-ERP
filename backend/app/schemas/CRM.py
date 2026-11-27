
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field, EmailStr


# -------------------------
# Client Schemas
# -------------------------

class ClientCreate(BaseModel):
    client_code: str = Field(min_length=2, max_length=50)
    company_name: str = Field(min_length=2, max_length=150)
    industry: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    website: str | None = None
    address: str | None = None
    client_status: str = "ACTIVE"


class ClientResponse(BaseModel):
    client_id: int
    client_code: str
    company_name: str
    industry: str | None
    email: str | None
    phone: str | None
    website: str | None
    address: str | None
    client_status: str | None
    created_at: datetime | None

    model_config = {"from_attributes": True}


# -------------------------
# Lead Schemas
# -------------------------

class LeadCreate(BaseModel):
    lead_name: str = Field(min_length=2, max_length=150)
    company_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    source: str | None = None
    assigned_to: int | None = None
    estimated_value: Decimal | None = Field(default=None, ge=0)


class LeadResponse(BaseModel):
    lead_id: int
    lead_name: str
    company_name: str | None
    email: str | None
    phone: str | None
    source: str | None
    assigned_to: int | None
    lead_status: str | None
    estimated_value: Decimal | None
    converted_client_id: int | None

    model_config = {"from_attributes": True}


# -------------------------
# Client Contact Schemas
# -------------------------

class ClientContactCreate(BaseModel):
    contact_name: str = Field(min_length=2, max_length=150)
    designation: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    is_primary: bool = False


class ClientContactResponse(BaseModel):
    contact_id: int
    client_id: int
    contact_name: str
    designation: str | None
    email: str | None
    phone: str | None
    is_primary: bool | None

    model_config = {"from_attributes": True}


# -------------------------
# Communication History
# -------------------------

class CommunicationCreate(BaseModel):
    contact_id: int | None = None
    employee_id: int
    communication_type: str
    subject: str | None = None
    communication_notes: str | None = None
    communication_date: datetime


class CommunicationResponse(BaseModel):
    communication_id: int
    client_id: int
    contact_id: int | None
    employee_id: int
    communication_type: str | None
    subject: str | None
    communication_notes: str | None
    communication_date: datetime | None

    model_config = {"from_attributes": True}


# -------------------------
# Proposal Schemas
# -------------------------

class ProposalCreate(BaseModel):
    proposal_code: str = Field(min_length=2, max_length=50)
    client_id: int
    project_id: int | None = None
    created_by: int
    proposal_title: str = Field(min_length=2, max_length=200)
    description: str | None = None
    valid_until: date | None = None


class ProposalResponse(BaseModel):
    proposal_id: int
    proposal_code: str
    client_id: int
    project_id: int | None
    created_by: int
    proposal_title: str
    description: str | None
    total_amount: Decimal | None
    valid_until: date | None
    proposal_status: str | None

    model_config = {"from_attributes": True}


# -------------------------
# Proposal Item Schemas
# -------------------------

class ProposalItemCreate(BaseModel):
    item_description: str
    quantity: Decimal = Field(gt=0)
    unit_price: Decimal = Field(ge=0)


class ProposalItemResponse(BaseModel):
    proposal_item_id: int
    proposal_id: int
    item_description: str
    quantity: Decimal
    unit_price: Decimal
    subtotal: Decimal

    model_config = {"from_attributes": True}
