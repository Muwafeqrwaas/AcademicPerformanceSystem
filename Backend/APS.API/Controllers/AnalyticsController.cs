using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Application.DTOs;
using APS.Application.Interfaces;
using APS.Domain.Entities;
using APS.Domain.Enums;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class AnalyticsController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly IGpaComputationService _gpa;

    public AnalyticsController(ApplicationDbContext db, IGpaComputationService gpa)
    {
        _db = db;
        _gpa = gpa;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<AnalyticsSummaryDto>> Summary(CancellationToken cancellationToken)
    {
        return Ok(await BuildSummaryAsync(cancellationToken));
    }

    [HttpGet("dashboard")]
    public async Task<ActionResult<DashboardAnalyticsDto>> Dashboard(CancellationToken cancellationToken)
    {
        var summary = await BuildSummaryAsync(cancellationToken);

        var gradesTracked = await _db.Grades
            .AsNoTracking()
            .Select(g => new { g.Score, g.MaxScore, g.GradedAt })
            .ToListAsync(cancellationToken);

        var gradeTrend = gradesTracked
            .GroupBy(g => new DateTime(g.GradedAt.Year, g.GradedAt.Month, 1))
            .OrderBy(g => g.Key)
            .Select(g => new ChartPointDto
            {
                Name = g.Key.ToString("yyyy-MM"),
                Value = g.Average(x => x.MaxScore > 0 ? (double)(x.Score / x.MaxScore * 100m) : 0)
            })
            .ToList();

        var enrollmentsPerCourse = await _db.Enrollments
            .AsNoTracking()
            .Include(e => e.Course)
            .GroupBy(e => e.Course!.Name)
            .Select(g => new ChartPointDto { Name = g.Key, Value = g.Count() })
            .ToListAsync(cancellationToken);

        var gpaBuckets = new (string Name, double Min, double Max)[]
        {
            ("0-1.99", 0, 1.99),
            ("2-2.99", 2, 2.99),
            ("3-3.49", 3, 3.49),
            ("3.5-4", 3.5, 4.01)
        };
        var gpas = await _db.Students.AsNoTracking()
            .Where(s => !s.IsArchived)
            .Select(s => (double)s.GPA)
            .ToListAsync(cancellationToken);

        var gpaDistribution = gpaBuckets
            .Select(b => new ChartPointDto
            {
                Name = b.Name,
                Value = gpas.Count(g => g >= b.Min && g <= b.Max)
            })
            .ToList();

        var classification = new (string Name, Func<double, bool> Match)[]
        {
            ("Excellent", g => g >= 3.5),
            ("Good", g => g >= 3.0 && g < 3.5),
            ("Satisfactory", g => g >= 2.5 && g < 3.0),
            ("At watch", g => g < 2.5)
        };
        var studentClassification = classification
            .Select(c => new ChartPointDto
            {
                Name = c.Name,
                Value = gpas.Count(g => c.Match(g))
            })
            .ToList();

        var examGradeRows = await _db.Grades
            .AsNoTracking()
            .Where(g => g.ExamId != null)
            .Select(g => new
            {
                g.Score,
                g.MaxScore,
                ExamTitle = g.Exam!.Title,
                CourseName = g.Exam.Course!.Name
            })
            .ToListAsync(cancellationToken);

        var examDifficulty = examGradeRows
            .GroupBy(x => new { x.ExamTitle, x.CourseName })
            .Select(g => new ExamDifficultyItemDto
            {
                ExamTitle = g.Key.ExamTitle,
                CourseName = g.Key.CourseName,
                AveragePercent = g.Average(x => x.MaxScore > 0 ? (double)(x.Score / x.MaxScore * 100m) : 0),
                Attempts = g.Count()
            })
            .ToList();

        var levelPerformance = await _db.Students
            .AsNoTracking()
            .Where(s => !s.IsArchived)
            .GroupBy(s => s.Level)
            .OrderBy(g => g.Key)
            .Select(g => new ChartPointDto
            {
                Name = "Level " + g.Key,
                Value = g.Average(s => (double)s.GPA)
            })
            .ToListAsync(cancellationToken);

        var passRate = gradesTracked.Count == 0
            ? 0
            : gradesTracked.Count(g => g.MaxScore > 0 && g.Score / g.MaxScore >= 0.6m) * 100.0 / gradesTracked.Count;

        var totalEnrollments = await _db.Enrollments.AsNoTracking().CountAsync(cancellationToken);
        var totalTeachers = await _db.Teachers.AsNoTracking().CountAsync(cancellationToken);
        var totalExams = await _db.Exams.AsNoTracking().CountAsync(cancellationToken);

        return Ok(new DashboardAnalyticsDto
        {
            Summary = summary,
            GradeTrend = gradeTrend,
            EnrollmentsPerCourse = enrollmentsPerCourse,
            GpaDistribution = gpaDistribution,
            StudentClassification = studentClassification,
            ExamDifficulty = examDifficulty,
            LevelPerformance = levelPerformance,
            PassRate = passRate,
            TotalEnrollments = totalEnrollments,
            TotalTeachers = totalTeachers,
            TotalExams = totalExams
        });
    }

    /// <summary>Recompute GPA for all students and refresh at-risk assessments from recent grades.</summary>
    [HttpPost("refresh-metrics")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> RefreshMetrics(CancellationToken cancellationToken)
    {
        await _gpa.RecalculateAllAsync(cancellationToken);

        var students = await _db.Students.AsNoTracking()
            .Where(s => !s.IsArchived)
            .Select(s => new { s.Id, s.GPA })
            .ToListAsync(cancellationToken);

        foreach (var s in students)
        {
            var gradePcts = await _db.Grades.AsNoTracking()
                .Where(g => g.StudentId == s.Id && g.MaxScore > 0)
                .Select(g => g.Score / g.MaxScore * 100m)
                .ToListAsync(cancellationToken);
            var avgPct = gradePcts.Count == 0 ? 0 : gradePcts.Average();

            RiskLevel level = RiskLevel.Safe;
            var factors = new List<string>();
            if ((double)s.GPA < 2.0 && s.GPA > 0) { level = RiskLevel.HighRisk; factors.Add("GPA below 2.0"); }
            else if ((double)avgPct < 60 && avgPct > 0) { level = level == RiskLevel.HighRisk ? level : RiskLevel.AtRisk; factors.Add("Average below 60%"); }
            else if ((double)s.GPA < 2.5 && s.GPA > 0) { level = level == RiskLevel.HighRisk ? level : RiskLevel.AtRisk; factors.Add("GPA below 2.5"); }

            var existing = await _db.RiskAssessments.Where(r => r.StudentId == s.Id).ToListAsync(cancellationToken);
            _db.RiskAssessments.RemoveRange(existing);

            if (level != RiskLevel.Safe)
            {
                _db.RiskAssessments.Add(new RiskAssessment
                {
                    StudentId = s.Id,
                    RiskLevel = level,
                    Factors = factors.Count == 0 ? "Auto assessment" : string.Join("; ", factors),
                    AssessedAt = DateTime.UtcNow
                });
            }
        }

        await _db.SaveChangesAsync(cancellationToken);
        return Ok(new { message = "Metrics refreshed." });
    }

    private async Task<AnalyticsSummaryDto> BuildSummaryAsync(CancellationToken cancellationToken)
    {
        var students = await _db.Students.AsNoTracking().CountAsync(s => !s.IsArchived, cancellationToken);
        var courses = await _db.Courses.AsNoTracking().CountAsync(cancellationToken);
        var avgGpa = await _db.Students.AsNoTracking()
            .Where(s => !s.IsArchived)
            .Select(s => s.GPA)
            .DefaultIfEmpty()
            .AverageAsync(cancellationToken);
        var grades = await _db.Grades.AsNoTracking().Select(g => g.Score).ToListAsync(cancellationToken);
        var atRisk = await _db.RiskAssessments.AsNoTracking()
            .Where(r => r.RiskLevel == RiskLevel.AtRisk || r.RiskLevel == RiskLevel.HighRisk)
            .CountAsync(cancellationToken);

        return new AnalyticsSummaryDto
        {
            TotalStudents = students,
            TotalCourses = courses,
            AverageGpa = (double)avgGpa,
            GradeCount = grades.Count,
            AtRiskCount = atRisk,
            GradeDistribution = BuildBuckets(grades)
        };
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
