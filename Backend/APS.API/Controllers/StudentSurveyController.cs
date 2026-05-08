using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Application.Interfaces;
using APS.Application.Mapping;
using APS.Domain.Enums;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

/// <summary>Student UCI-style socio-academic profile saved at registration (and editable later).</summary>
[Authorize(Roles = nameof(UserRole.Student))]
[ApiController]
[Route("api/[controller]")]
public class StudentSurveyController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public StudentSurveyController(ApplicationDbContext db) => _db = db;

    [HttpGet("my")]
    public async Task<ActionResult<StudentPerformanceFeaturesDto>> GetMySurvey(CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var student = await _db.Students.AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == userId && !s.IsArchived, cancellationToken);
        if (student == null)
            return NotFound(new { message = "No student profile for this account." });

        var profile = await _db.StudentSocioAcademicProfiles.AsNoTracking()
            .FirstOrDefaultAsync(p => p.StudentId == student.Id, cancellationToken);
        if (profile == null)
            return NotFound(new { message = "Survey not completed. Contact support or re-register." });

        return Ok(profile.ToFeaturesDto());
    }

    [HttpPut("my")]
    public async Task<IActionResult> UpdateMySurvey(
        [FromBody] StudentPerformanceFeaturesDto dto,
        CancellationToken cancellationToken)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var student = await _db.Students.FirstOrDefaultAsync(s => s.UserId == userId && !s.IsArchived, cancellationToken);
        if (student == null) return NotFound();

        var profile = await _db.StudentSocioAcademicProfiles.FirstOrDefaultAsync(p => p.StudentId == student.Id, cancellationToken);
        if (profile == null)
        {
            profile = SocioAcademicMapping.ToEntity(student.Id, dto);
            _db.StudentSocioAcademicProfiles.Add(profile);
        }
        else
        {
            profile.School = dto.School;
            profile.Sex = dto.Sex;
            profile.Age = dto.Age;
            profile.Address = dto.Address;
            profile.Famsize = dto.Famsize;
            profile.Pstatus = dto.Pstatus;
            profile.Medu = dto.Medu;
            profile.Fedu = dto.Fedu;
            profile.Mjob = dto.Mjob;
            profile.Fjob = dto.Fjob;
            profile.Reason = dto.Reason;
            profile.Guardian = dto.Guardian;
            profile.Traveltime = dto.Traveltime;
            profile.Studytime = dto.Studytime;
            profile.Failures = dto.Failures;
            profile.Schoolsup = dto.Schoolsup;
            profile.Famsup = dto.Famsup;
            profile.Paid = dto.Paid;
            profile.Activities = dto.Activities;
            profile.Nursery = dto.Nursery;
            profile.Higher = dto.Higher;
            profile.Internet = dto.Internet;
            profile.Romantic = dto.Romantic;
            profile.Famrel = dto.Famrel;
            profile.Freetime = dto.Freetime;
            profile.Goout = dto.Goout;
            profile.Dalc = dto.Dalc;
            profile.Walc = dto.Walc;
            profile.Health = dto.Health;
            profile.Absences = dto.Absences;
            profile.G1 = dto.G1;
            profile.G2 = dto.G2;
            profile.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
