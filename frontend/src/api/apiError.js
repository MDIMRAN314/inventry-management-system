export function getApiError(error) {
  const detail = error?.data?.detail;

  if (detail?.message) {
    return detail;
  }

  if (typeof detail === "string") {
    return {
      code: "API_ERROR",
      message: detail,
      field: null,
    };
  }

  if (error?.error) {
    return {
      code: "NETWORK_ERROR",
      message: error.error,
      field: null,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: "Something went wrong. Please try again.",
    field: null,
  };
}

export function applyFieldError(error, setError) {
  const apiError = getApiError(error);

  if (apiError.field) {
    setError(apiError.field, {
      type: "server",
      message: apiError.message,
    });
    return null;
  }

  return apiError.message;
}
