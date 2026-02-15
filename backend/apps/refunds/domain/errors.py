class DomainError(Exception):
    """Base domain error."""


class InvalidStatusTransition(DomainError):
    pass


class IbanValidationUnavailable(DomainError):
    """External IBAN service failed/timeout -> map to HTTP 503."""


class InvalidIban(DomainError):
    """IBAN invalid -> map to HTTP 400."""
