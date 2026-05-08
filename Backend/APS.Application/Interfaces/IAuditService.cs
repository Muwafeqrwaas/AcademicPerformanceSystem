namespace APS.Application.Interfaces;

public interface IAuditService
{
    Task WriteAsync(
        string? userId,
        string action,
        string entity,
        string entityId,
        string? oldValue,
        string? newValue,
        CancellationToken cancellationToken = default);
}
