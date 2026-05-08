using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

[Authorize(Roles = "Admin,Teacher")]
[ApiController]
[Route("api/[controller]")]
public class ReportsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public ReportsController(ApplicationDbContext db) => _db = db;

    [HttpGet("students.csv")]
    public async Task<IActionResult> ExportStudents(CancellationToken cancellationToken)
    {
        var rows = await _db.Students.AsNoTracking()
            .Where(s => !s.IsArchived)
            .Include(s => s.Department)
            .OrderBy(s => s.LastName)
            .Select(s => new
            {
                s.StudentNumber,
                s.FirstName,
                s.LastName,
                s.Level,
                s.GPA,
                Department = s.Department != null ? s.Department.Name : ""
            })
            .ToListAsync(cancellationToken);

        var sb = new StringBuilder();
        sb.AppendLine("StudentNumber,FirstName,LastName,Level,GPA,Department");
        foreach (var r in rows)
            sb.AppendLine($"{Escape(r.StudentNumber)},{Escape(r.FirstName)},{Escape(r.LastName)},{r.Level},{r.GPA},{Escape(r.Department)}");

        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", "students-report.csv");
    }

    [HttpGet("grades.csv")]
    public async Task<IActionResult> ExportGrades(CancellationToken cancellationToken)
    {
        var rows = await _db.Grades.AsNoTracking()
            .Include(g => g.Student)
            .Include(g => g.Course)
            .OrderByDescending(g => g.GradedAt)
            .Select(g => new
            {
                g.Id,
                Student = g.Student!.FirstName + " " + g.Student.LastName,
                g.Student!.StudentNumber,
                Course = g.Course!.Code + " " + g.Course.Name,
                g.Score,
                g.MaxScore,
                g.GradedAt
            })
            .ToListAsync(cancellationToken);

        var sb = new StringBuilder();
        sb.AppendLine("GradeId,Student,StudentNumber,Course,Score,MaxScore,GradedAt");
        foreach (var r in rows)
            sb.AppendLine($"{r.Id},{Escape(r.Student)},{Escape(r.StudentNumber)},{Escape(r.Course)},{r.Score},{r.MaxScore},{r.GradedAt:O}");

        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", "grades-report.csv");
    }

    private static string Escape(string? s)
    {
        if (string.IsNullOrEmpty(s)) return "\"\"";
        if (s.Contains(',') || s.Contains('"'))
            return "\"" + s.Replace("\"", "\"\"") + "\"";
        return s;
    }
}
