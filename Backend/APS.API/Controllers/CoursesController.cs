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
public class CoursesController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public CoursesController(ApplicationDbContext db) => _db = db;

    [HttpGet]
    [Authorize(Roles = "Admin,Teacher,Student")]
    public async Task<ActionResult<IEnumerable<CourseDto>>> GetAll(CancellationToken cancellationToken)
    {
        var list = await _db.Courses
            .AsNoTracking()
            .Include(c => c.Department)
            .Include(c => c.Teacher)
            .Select(c => new CourseDto
            {
                Id = c.Id,
                Code = c.Code,
                Name = c.Name,
                Credits = c.Credits,
                DepartmentId = c.DepartmentId,
                DepartmentName = c.Department != null ? c.Department.Name : null,
                TeacherId = c.TeacherId,
                TeacherName = c.Teacher != null ? c.Teacher.FirstName + " " + c.Teacher.LastName : null,
                Semester = c.Semester,
                Year = c.Year
            })
            .ToListAsync(cancellationToken);
        return Ok(list);
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = "Admin,Teacher,Student")]
    public async Task<ActionResult<CourseDto>> GetById(int id, CancellationToken cancellationToken)
    {
        var c = await _db.Courses.AsNoTracking()
            .Include(x => x.Department)
            .Include(x => x.Teacher)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (c == null) return NotFound();
        return Ok(new CourseDto
        {
            Id = c.Id,
            Code = c.Code,
            Name = c.Name,
            Credits = c.Credits,
            DepartmentId = c.DepartmentId,
            DepartmentName = c.Department?.Name,
            TeacherId = c.TeacherId,
            TeacherName = c.Teacher != null ? c.Teacher.FirstName + " " + c.Teacher.LastName : null,
            Semester = c.Semester,
            Year = c.Year
        });
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<CourseDto>> Create([FromBody] CreateCourseDto dto, CancellationToken cancellationToken)
    {
        var entity = new Course
        {
            Code = dto.Code,
            Name = dto.Name,
            Credits = dto.Credits,
            DepartmentId = dto.DepartmentId,
            TeacherId = dto.TeacherId,
            Semester = dto.Semester,
            Year = dto.Year
        };
        _db.Courses.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = entity.Id }, await ProjectCourse(entity.Id, cancellationToken));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> Update(int id, [FromBody] CreateCourseDto dto, CancellationToken cancellationToken)
    {
        var entity = await _db.Courses.FindAsync(new object[] { id }, cancellationToken);
        if (entity == null) return NotFound();
        entity.Code = dto.Code;
        entity.Name = dto.Name;
        entity.Credits = dto.Credits;
        entity.DepartmentId = dto.DepartmentId;
        entity.TeacherId = dto.TeacherId;
        entity.Semester = dto.Semester;
        entity.Year = dto.Year;
        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var entity = await _db.Courses.FindAsync(new object[] { id }, cancellationToken);
        if (entity == null) return NotFound();
        _db.Courses.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private async Task<CourseDto> ProjectCourse(int id, CancellationToken cancellationToken)
    {
        var c = await _db.Courses.AsNoTracking()
            .Include(x => x.Department)
            .Include(x => x.Teacher)
            .FirstAsync(x => x.Id == id, cancellationToken);
        return new CourseDto
        {
            Id = c.Id,
            Code = c.Code,
            Name = c.Name,
            Credits = c.Credits,
            DepartmentId = c.DepartmentId,
            DepartmentName = c.Department?.Name,
            TeacherId = c.TeacherId,
            TeacherName = c.Teacher != null ? c.Teacher.FirstName + " " + c.Teacher.LastName : null,
            Semester = c.Semester,
            Year = c.Year
        };
    }
}
