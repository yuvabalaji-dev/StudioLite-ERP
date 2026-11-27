
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.communication import (
    Announcement,
    AnnouncementRecipient,
    Notification,
    EmailLog,
    CompanySetting
)
from app.models.accounts import User
from app.schemas.communication import (
    AnnouncementCreate,
    AnnouncementResponse,
    AnnouncementRecipientCreate,
    AnnouncementRecipientResponse,
    NotificationCreate,
    NotificationResponse,
    EmailLogCreate,
    EmailLogResponse,
    CompanySettingCreate,
    CompanySettingResponse,
    CompanySettingUpdate
)
from app.core.dependencies import get_current_user
from app.core.rbac import require_roles

router = APIRouter(prefix="/api/communication", tags=["Communication & Notifications"])


# ANNOUNCEMENTS

@router.post("/announcements", response_model=AnnouncementResponse, status_code=201)
def create_announcement(
    data: AnnouncementCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN", "HR"))
):
    if data.expires_at and data.publish_at and data.expires_at <= data.publish_at:
        raise HTTPException(status_code=400, detail="Expiry must be after publish time")

    announcement = Announcement(
        title=data.title,
        content=data.content,
        created_by=current_user.user_id,
        publish_at=data.publish_at,
        expires_at=data.expires_at,
        status="DRAFT"
    )

    db.add(announcement)
    db.commit()
    db.refresh(announcement)
    return announcement


@router.get("/announcements", response_model=list[AnnouncementResponse])
def get_announcements(db: Session = Depends(get_db)):
    return db.query(Announcement).order_by(
        Announcement.created_at.desc()
    ).all()


@router.put("/announcements/{announcement_id}/publish", response_model=AnnouncementResponse)
def publish_announcement(
    announcement_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN", "HR"))
):
    announcement = db.query(Announcement).filter(
        Announcement.announcement_id == announcement_id
    ).first()

    if not announcement:
        raise HTTPException(status_code=404, detail="Announcement not found")

    announcement.status = "PUBLISHED"
    if not announcement.publish_at:
        announcement.publish_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(announcement)
    return announcement


# ANNOUNCEMENT RECIPIENTS

@router.post(
    "/announcements/{announcement_id}/recipients",
    response_model=AnnouncementRecipientResponse,
    status_code=201
)
def add_announcement_recipient(
    announcement_id: int,
    data: AnnouncementRecipientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN", "HR"))
):
    announcement = db.query(Announcement).filter(
        Announcement.announcement_id == announcement_id
    ).first()

    if not announcement:
        raise HTTPException(status_code=404, detail="Announcement not found")

    user = db.query(User).filter(User.user_id == data.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    existing = db.query(AnnouncementRecipient).filter(
        AnnouncementRecipient.announcement_id == announcement_id,
        AnnouncementRecipient.user_id == data.user_id
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Recipient already added")

    recipient = AnnouncementRecipient(
        announcement_id=announcement_id,
        user_id=data.user_id
    )

    db.add(recipient)
    db.commit()
    db.refresh(recipient)
    return recipient


@router.get(
    "/announcements/{announcement_id}/recipients",
    response_model=list[AnnouncementRecipientResponse]
)
def get_announcement_recipients(
    announcement_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN", "HR"))
):
    return db.query(AnnouncementRecipient).filter(
        AnnouncementRecipient.announcement_id == announcement_id
    ).all()


# NOTIFICATIONS

@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def create_notification(
    data: NotificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER"))
):
    user = db.query(User).filter(User.user_id == data.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    notification = Notification(
        user_id=data.user_id,
        title=data.title,
        message=data.message,
        notification_type=data.notification_type,
        related_module=data.related_module,
        related_record_id=data.related_record_id
    )

    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification


@router.get("/notifications", response_model=list[NotificationResponse])
def get_my_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Notification).filter(
        Notification.user_id == current_user.user_id
    ).order_by(Notification.created_at.desc()).all()


@router.put("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notification = db.query(Notification).filter(
        Notification.notification_id == notification_id,
        Notification.user_id == current_user.user_id
    ).first()

    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    notification.is_read = True
    notification.read_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(notification)
    return notification


# EMAIL LOGS

@router.post("/email-logs", response_model=EmailLogResponse, status_code=201)
def create_email_log(
    data: EmailLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN", "HR"))
):
    email_log = EmailLog(**data.model_dump())

    db.add(email_log)
    db.commit()
    db.refresh(email_log)
    return email_log


@router.get("/email-logs", response_model=list[EmailLogResponse])
def get_email_logs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN", "HR"))
):
    return db.query(EmailLog).order_by(
        EmailLog.created_at.desc()
    ).all()


# COMPANY SETTINGS

@router.post("/settings", response_model=CompanySettingResponse, status_code=201)
def create_company_setting(
    data: CompanySettingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN"))
):
    existing = db.query(CompanySetting).filter(
        CompanySetting.setting_key == data.setting_key
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Setting key already exists")

    setting_data = data.model_dump()
    setting_data["updated_by"] = current_user.user_id

    setting = CompanySetting(**setting_data)

    db.add(setting)
    db.commit()
    db.refresh(setting)
    return setting


@router.get("/settings", response_model=list[CompanySettingResponse])
def get_company_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN"))
):
    return db.query(CompanySetting).all()


@router.put("/settings/{setting_id}", response_model=CompanySettingResponse)
def update_company_setting(
    setting_id: int,
    data: CompanySettingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ADMIN"))
):
    setting = db.query(CompanySetting).filter(
        CompanySetting.setting_id == setting_id
    ).first()

    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(setting, key, value)

    setting.updated_by = current_user.user_id

    db.commit()
    db.refresh(setting)
    return setting
