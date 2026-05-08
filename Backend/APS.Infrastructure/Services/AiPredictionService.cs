using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using APS.Application.DTOs;
using APS.Application.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace APS.Infrastructure.Services;

public sealed class AiPredictionService : IAiPredictionService
{
    private const string ClientName = "AiService";
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<AiPredictionService> _logger;

    public AiPredictionService(IHttpClientFactory httpClientFactory, ILogger<AiPredictionService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    public async Task<StudentClusterPredictionResultDto> PredictClusterAsync(
        StudentClusterFeaturesDto input,
        CancellationToken cancellationToken = default)
    {
        var fallback = new StudentClusterPredictionResultDto
        {
            ClusterLabel = "Unknown",
            ClusterId = -1,
            Source = "fallback",
            Recommendations = new List<string>
            {
                "AI clustering service is unavailable. Start the Python service or check AiService:BaseUrl.",
            },
        };

        try
        {
            var client = _httpClientFactory.CreateClient(ClientName);
            using var response = await client.PostAsJsonAsync("predict", input, JsonOptions, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var body = await response.Content.ReadAsStringAsync(cancellationToken);
                _logger.LogWarning(
                    "AI service returned {Status}. Body: {Body}",
                    (int)response.StatusCode,
                    body.Length > 500 ? body[..500] : body);
                return fallback;
            }

            var dto = await response.Content.ReadFromJsonAsync<StudentClusterPredictionResultDto>(JsonOptions, cancellationToken);
            return dto ?? fallback;
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AI clustering HTTP call failed");
            return fallback;
        }
    }
}
