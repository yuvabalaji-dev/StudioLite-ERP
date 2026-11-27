
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DB_HOST: str = "localhost"
    DB_PORT: int = Field(default=3306, ge=1, le=65535)
    DB_USER: str = "root"
    DB_PASSWORD: str
    DB_NAME: str = "studio_lite_erp"

    SECRET_KEY: str = Field(min_length=32)

    @field_validator("SECRET_KEY")
    @classmethod
    def validate_secret_key(cls, value: str) -> str:
        if value.lower() in {
            "secret",
            "changeme",
            "your-secret-key",
            "change-this-secret"
        }:
            raise ValueError("Use a secure, randomly generated SECRET_KEY")

        return value

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()
