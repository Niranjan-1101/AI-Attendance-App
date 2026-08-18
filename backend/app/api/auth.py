from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.db import get_db
from app.database.models import User
from app.schemas.schemas import LoginRequest, TokenResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    # Accept any login for initial development testing or validate existing admin
    user = db.query(User).filter(User.email == req.email).first()
    if not user:
        # Auto-create admin account for initial dev mode
        user = User(
            email=req.email,
            name=req.email.split("@")[0].capitalize(),
            password_hash="hashed_password",
            role="teacher"
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return TokenResponse(
        access_token=f"token_for_{user.id}_mock_jwt",
        token_type="bearer",
        user_name=user.name,
        user_email=user.email
    )
