using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Application.DTOs;
using APS.Domain.Entities;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ExamsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public ExamsController(ApplicationDbContext db) => _db = db;

    [HttpGet]
    [Authorize(Roles = "Admin,Teacher,Student")]
    public async Task<ActionResult<List<ExamDto>>> GetAll(CancellationToken cancellationToken)
    {
        var list = await _db.Exams.AsNoTracking()
            .Include(e => e.Course)
            .OrderByDescending(e => e.ExamDate)
            .Select(e => new ExamDto
            {
                Id = e.Id,
                CourseId = e.CourseId,
                CourseName = e.Course!.Name,
                Title = e.Title,
                ExamDate = e.ExamDate,
                TotalMarks = e.TotalMarks,
                Type = e.Type
            })
            .ToListAsync(cancellationToken);
        return Ok(list);
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<ExamDto>> Create([FromBody] CreateExamDto dto, CancellationToken cancellationToken)
    {
        var e = new Exam
        {
            CourseId = dto.CourseId,
            Title = dto.Title,
            ExamDate = dto.ExamDate,
            TotalMarks = dto.TotalMarks,
            Type = dto.Type
        };
        _db.Exams.Add(e);
        await _db.SaveChangesAsync(cancellationToken);
        return StatusCode(StatusCodes.Status201Created, await Project(e.Id, cancellationToken));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> Update(int id, [FromBody] CreateExamDto dto, CancellationToken cancellationToken)
    {
        var e = await _db.Exams.FindAsync(new object[] { id }, cancellationToken);
        if (e == null) return NotFound();
        e.CourseId = dto.CourseId;
        e.Title = dto.Title;
        e.ExamDate = dto.ExamDate;
        e.TotalMarks = dto.TotalMarks;
        e.Type = dto.Type;
        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var e = await _db.Exams.FindAsync(new object[] { id }, cancellationToken);
        if (e == null) return NotFound();
        _db.Exams.Remove(e);
        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private async Task<ExamDto> Project(int id, CancellationToken cancellationToken)
    {
        var e = await _db.Exams.AsNoTracking()
            .Include(x => x.Course)
            .FirstAsync(x => x.Id == id, cancellationToken);
        return new ExamDto
        {
            Id = e.Id,
            CourseId = e.CourseId,
            CourseName = e.Course!.Name,
            Title = e.Title,
            ExamDate = e.ExamDate,
            TotalMarks = e.TotalMarks,
            Type = e.Type
        };
    }
}
