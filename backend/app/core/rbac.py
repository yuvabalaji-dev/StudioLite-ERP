
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import get_current_user
from app.models.accounts import UserRole
from app.models.organization import Role


def require_roles(*allowed_roles: str):

    permitted_roles = {
        role.strip().upper()
        for role in allowed_roles
        if role and role.strip()
    }

    def role_checker(
        current_user=Depends(get_current_user),
        db: Session = Depends(get_db)
    ):
        user_roles = (
            db.query(Role.role_name)
            .join(
                UserRole,
                UserRole.role_id == Role.role_id
            )
            .filter(
                UserRole.user_id == current_user.user_id
            )
            .all()
        )

        assigned_roles = {
            (role[0] or "").strip().upper()
            for role in user_roles
        }

        if not assigned_roles.intersection(permitted_roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource"
            )

        return current_user

    return role_checker
