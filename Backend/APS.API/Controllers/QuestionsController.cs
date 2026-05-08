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
public class QuestionsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public QuestionsController(ApplicationDbContext db) => _db = db;

    [HttpGet("by-exam/{examId:int}")]
    [Authorize(Roles = "Admin,Teacher,Student")]
    public async Task<ActionResult<List<QuestionDto>>> ByExam(int examId, CancellationToken cancellationToken)
    {
        var list = await _db.Questions.AsNoTracking()
            .Where(q => q.ExamId == examId)
            .OrderBy(q => q.Id)
            .Select(q => new QuestionDto
            {
                Id = q.Id,
                ExamId = q.ExamId,
                Content = q.Content,
                Type = q.Type,
                Points = q.Points,
                DifficultyLevel = q.DifficultyLevel,
                Topic = q.Topic
            })
            .ToListAsync(cancellationToken);
        return Ok(list);
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<QuestionDto>> Create([FromBody] CreateQuestionDto dto, CancellationToken cancellationToken)
    {
        var q = new Question
        {
            ExamId = dto.ExamId,
            Content = dto.Content,
            Type = dto.Type,
            Points = dto.Points,
            DifficultyLevel = dto.DifficultyLevel,
            Topic = dto.Topic
        };
        _db.Questions.Add(q);
        await _db.SaveChangesAsync(cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new QuestionDto
        {
            Id = q.Id,
            ExamId = q.ExamId,
            Content = q.Content,
            Type = q.Type,
            Points = q.Points,
            DifficultyLevel = q.DifficultyLevel,
            Topic = q.Topic
        });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var q = await _db.Questions.FindAsync(new object[] { id }, cancellationToken);
        if (q == null) return NotFound();
        _db.Questions.Remove(q);
        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
