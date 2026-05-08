namespace APS.Application.Interfaces;

public interface IGpaComputationService
{
    Task RecalculateForStudentAsync(string studentId, CancellationToken cancellationToken = default);
    Task RecalculateAllAsync(CancellationToken cancellationToken = default);
}
