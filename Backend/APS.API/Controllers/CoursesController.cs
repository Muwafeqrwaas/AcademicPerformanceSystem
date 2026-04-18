using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Application.DTOs;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CoursesController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public CoursesController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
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
                Semester = c.Semester
            })
            .ToListAsync(cancellationToken);
        return Ok(list);
    }
}
