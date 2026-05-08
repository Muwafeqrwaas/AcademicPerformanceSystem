using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Application.DTOs;
using APS.Application.Interfaces;
using APS.Domain.Entities;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

[Authorize(Roles = "Admin,Teacher")]
[ApiController]
[Route("api/[controller]")]
public class GradesController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly IGpaComputationService _gpa;
    private readonly IAuditService _audit;

    public GradesController(ApplicationDbContext db, IGpaComputationService gpa, IAuditService audit)
    {
        _db = db;
        _gpa = gpa;
        _audit = audit;
    }

    [HttpGet]
    public async Task<ActionResult<List<GradeDto>>> GetAll(CancellationToken cancellationToken)
    {
        var list = await _db.Grades.AsNoTracking()
            .Include(g => g.Student)
            .Include(g => g.Course)
            .Include(g => g.Exam)
            .OrderByDescending(g => g.GradedAt)
            .Select(g => new GradeDto
            {
                Id = g.Id,
                StudentId = g.StudentId,
                StudentName = g.Student!.FirstName + " " + g.Student.LastName,
                CourseId = g.CourseId,
                CourseCode = g.Course!.Code,
                CourseName = g.Course.Name,
                ExamId = g.ExamId,
                ExamTitle = g.Exam != null ? g.Exam.Title : null,
                Score = g.Score,
                MaxScore = g.MaxScore,
                GradedAt = g.GradedAt,
                GradedBy = g.GradedBy
            })
            .ToListAsync(cancellationToken);
        return Ok(list);
    }

    [HttpPost]
    public async Task<ActionResult<GradeDto>> Create([FromBody] CreateGradeDto dto, CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var grade = new Grade
        {
            StudentId = dto.StudentId,
            CourseId = dto.CourseId,
            ExamId = dto.ExamId,
            Score = dto.Score,
            MaxScore = dto.MaxScore <= 0 ? 100 : dto.MaxScore,
            GradedAt = DateTime.UtcNow,
            GradedBy = userId
        };
        _db.Grades.Add(grade);
        await _db.SaveChangesAsync(cancellationToken);

        await _gpa.RecalculateForStudentAsync(dto.StudentId, cancellationToken);
        await _audit.WriteAsync(userId, "Create", "Grade", grade.Id.ToString(), null,
            JsonSerializer.Serialize(dto), cancellationToken);

        var student = await _db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.Id == dto.StudentId, cancellationToken);
        if (student != null)
        {
            var course = await _db.Courses.AsNoTracking().FirstOrDefaultAsync(c => c.Id == dto.CourseId, cancellationToken);
            _db.Notifications.Add(new Notification
            {
                UserId = student.UserId,
                Title = "Grade update",
                Message = $"A new grade was recorded for {course?.Code ?? "course"} ({dto.Score}/{grade.MaxScore}).",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            });
            await _db.SaveChangesAsync(cancellationToken);
        }

        return StatusCode(StatusCodes.Status201Created, await ProjectGrade(grade.Id, cancellationToken));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateGradeDto dto, CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var grade = await _db.Grades.FirstOrDefaultAsync(g => g.Id == id, cancellationToken);
        if (grade == null) return NotFound();

        var old = JsonSerializer.Serialize(new { grade.Score, grade.MaxScore });
        grade.Score = dto.Score;
        grade.MaxScore = dto.MaxScore <= 0 ? 100 : dto.MaxScore;
        grade.GradedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);

        await _gpa.RecalculateForStudentAsync(grade.StudentId, cancellationToken);
        await _audit.WriteAsync(userId, "Update", "Grade", id.ToString(), old,
            JsonSerializer.Serialize(new { dto.Score, grade.MaxScore }), cancellationToken);

        var student = await _db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.Id == grade.StudentId, cancellationToken);
        if (student != null)
        {
            _db.Notifications.Add(new Notification
            {
                UserId = student.UserId,
                Title = "Grade revised",
                Message = $"A grade was updated (record #{id}).",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            });
            await _db.SaveChangesAsync(cancellationToken);
        }

        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var grade = await _db.Grades.FirstOrDefaultAsync(g => g.Id == id, cancellationToken);
        if (grade == null) return NotFound();
        var sid = grade.StudentId;
        _db.Grades.Remove(grade);
        await _db.SaveChangesAsync(cancellationToken);
        await _gpa.RecalculateForStudentAsync(sid, cancellationToken);
        await _audit.WriteAsync(userId, "Delete", "Grade", id.ToString(), JsonSerializer.Serialize(new { sid }), null, cancellationToken);
        return NoContent();
    }

    private async Task<GradeDto> ProjectGrade(int id, CancellationToken cancellationToken)
    {
        var g = await _db.Grades.AsNoTracking()
            .Include(x => x.Student)
            .Include(x => x.Course)
            .Include(x => x.Exam)
            .FirstAsync(x => x.Id == id, cancellationToken);
        return new GradeDto
        {
            Id = g.Id,
            StudentId = g.StudentId,
            StudentName = g.Student!.FirstName + " " + g.Student.LastName,
            CourseId = g.CourseId,
            CourseCode = g.Course!.Code,
            CourseName = g.Course.Name,
            ExamId = g.ExamId,
            ExamTitle = g.Exam?.Title,
            Score = g.Score,
            MaxScore = g.MaxScore,
            GradedAt = g.GradedAt,
            GradedBy = g.GradedBy
        };
    }
}
