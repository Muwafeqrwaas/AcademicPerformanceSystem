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
public class EnrollmentsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public EnrollmentsController(ApplicationDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<List<EnrollmentDto>>> GetAll(CancellationToken cancellationToken)
    {
        var list = await _db.Enrollments.AsNoTracking()
            .Include(e => e.Student)
            .Include(e => e.Course)
            .OrderByDescending(e => e.Year).ThenBy(e => e.Semester)
            .Select(e => new EnrollmentDto
            {
                Id = e.Id,
                StudentId = e.StudentId,
                StudentName = e.Student!.FirstName + " " + e.Student.LastName,
                CourseId = e.CourseId,
                CourseCode = e.Course!.Code,
                CourseName = e.Course.Name,
                Semester = e.Semester,
                Year = e.Year,
                Status = e.Status
            })
            .ToListAsync(cancellationToken);
        return Ok(list);
    }

    [HttpPost]
    public async Task<ActionResult<EnrollmentDto>> Create([FromBody] CreateEnrollmentDto dto, CancellationToken cancellationToken)
    {
        var exists = await _db.Enrollments.AnyAsync(
            e => e.StudentId == dto.StudentId && e.CourseId == dto.CourseId && e.Semester == dto.Semester && e.Year == dto.Year,
            cancellationToken);
        if (exists) return BadRequest(new { message = "Student already enrolled for this term." });

        var e = new Enrollment
        {
            StudentId = dto.StudentId,
            CourseId = dto.CourseId,
            Semester = dto.Semester,
            Year = dto.Year,
            Status = dto.Status
        };
        _db.Enrollments.Add(e);
        await _db.SaveChangesAsync(cancellationToken);

        var projected = await _db.Enrollments.AsNoTracking()
            .Include(x => x.Student)
            .Include(x => x.Course)
            .Where(x => x.Id == e.Id)
            .Select(x => new EnrollmentDto
            {
                Id = x.Id,
                StudentId = x.StudentId,
                StudentName = x.Student!.FirstName + " " + x.Student.LastName,
                CourseId = x.CourseId,
                CourseCode = x.Course!.Code,
                CourseName = x.Course.Name,
                Semester = x.Semester,
                Year = x.Year,
                Status = x.Status
            })
            .FirstAsync(cancellationToken);

        return StatusCode(StatusCodes.Status201Created, projected);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var row = await _db.Enrollments.FindAsync(new object[] { id }, cancellationToken);
        if (row == null) return NotFound();
        _db.Enrollments.Remove(row);
        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
