using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using APS.Application.DTOs.Auth;
using APS.Domain.Entities;
using APS.Domain.Enums;

namespace APS.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly UserManager<User> _userManager;
        private readonly IConfiguration _configuration;

        public AuthController(UserManager<User> userManager, IConfiguration configuration)
        {
            _userManager = userManager;
            _configuration = configuration;
        }

        [HttpPost("register")]
        public async Task<ActionResult<AuthResponseDto>> Register(RegisterDto registerDto)
        {
            var userExists = await _userManager.FindByNameAsync(registerDto.Username);
            if (userExists != null)
                return BadRequest(new AuthResponseDto { IsSuccess = false, Message = "User already exists!" });

            var emailExists = await _userManager.FindByEmailAsync(registerDto.Email);
            if (emailExists != null)
                return BadRequest(new AuthResponseDto { IsSuccess = false, Message = "Email is already registered." });

            User user = new()
            {
                Email = registerDto.Email,
                SecurityStamp = Guid.NewGuid().ToString(),
                UserName = registerDto.Username,
                FullName = registerDto.FullName,
                Role = registerDto.Role,
                IsActive = true
            };

            var result = await _userManager.CreateAsync(user, registerDto.Password);
            if (!result.Succeeded)
            {
                var detail = string.Join(" ", result.Errors.Select(e => e.Description));
                return BadRequest(new AuthResponseDto
                {
                    IsSuccess = false,
                    Message = string.IsNullOrWhiteSpace(detail)
                        ? "User creation failed."
                        : detail
                });
            }

            return Ok(new AuthResponseDto { IsSuccess = true, Message = "User created successfully!" });
        }

        [HttpPost("login")]
        public async Task<ActionResult<AuthResponseDto>> Login(LoginDto loginDto)
        {
            var user = await _userManager.FindByNameAsync(loginDto.Username);
            if (user != null && await _userManager.CheckPasswordAsync(user, loginDto.Password))
            {
                var authClaims = new List<Claim>
                {
                    new Claim(ClaimTypes.Name, user.UserName!),
                    new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                    new Claim("Id", user.Id),
                    new Claim(ClaimTypes.Role, user.Role.ToString())
                };

                var authSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!));

                var token = new JwtSecurityToken(
                    issuer: _configuration["Jwt:Issuer"],
                    audience: _configuration["Jwt:Audience"],
                    expires: DateTime.Now.AddMinutes(Convert.ToDouble(_configuration["Jwt:DurationInMinutes"])),
                    claims: authClaims,
                    signingCredentials: new SigningCredentials(authSigningKey, SecurityAlgorithms.HmacSha256)
                );

                return Ok(new AuthResponseDto
                {
                    IsSuccess = true,
                    Token = new JwtSecurityTokenHandler().WriteToken(token),
                    FullName = user.FullName,
                    Role = user.Role.ToString()
                });
            }
            return Unauthorized(new AuthResponseDto { IsSuccess = false, Message = "Invalid credentials" });
        }
    }
}
