using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using APS.Application.DTOs;
using APS.Domain.Entities;

namespace APS.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ProfileController : ControllerBase
{
    private readonly UserManager<User> _users;

    public ProfileController(UserManager<User> users) => _users = users;

    [HttpGet("me")]
    public async Task<ActionResult<ProfileDto>> Me(CancellationToken cancellationToken)
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(id)) return Unauthorized();
        var u = await _users.FindByIdAsync(id);
        if (u == null) return NotFound();
        return Ok(new ProfileDto
        {
            Id = u.Id,
            UserName = u.UserName,
            FullName = u.FullName,
            Email = u.Email,
            PhoneNumber = u.PhoneNumber,
            ProfilePictureUrl = u.ProfilePictureUrl,
            Role = u.Role.ToString()
        });
    }

    [HttpPut("me")]
    public async Task<IActionResult> UpdateMe([FromBody] ProfileUpdateDto dto, CancellationToken cancellationToken)
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(id)) return Unauthorized();
        var u = await _users.FindByIdAsync(id);
        if (u == null) return NotFound();

        if (!string.IsNullOrWhiteSpace(dto.FullName))
            u.FullName = dto.FullName.Trim();
        if (!string.IsNullOrWhiteSpace(dto.PhoneNumber))
            u.PhoneNumber = dto.PhoneNumber.Trim();
        if (dto.ProfilePictureUrl != null)
            u.ProfilePictureUrl = string.IsNullOrWhiteSpace(dto.ProfilePictureUrl) ? null : dto.ProfilePictureUrl.Trim();

        var result = await _users.UpdateAsync(u);
        if (!result.Succeeded)
            return BadRequest(result.Errors.Select(e => e.Description));

        return NoContent();
    }
}
