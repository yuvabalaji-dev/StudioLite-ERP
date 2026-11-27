
from app.models.organization import (
    Department,
    Designation,
    Role,
    Permission
)

from app.models.accounts import (
    User,
    UserRole,
    RolePermission,
    AuditLog
)

from app.models.employee import (
    Employee,
    Attendance,
    LeaveType,
    LeaveRequest,
    LeaveApproval,
    PerformanceReview
)

from app.models.projects import (
    Project,
    ProjectMember,
    ProjectMilestone,
    ResourceAllocation
)

from app.models.tasks import (
    Task,
    TaskComment,
    TaskStatusHistory,
    WorkLog,
    TaskApproval,
    TaskAttachment
)

from app.models.CRM import (
    Client,
    Lead,
    ClientContact,
    CommunicationHistory,
    Proposal,
    ProposalItem
)

from app.models.finance import (
    ProjectBudget,
    Invoice,
    InvoiceItem,
    Payment,
    Expense,
    SalaryRecord
)

from app.models.communication import (
    Announcement,
    AnnouncementRecipient,
    Notification,
    EmailLog,
    CompanySetting
)
