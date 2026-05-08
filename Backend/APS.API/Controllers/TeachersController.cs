using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Application.DTOs;
using APS.Domain.Entities;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

[Authorize(Roles = "Admin,Teacher")]
[ApiController]
[Route("api/[controller]")]
public class TeachersController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public TeachersController(ApplicationDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<TeacherDto>>> GetAll(CancellationToken cancellationToken)
    {
        var list = await _db.Teachers.AsNoTracking()
            .Include(t => t.User)
            .OrderBy(t => t.LastName)
            .Select(t => new TeacherDto
            {
                Id = t.Id,
                UserId = t.UserId,
                FirstName = t.FirstName,
                LastName = t.LastName,
                Specialization = t.Specialization,
                Email = t.User!.Email
            })
            .ToListAsync(cancellationToken);
        return Ok(list);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<TeacherDto>> Create([FromBody] CreateTeacherDto dto, CancellationToken cancellationToken)
    {
        var t = new Teacher
        {
            UserId = dto.UserId,
            FirstName = dto.FirstName,
            LastName = dto.LastName,
            Specialization = dto.Specialization
        };
        _db.Teachers.Add(t);
        await _db.SaveChangesAsync(cancellationToken);
        return StatusCode(StatusCodes.Status201Created, await Project(t.Id, cancellationToken));
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(string id, [FromBody] CreateTeacherDto dto, CancellationToken cancellationToken)
    {
        var t = await _db.Teachers.FindAsync(new object[] { id }, cancellationToken);
        if (t == null) return NotFound();
        t.FirstName = dto.FirstName;
        t.LastName = dto.LastName;
        t.Specialization = dto.Specialization;
        t.UserId = dto.UserId;
        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(string id, CancellationToken cancellationToken)
    {
        var t = await _db.Teachers.FindAsync(new object[] { id }, cancellationToken);
        if (t == null) return NotFound();
        _db.Teachers.Remove(t);
        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private async Task<TeacherDto> Project(string id, CancellationToken cancellationToken)
    {
        var t = await _db.Teachers.AsNoTracking()
            .Include(x => x.User)
            .FirstAsync(x => x.Id == id, cancellationToken);
        return new TeacherDto
        {
            Id = t.Id,
            UserId = t.UserId,
            FirstName = t.FirstName,
            LastName = t.LastName,
            Specialization = t.Specialization,
            Email = t.User!.Email
        };
    }
}
