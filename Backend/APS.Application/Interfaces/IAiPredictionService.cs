using APS.Application.DTOs;

namespace APS.Application.Interfaces;

/// <summary>Calls the Python FastAPI clustering microservice with graceful fallback.</summary>
public interface IAiPredictionService
{
    Task<StudentClusterPredictionResultDto> PredictClusterAsync(
        StudentClusterFeaturesDto input,
        CancellationToken cancellationToken = default);
}
