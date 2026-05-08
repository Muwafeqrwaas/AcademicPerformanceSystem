using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Application.DTOs;
using APS.Infrastructure.Data;
using APS.Infrastructure.Services;

namespace APS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class RecommendationsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public RecommendationsController(ApplicationDbContext db) => _db = db;

    [HttpGet("student/{studentId}")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<List<AIRecommendationDto>>> ForStudent(string studentId, CancellationToken cancellationToken)
    {
        var list = await ListForStudentAsync(studentId, cancellationToken);
        return Ok(list);
    }

    [HttpGet("my")]
    [Authorize(Roles = "Student")]
    public async Task<ActionResult<List<AIRecommendationDto>>> MyRecommendations(CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized();
        var student = await _db.Students.AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == userId && !s.IsArchived, cancellationToken);
        if (student == null) return NotFound();

        return Ok(await ListForStudentAsync(student.Id, cancellationToken));
    }

    [HttpPost("my/regenerate")]
    [Authorize(Roles = "Student")]
    public async Task<ActionResult<List<AIRecommendationDto>>> RegenerateMy(CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized();
        var student = await _db.Students.FirstOrDefaultAsync(s => s.UserId == userId && !s.IsArchived, cancellationToken);
        if (student == null) return NotFound();

        await StudentRecommendationHelper.RegenerateForStudentAsync(_db, student.Id, cancellationToken);
        return Ok(await ListForStudentAsync(student.Id, cancellationToken));
    }

    /// <summary>Rule-based recommendations from grades (focus areas + suggested resources).</summary>
    [HttpPost("generate/{studentId}")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<List<AIRecommendationDto>>> Generate(string studentId, CancellationToken cancellationToken)
    {
        var exists = await _db.Students.AnyAsync(s => s.Id == studentId && !s.IsArchived, cancellationToken);
        if (!exists) return NotFound();

        await StudentRecommendationHelper.RegenerateForStudentAsync(_db, studentId, cancellationToken);
        return Ok(await ListForStudentAsync(studentId, cancellationToken));
    }

    private async Task<List<AIRecommendationDto>> ListForStudentAsync(string studentId, CancellationToken cancellationToken)
    {
        return await _db.AIRecommendations.AsNoTracking()
            .Where(r => r.StudentId == studentId)
            .OrderByDescending(r => r.CreatedAt)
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
    }
}
