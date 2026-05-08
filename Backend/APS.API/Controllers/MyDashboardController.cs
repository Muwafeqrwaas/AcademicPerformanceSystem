using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Application.DTOs;
using APS.Domain.Entities;
using APS.Infrastructure.Data;
using APS.Infrastructure.Services;

namespace APS.API.Controllers;

/// <summary>Role-specific dashboards: student sees only their data; teacher sees their courses and students.</summary>
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class MyDashboardController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly IConfiguration _configuration;

    public MyDashboardController(ApplicationDbContext db, IConfiguration configuration)
    {
        _db = db;
        _configuration = configuration;
    }

    private (string Semester, int Year) CurrentTerm()
    {
        var sem = _configuration["Academic:CurrentSemester"] ?? "Fall 2024";
        var year = _configuration.GetValue("Academic:CurrentYear", DateTime.UtcNow.Year);
        return (sem, year);
    }

    [HttpGet("student")]
    [Authorize(Roles = "Student")]
    public async Task<ActionResult<StudentDashboardDto>> StudentDashboard(CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var student = await _db.Students.AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == userId && !s.IsArchived, cancellationToken);
        if (student == null)
            return NotFound(new { message = "No student profile linked to this account." });

        var (curSem, curYear) = CurrentTerm();

        var enrollments = await _db.Enrollments.AsNoTracking()
            .Where(e => e.StudentId == student.Id)
            .Include(e => e.Course)
            .OrderByDescending(e => e.Year).ThenByDescending(e => e.Semester)
            .ToListAsync(cancellationToken);

        async Task<EnrollmentCardDto> MapEnrollment(Enrollment e)
        {
            var pcts = await _db.Grades.AsNoTracking()
                .Where(g => g.StudentId == student.Id && g.CourseId == e.CourseId && g.MaxScore > 0)
                .Select(g => (double)(g.Score / g.MaxScore * 100m))
                .ToListAsync(cancellationToken);
            double? avgNullable = !pcts.Any() ? null : pcts.Average();

            return new EnrollmentCardDto
            {
                EnrollmentId = e.Id,
                CourseId = e.CourseId,
                CourseCode = e.Course?.Code ?? "",
                CourseName = e.Course?.Name ?? "",
                Semester = e.Semester,
                Year = e.Year,
                Status = e.Status,
                AveragePercentInCourse = avgNullable
            };
        }

        var currentCards = new List<EnrollmentCardDto>();
        var pastCards = new List<EnrollmentCardDto>();
        foreach (var e in enrollments)
        {
            var card = await MapEnrollment(e);
            var isCurrentTerm = e.Semester == curSem && e.Year == curYear;
            var isActive = string.Equals(e.Status, "Active", StringComparison.OrdinalIgnoreCase);
            if (isCurrentTerm && isActive) currentCards.Add(card);
            else pastCards.Add(card);
        }

        var gradeRows = await _db.Grades.AsNoTracking()
            .Where(g => g.StudentId == student.Id && g.MaxScore > 0)
            .Include(g => g.Course)
            .OrderBy(g => g.GradedAt)
            .ToListAsync(cancellationToken);

        var gradeTrend = gradeRows
            .GroupBy(g => g.GradedAt.ToString("yyyy-MM"))
            .OrderBy(g => g.Key)
            .Select(g => new ChartPointDto
            {
                Name = g.Key,
                Value = g.Average(x => (double)(x.Score / x.MaxScore * 100m))
            })
            .ToList();

        var performanceByCourse = gradeRows
            .GroupBy(g => new { g.Course!.Code, g.Course.Name })
            .Select(g => new ChartPointDto
            {
                Name = g.Key.Code + " " + g.Key.Name,
                Value = g.Average(x => (double)(x.Score / x.MaxScore * 100m))
            })
            .ToList();

        var recs = await _db.AIRecommendations.AsNoTracking()
            .Where(r => r.StudentId == student.Id)
            .OrderByDescending(r => r.CreatedAt)
            .Take(20)
            .Select(r => new AIRecommendationDto
            {
                Id = r.Id,
                StudentId = r.StudentId,
                Content = r.Content,
                Type = r.Type,
                CreatedAt = r.CreatedAt,
                IsRead = r.IsRead
            })
            .ToListAsync(cancellationToken);

        var overall = gradeRows.Count == 0
            ? 0
            : gradeRows.Average(g => (double)(g.Score / g.MaxScore * 100m));

        var strengths = gradeRows
            .GroupBy(g => g.Course!.Name)
            .Select(g => new { Name = g.Key, Avg = g.Average(x => (double)(x.Score / x.MaxScore * 100m)) })
            .Where(x => x.Avg >= 75)
            .Select(x => x.Name)
            .ToList();
        var weaknesses = gradeRows
            .GroupBy(g => g.Course!.Name)
            .Select(g => new { Name = g.Key, Avg = g.Average(x => (double)(x.Score / x.MaxScore * 100m)) })
            .Where(x => x.Avg < 60)
            .Select(x => x.Name)
            .ToList();

        return Ok(new StudentDashboardDto
        {
            StudentId = student.Id,
            DisplayName = $"{student.FirstName} {student.LastName}",
            Gpa = student.GPA,
            CurrentTermLabel = $"{curSem} {curYear}",
            CurrentEnrollments = currentCards,
            PastEnrollments = pastCards,
            GradeTrend = gradeTrend,
            PerformanceByCourse = performanceByCourse,
            Recommendations = recs,
            Strengths = strengths,
            Weaknesses = weaknesses,
            OverallAveragePercent = overall
        });
    }

    [HttpGet("teacher")]
    [Authorize(Roles = "Teacher")]
    public async Task<ActionResult<TeacherDashboardDto>> TeacherDashboard(CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var teacher = await _db.Teachers.AsNoTracking()
            .FirstOrDefaultAsync(t => t.UserId == userId, cancellationToken);
        if (teacher == null)
            return NotFound(new { message = "No teacher profile linked to this account." });

        var (curSem, curYear) = CurrentTerm();

        var myCourses = await _db.Courses.AsNoTracking()
            .Where(c => c.TeacherId == teacher.Id)
            .ToListAsync(cancellationToken);

        var courseIds = myCourses.Select(c => c.Id).ToHashSet();

        var enrollments = await _db.Enrollments.AsNoTracking()
            .Where(e => courseIds.Contains(e.CourseId))
            .Include(e => e.Student)
            .Include(e => e.Course)
            .ToListAsync(cancellationToken);

        bool IsEnrolledThisTerm(Enrollment e) => e.Semester == curSem && e.Year == curYear;

        bool CourseIsCurrent(Course c) => c.Semester == curSem && c.Year == curYear;

        var currentCourses = myCourses.Where(CourseIsCurrent).ToList();
        var pastCourses = myCourses.Where(c => !CourseIsCurrent(c)).ToList();

        async Task<CourseCardDto> MapCourse(Course c)
        {
            var enr = enrollments.Where(x => x.CourseId == c.Id).ToList();
            var gradeAvgs = await _db.Grades.AsNoTracking()
                .Where(g => g.CourseId == c.Id && g.MaxScore > 0)
                .Select(g => (double)(g.Score / g.MaxScore * 100m))
                .ToListAsync(cancellationToken);
            double? clsAvg = !gradeAvgs.Any() ? null : gradeAvgs.Average();
            return new CourseCardDto
            {
                CourseId = c.Id,
                Code = c.Code,
                Name = c.Name,
                Semester = c.Semester,
                Year = c.Year,
                EnrollmentCount = enr.Count,
                ClassAveragePercent = clsAvg
            };
        }

        var curCourseCards = new List<CourseCardDto>();
        foreach (var c in currentCourses) curCourseCards.Add(await MapCourse(c));
        var pastCourseCards = new List<CourseCardDto>();
        foreach (var c in pastCourses) pastCourseCards.Add(await MapCourse(c));

        TeacherStudentRowDto MapRow(Enrollment e) => new()
        {
            StudentId = e.StudentId,
            CourseId = e.CourseId,
            StudentName = e.Student != null ? $"{e.Student.FirstName} {e.Student.LastName}" : "",
            StudentNumber = e.Student?.StudentNumber ?? "",
            CourseCode = e.Course?.Code ?? "",
            CourseName = e.Course?.Name ?? "",
            Semester = e.Semester,
            Year = e.Year,
            Gpa = e.Student?.GPA ?? 0,
            EnrollmentStatus = e.Status
        };

        var stCur = enrollments.Where(e => IsEnrolledThisTerm(e)).Select(MapRow).DistinctBy(x => $"{x.StudentId}-{x.CourseId}").ToList();
        var stPast = enrollments.Where(e => !IsEnrolledThisTerm(e)).Select(MapRow).DistinctBy(x => $"{x.StudentId}-{x.CourseId}-{x.Semester}-{x.Year}").ToList();

        var myGrades = await _db.Grades.AsNoTracking()
            .Where(g => courseIds.Contains(g.CourseId) && g.MaxScore > 0)
            .ToListAsync(cancellationToken);

        var avgByCourse = myCourses.Select(c =>
        {
            var g = myGrades.Where(x => x.CourseId == c.Id).ToList();
            return new ChartPointDto
            {
                Name = c.Code,
                Value = g.Count == 0 ? 0 : g.Average(x => (double)(x.Score / x.MaxScore * 100m))
            };
        }).Where(x => x.Value > 0).ToList();

        var distBuckets = new Dictionary<string, int>
        {
            ["0-49"] = 0,
            ["50-59"] = 0,
            ["60-69"] = 0,
            ["70-79"] = 0,
            ["80-100"] = 0
        };
        foreach (var g in myGrades)
        {
            var p = (double)(g.Score / g.MaxScore * 100m);
            if (p < 50) distBuckets["0-49"]++;
            else if (p < 60) distBuckets["50-59"]++;
            else if (p < 70) distBuckets["60-69"]++;
            else if (p < 80) distBuckets["70-79"]++;
            else distBuckets["80-100"]++;
        }

        var gradeDist = distBuckets.Select(kv => new ChartPointDto { Name = kv.Key, Value = kv.Value }).ToList();

        var insights = new List<string>();
        foreach (var c in myCourses)
        {
            var g = myGrades.Where(x => x.CourseId == c.Id).ToList();
            if (g.Count == 0) continue;
            var avg = g.Average(x => (double)(x.Score / x.MaxScore * 100m));
            if (avg < 65)
                insights.Add($"Course {c.Code}: class average is {avg:F1}% — consider extra review sessions.");
            else if (avg >= 80)
                insights.Add($"Course {c.Code}: strong cohort performance ({avg:F1}% average).");
        }

        var atRisk = enrollments
            .Where(e => e.Student != null && e.Student.GPA > 0 && e.Student.GPA < (decimal)2.5 && IsEnrolledThisTerm(e))
            .Select(e => e.StudentId)
            .Distinct()
            .Count();
        if (atRisk > 0)
            insights.Add($"{atRisk} student(s) in your current classes have GPA below 2.5 — follow up recommended.");

        if (insights.Count == 0)
            insights.Add("Teaching load looks balanced. Keep using continuous assessment to track progress.");

        return Ok(new TeacherDashboardDto
        {
            TeacherId = teacher.Id,
            DisplayName = $"{teacher.FirstName} {teacher.LastName}",
            CurrentCourses = curCourseCards,
            PastCourses = pastCourseCards,
            StudentsCurrentTerm = stCur,
            StudentsPastTerms = stPast,
            AveragePercentByCourse = avgByCourse,
            GradeDistribution = gradeDist,
            TeachingInsights = insights
        });
    }
}
