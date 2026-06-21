from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from starlette import status

from app.core.errors import AppError


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    def handle_app_error(_: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "detail": {
                    "code": exc.code,
                    "message": exc.message,
                    "field": exc.field,
                }
            },
        )

    @app.exception_handler(RequestValidationError)
    def handle_validation_error(
        _: Request, exc: RequestValidationError
    ) -> JSONResponse:
        first_error = exc.errors()[0] if exc.errors() else {}
        location = first_error.get("loc", [])
        field = str(location[-1]) if location else None
        message = first_error.get("msg", "Request validation failed.")
        if message.startswith("Value error, "):
            message = message.removeprefix("Value error, ")

        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "detail": {
                    "code": "VALIDATION_ERROR",
                    "message": message,
                    "field": field,
                }
            },
        )

    @app.exception_handler(SQLAlchemyError)
    def handle_database_error(_: Request, exc: SQLAlchemyError) -> JSONResponse:
        is_connection_error = isinstance(exc, OperationalError)

        return JSONResponse(
            status_code=(
                status.HTTP_503_SERVICE_UNAVAILABLE
                if is_connection_error
                else status.HTTP_500_INTERNAL_SERVER_ERROR
            ),
            content={
                "detail": {
                    "code": (
                        "DATABASE_UNAVAILABLE"
                        if is_connection_error
                        else "DATABASE_ERROR"
                    ),
                    "message": (
                        "Database is unavailable. Start PostgreSQL and try again."
                        if is_connection_error
                        else "A database error occurred."
                    ),
                    "field": None,
                }
            },
        )
