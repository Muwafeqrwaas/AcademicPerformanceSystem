using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Domain.Enums;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class AnalyticsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public AnalyticsController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<AnalyticsSummaryDto>> Summary(CancellationToken cancellationToken)
    {
        var students = await _db.Students.AsNoTracking().Where(s => !s.IsArchived).CountAsync(cancellationToken);
        var courses = await _db.Courses.AsNoTracking().CountAsync(cancellationToken);
        var avgGpa = await _db.Students.AsNoTracking().Where(s => !s.IsArchived).Select(s => s.GPA).DefaultIfEmpty().AverageAsync(cancellationToken);
        var grades = await _db.Grades.AsNoTracking().Select(g => g.Score).ToListAsync(cancellationToken);
        var atRisk = await _db.RiskAssessments.AsNoTracking()
            .Where(r => r.RiskLevel == RiskLevel.AtRisk || r.RiskLevel == RiskLevel.HighRisk)
            .CountAsync(cancellationToken);

        return Ok(new AnalyticsSummaryDto
        {
            TotalStudents = students,
            TotalCourses = courses,
            AverageGpa = (double)avgGpa,
            GradeCount = grades.Count,
            AtRiskCount = atRisk,
            GradeDistribution = BuildBuckets(grades)
        });
    }

    private static Dictionary<string, int> BuildBuckets(IReadOnlyList<decimal> scores)
    {
        var buckets = new Dictionary<string, int>
        {
            ["0-49"] = 0,
            ["50-59"] = 0,
            ["60-69"] = 0,
            ["70-79"] = 0,
            ["80-100"] = 0
        };
        foreach (var s in scores)
        {
            var p = (double)s;
            if (p < 50) buckets["0-49"]++;
            else if (p < 60) buckets["50-59"]++;
            else if (p < 70) buckets["60-69"]++;
            else if (p < 80) buckets["70-79"]++;
            else buckets["80-100"]++;
        }
        return buckets;
    }
}

public class AnalyticsSummaryDto
{
    public int TotalStudents { get; set; }
    public int TotalCourses { get; set; }
    public double AverageGpa { get; set; }
    public int GradeCount { get; set; }
    public int AtRiskCount { get; set; }
    public Dictionary<string, int>? GradeDistribution { get; set; }
}
