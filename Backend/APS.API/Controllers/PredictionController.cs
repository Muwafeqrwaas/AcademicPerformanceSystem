using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Application.DTOs;
using APS.Application.Interfaces;
using APS.Application.Mapping;
using APS.Domain.Enums;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class PredictionController : ControllerBase
{
    private readonly IStudentPerformancePredictionService _prediction;
    private readonly IAiPredictionService _aiClustering;
    private readonly ApplicationDbContext _db;

    public PredictionController(
        IStudentPerformancePredictionService prediction,
        IAiPredictionService aiClustering,
        ApplicationDbContext db)
    {
        _prediction = prediction;
        _aiClustering = aiClustering;
        _db = db;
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

    /// <summary>Same as <c>grade</c> but loads features from the logged-in student's saved UCI survey.</summary>
    [HttpPost("grade-from-my-survey")]
    [Authorize(Roles = nameof(UserRole.Student))]
    public async Task<ActionResult<GradePredictionResultDto>> PredictFromMySurvey(CancellationToken cancellationToken)
    {
        if (!_prediction.IsModelReady)
            return StatusCode(503, new { message = "Model not ready" });

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var student = await _db.Students.AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == userId && !s.IsArchived, cancellationToken);
        if (student == null) return NotFound(new { message = "No student profile." });

        var profile = await _db.StudentSocioAcademicProfiles.AsNoTracking()
            .FirstOrDefaultAsync(p => p.StudentId == student.Id, cancellationToken);
        if (profile == null)
            return NotFound(new { message = "No socio-academic survey on file." });

        return Ok(_prediction.Predict(profile.ToFeaturesDto()));
    }

    /// <summary>Python FastAPI: Fuzzy C-Means + K-Means segmentation (falls back if service is down).</summary>
    [HttpPost("cluster")]
    public async Task<ActionResult<StudentClusterPredictionResultDto>> PredictCluster(
        [FromBody] StudentClusterFeaturesDto input,
        CancellationToken cancellationToken)
    {
        var result = await _aiClustering.PredictClusterAsync(input, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Loads the saved survey, predicts G3 with ML.NET when available, then runs the 11-step clustering pipeline.
    /// </summary>
    [HttpPost("cluster-from-my-survey")]
    [Authorize(Roles = nameof(UserRole.Student))]
    public async Task<ActionResult<StudentClusterPredictionResultDto>> PredictClusterFromMySurvey(
        CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var student = await _db.Students.AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == userId && !s.IsArchived, cancellationToken);
        if (student == null) return NotFound(new { message = "No student profile." });

        var profile = await _db.StudentSocioAcademicProfiles.AsNoTracking()
            .FirstOrDefaultAsync(p => p.StudentId == student.Id, cancellationToken);
        if (profile == null)
            return NotFound(new { message = "No socio-academic survey on file." });

        var features = profile.ToFeaturesDto();
        var g3 = features.G2;
        if (_prediction.IsModelReady)
            g3 = _prediction.Predict(features).PredictedFinalGradeG3;

        var input = ClusteringSurveyMapper.ToClusterFeaturesDto(features, g3);
        var result = await _aiClustering.PredictClusterAsync(input, cancellationToken);
        return Ok(result);
    }
}
