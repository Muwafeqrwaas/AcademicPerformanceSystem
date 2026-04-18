using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using APS.Application.Interfaces;

namespace APS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class PredictionController : ControllerBase
{
    private readonly IStudentPerformancePredictionService _prediction;

    public PredictionController(IStudentPerformancePredictionService prediction)
    {
        _prediction = prediction;
    }

    [HttpGet("metrics")]
    public ActionResult<StudentPerformanceMetricsDto?> GetMetrics()
    {
        return Ok(_prediction.Metrics);
    }

    [HttpPost("grade")]
    public ActionResult<GradePredictionResultDto> Predict([FromBody] StudentPerformanceFeaturesDto input)
    {
        if (!_prediction.IsModelReady)
            return StatusCode(503, new { message = "Model not ready" });
        return Ok(_prediction.Predict(input));
    }
}
