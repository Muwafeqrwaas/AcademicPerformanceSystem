using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class DepartmentsController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public DepartmentsController(ApplicationDbContext db) => _db = db;

    public record DepartmentListItem(int Id, string Name, string Code);

    [HttpGet]
    [Authorize(Roles = "Admin,Teacher,Student")]
    public async Task<ActionResult<List<DepartmentListItem>>> List(CancellationToken cancellationToken)
    {
        var rows = await _db.Departments.AsNoTracking()
            .OrderBy(d => d.Name)
            .Select(d => new DepartmentListItem(d.Id, d.Name, d.Code))
            .ToListAsync(cancellationToken);
        return Ok(rows);
    }
}
