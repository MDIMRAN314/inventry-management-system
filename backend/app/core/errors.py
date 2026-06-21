class AppError(Exception):
    def __init__(
        self,
        code: str,
        message: str,
        status_code: int,
        field: str | None = None,
    ) -> None:
        self.code = code
        self.message = message
        self.status_code = status_code
        self.field = field
        super().__init__(message)

