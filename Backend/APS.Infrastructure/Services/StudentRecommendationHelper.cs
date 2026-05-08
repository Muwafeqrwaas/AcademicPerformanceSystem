using Microsoft.EntityFrameworkCore;
using APS.Domain.Entities;
using APS.Infrastructure.Data;

namespace APS.Infrastructure.Services;

public static class StudentRecommendationHelper
{
    public static async Task RegenerateForStudentAsync(
        ApplicationDbContext db,
        string studentId,
        CancellationToken cancellationToken = default)
    {
        var exists = await db.Students.AnyAsync(s => s.Id == studentId && !s.IsArchived, cancellationToken);
        if (!exists) return;

        var old = await db.AIRecommendations.Where(r => r.StudentId == studentId).ToListAsync(cancellationToken);
        db.AIRecommendations.RemoveRange(old);

        var grades = await db.Grades.AsNoTracking()
            .Where(g => g.StudentId == studentId && g.MaxScore > 0)
            .Include(g => g.Course)
            .ToListAsync(cancellationToken);

        var added = new List<AIRecommendation>();
        foreach (var g in grades)
        {
            var pct = g.Score / g.MaxScore;
            if (pct >= 0.6m) continue;
            var course = g.Course?.Name ?? "course";
            added.Add(new AIRecommendation
            {
                StudentId = studentId,
                Type = "StudyFocus",
                Content =
                    $"Prioritize review in {course}: recent performance is below 60%. Plan short daily sessions and revisit core topics.",
                CreatedAt = DateTime.UtcNow,
                IsRead = false
            });
            added.Add(new AIRecommendation
            {
                StudentId = studentId,
                Type = "Resource",
                Content =
                    $"Suggested resource for {course}: use official lecture notes, practice problem sets, and 15-minute recap quizzes before the next assessment.",
                CreatedAt = DateTime.UtcNow,
                IsRead = false
            });
        }

        if (added.Count == 0)
        {
            added.Add(new AIRecommendation
            {
                StudentId = studentId,
                Type = "General",
                Content =
                    "Performance is stable. Maintain current study habits and seek advanced problems to deepen understanding.",
                CreatedAt = DateTime.UtcNow,
                IsRead = false
            });
        }

        db.AIRecommendations.AddRange(added);
        await db.SaveChangesAsync(cancellationToken);
    }
}
