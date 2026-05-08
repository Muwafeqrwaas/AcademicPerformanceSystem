using Microsoft.EntityFrameworkCore;
using APS.Application.Interfaces;
using APS.Domain.Entities;
using APS.Infrastructure.Data;

namespace APS.Infrastructure.Services;

public class GpaComputationService : IGpaComputationService
{
    private readonly ApplicationDbContext _db;

    public GpaComputationService(ApplicationDbContext db) => _db = db;

    public async Task RecalculateForStudentAsync(string studentId, CancellationToken cancellationToken = default)
    {
        var student = await _db.Students.FirstOrDefaultAsync(s => s.Id == studentId, cancellationToken);
        if (student == null || student.IsArchived) return;

        var grades = await _db.Grades
            .Include(g => g.Course)
            .Where(g => g.StudentId == studentId)
            .ToListAsync(cancellationToken);

        if (grades.Count == 0)
        {
            student.GPA = 0;
            await _db.SaveChangesAsync(cancellationToken);
            return;
        }

        static decimal ToPoints(decimal score, decimal max) =>
            max <= 0 ? 0 : Math.Clamp(score / max * 4m, 0m, 4m);

        decimal weighted = 0;
        var creditSum = 0;
        foreach (var g in grades)
        {
            var pts = ToPoints(g.Score, g.MaxScore);
            var credits = g.Course?.Credits ?? 1;
            weighted += pts * credits;
            creditSum += credits;
        }

        student.GPA = creditSum > 0 ? Math.Round(weighted / creditSum, 2) : 0;

        var terms = await _db.Enrollments
            .Where(e => e.StudentId == studentId)
            .Select(e => new { e.Semester, e.Year })
            .Distinct()
            .ToListAsync(cancellationToken);

        foreach (var term in terms)
        {
            var courseIds = await _db.Enrollments
                .Where(e => e.StudentId == studentId && e.Semester == term.Semester && e.Year == term.Year)
                .Select(e => e.CourseId)
                .ToListAsync(cancellationToken);

            var termGrades = grades.Where(g => courseIds.Contains(g.CourseId)).ToList();
            if (termGrades.Count == 0) continue;

            weighted = 0;
            creditSum = 0;
            foreach (var g in termGrades)
            {
                var pts = ToPoints(g.Score, g.MaxScore);
                var credits = g.Course?.Credits ?? 1;
                weighted += pts * credits;
                creditSum += credits;
            }

            var termGpa = creditSum > 0 ? Math.Round(weighted / creditSum, 2) : 0;

            var row = await _db.GPA_Records
                .FirstOrDefaultAsync(
                    r => r.StudentId == studentId && r.Semester == term.Semester && r.Year == term.Year,
                    cancellationToken);

            if (row == null)
            {
                _db.GPA_Records.Add(new GPA_Record
                {
                    StudentId = studentId,
                    Semester = term.Semester,
                    Year = term.Year,
                    GPA = termGpa,
                    CGPA = student.GPA
                });
            }
            else
            {
                row.GPA = termGpa;
                row.CGPA = student.GPA;
            }
        }

        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task RecalculateAllAsync(CancellationToken cancellationToken = default)
    {
        var ids = await _db.Students.Where(s => !s.IsArchived).Select(s => s.Id).ToListAsync(cancellationToken);
        foreach (var id in ids)
            await RecalculateForStudentAsync(id, cancellationToken);
    }
}
