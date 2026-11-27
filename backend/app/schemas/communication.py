
from datetime import datetime
from pydantic import BaseModel, Field


# ANNOUNCEMENTS

class AnnouncementCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    content: str
    created_by: int | None = None
    publish_at: datetime | None = None
    expires_at: datetime | None = None


class AnnouncementResponse(BaseModel):
    announcement_id: int
    title: str
    content: str
    created_by: int
    publish_at: datetime | None
    expires_at: datetime | None
    status: str | None
    created_at: datetime | None

    model_config = {"from_attributes": True}


# ANNOUNCEMENT RECIPIENTS

class AnnouncementRecipientCreate(BaseModel):
    user_id: int


class AnnouncementRecipientResponse(BaseModel):
    recipient_id: int
    announcement_id: int
    user_id: int
    is_read: bool | None
    read_at: datetime | None

    model_config = {"from_attributes": True}


# NOTIFICATIONS

class NotificationCreate(BaseModel):
    user_id: int
    title: str = Field(min_length=2, max_length=200)
    message: str | None = None
    notification_type: str | None = None
    related_module: str | None = None
    related_record_id: int | None = None


class NotificationResponse(BaseModel):
    notification_id: int
    user_id: int
    title: str
    message: str | None
    notification_type: str | None
    related_module: str | None
    related_record_id: int | None
    is_read: bool | None
    read_at: datetime | None
    created_at: datetime | None

    model_config = {"from_attributes": True}


# EMAIL LOGS

class EmailLogCreate(BaseModel):
    user_id: int | None = None
    recipient_email: str = Field(max_length=150)
    subject: str | None = None
    email_type: str | None = None
    delivery_status: str = "PENDING"
    error_message: str | None = None


class EmailLogResponse(BaseModel):
    email_log_id: int
    user_id: int | None
    recipient_email: str
    subject: str | None
    email_type: str | None
    delivery_status: str | None
    error_message: str | None
    sent_at: datetime | None
    created_at: datetime | None

    model_config = {"from_attributes": True}


# COMPANY SETTINGS

class CompanySettingCreate(BaseModel):
    setting_key: str = Field(min_length=1, max_length=150)
    setting_value: str | None = None
    setting_group: str | None = None
    updated_by: int | None = None


class CompanySettingResponse(BaseModel):
    setting_id: int
    setting_key: str
    setting_value: str | None
    setting_group: str | None
    updated_by: int | None
    updated_at: datetime | None

    model_config = {"from_attributes": True}


class CompanySettingUpdate(BaseModel):
    setting_value: str | None = None
    setting_group: str | None = None
    updated_by: int | None = None
