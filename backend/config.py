from pydantic_settings import BaseSettings
from pydantic import field_validator


class Settings(BaseSettings):
    azure_cv_endpoint: str
    azure_cv_key: str
    max_file_size_mb: int = 10
    allowed_origins: str = "http://localhost:5500,http://127.0.0.1:5500"

    @field_validator("azure_cv_endpoint")
    @classmethod
    def endpoint_must_end_with_slash(cls, v: str) -> str:
        return v if v.endswith("/") else v + "/"

    @property
    def allowed_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",")]

    @property
    def max_file_size_bytes(self) -> int:
        return self.max_file_size_mb * 1024 * 1024

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
