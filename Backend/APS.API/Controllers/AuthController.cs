using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using APS.Application.DTOs.Auth;
using APS.Application.Interfaces;
using APS.Application.Mapping;
using APS.Application.DTOs;
using APS.Domain.Entities;
using APS.Domain.Enums;
using APS.Infrastructure.Data;

namespace APS.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly UserManager<User> _userManager;
        private readonly IConfiguration _configuration;
        private readonly ApplicationDbContext _db;
        private readonly IStudentPerformancePredictionService _gradePrediction;
        private readonly IAiPredictionService _aiClustering;

        public AuthController(
            UserManager<User> userManager,
            IConfiguration configuration,
            ApplicationDbContext db,
            IStudentPerformancePredictionService gradePrediction,
            IAiPredictionService aiClustering)
        {
            _userManager = userManager;
            _configuration = configuration;
            _db = db;
            _gradePrediction = gradePrediction;
            _aiClustering = aiClustering;
        }

        [HttpPost("register")]
        public async Task<ActionResult<AuthResponseDto>> Register(RegisterDto registerDto, CancellationToken cancellationToken)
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

            float? predictedG3ForClustering = null;
            StudentClusterPredictionResultDto? registrationClustering = null;

            if (registerDto.Role == UserRole.Student)
            {
                if (registerDto.SocioAcademicSurvey == null)
                {
                    await _userManager.DeleteAsync(user);
                    return BadRequest(new AuthResponseDto
                    {
                        IsSuccess = false,
                        Message = "Student registration requires the socio-academic survey (UCI attributes)."
                    });
                }

                if (!ValidateSocioAcademicSurvey(registerDto.SocioAcademicSurvey, out var surveyError))
                {
                    await _userManager.DeleteAsync(user);
                    return BadRequest(new AuthResponseDto { IsSuccess = false, Message = surveyError });
                }

                try
                {
                    SplitFullName(registerDto.FullName, out var firstName, out var lastName);
                    var studentNumber = registerDto.Username.Trim().ToUpperInvariant();
                    if (await _db.Students.AnyAsync(s => s.StudentNumber == studentNumber))
                    {
                        await _userManager.DeleteAsync(user);
                        return BadRequest(new AuthResponseDto
                        {
                            IsSuccess = false,
                            Message = "Student number (username) already used for another student profile."
                        });
                    }

                    var student = new Student
                    {
                        UserId = user.Id,
                        StudentNumber = studentNumber,
                        FirstName = firstName,
                        LastName = lastName,
                        Level = 1,
                        GPA = 0
                    };
                    _db.Students.Add(student);
                    await _db.SaveChangesAsync();

                    var profile = SocioAcademicMapping.ToEntity(student.Id, registerDto.SocioAcademicSurvey);
                    _db.StudentSocioAcademicProfiles.Add(profile);
                    await _db.SaveChangesAsync();

                    var survey = registerDto.SocioAcademicSurvey;
                    var g3 = survey.G2;
                    if (_gradePrediction.IsModelReady)
                        g3 = _gradePrediction.Predict(survey).PredictedFinalGradeG3;
                    predictedG3ForClustering = g3;
                    var clusterInput = ClusteringSurveyMapper.ToClusterFeaturesDto(survey, g3);
                    registrationClustering = await _aiClustering.PredictClusterAsync(clusterInput, cancellationToken);
                }
                catch (Exception ex)
                {
                    await RollbackStudentRegistrationAsync(user.Id);
                    return StatusCode(500, new AuthResponseDto
                    {
                        IsSuccess = false,
                        Message = "Could not complete student profile: " + ex.Message
                    });
                }
            }

            return Ok(new AuthResponseDto
            {
                IsSuccess = true,
                Message = "User created successfully!",
                PredictedG3ForClustering = predictedG3ForClustering,
                Clustering = registrationClustering,
            });
        }

        private static void SplitFullName(string fullName, out string firstName, out string lastName)
        {
            fullName = fullName.Trim();
            var i = fullName.IndexOf(' ', StringComparison.Ordinal);
            if (i <= 0)
            {
                firstName = fullName;
                lastName = ".";
                return;
            }

            firstName = fullName[..i].Trim();
            lastName = fullName[(i + 1)..].Trim();
            if (string.IsNullOrEmpty(lastName))
                lastName = ".";
        }

        /// <summary>Light validation aligned with UCI student_data.csv ranges.</summary>
        private static bool ValidateSocioAcademicSurvey(StudentPerformanceFeaturesDto s, out string error)
        {
            error = "";
            if (s.Age is < 15 or > 25) { error = "Age must be between 15 and 25."; return false; }
            if (s.Medu is < 0 or > 4 || s.Fedu is < 0 or > 4) { error = "Mother/father education (Medu/Fedu) must be 0–4."; return false; }
            if (s.Traveltime is < 1 or > 4 || s.Studytime is < 1 or > 4)
            {
                error = "Travel time and study time must be 1–4.";
                return false;
            }

            if (s.Failures is < 0 or > 4) { error = "Past class failures must be 0–4."; return false; }
            if (s.Famrel is < 1 or > 5 || s.Freetime is < 1 or > 5 || s.Goout is < 1 or > 5 ||
                s.Dalc is < 1 or > 5 || s.Walc is < 1 or > 5 || s.Health is < 1 or > 5)
            {
                error = "Famrel, freetime, goout, Dalc, Walc, and health must be 1–5.";
                return false;
            }

            if (s.Absences < 0 || s.Absences > 100) { error = "Absences must be 0–100."; return false; }
            if (s.G1 is < 0 or > 20 || s.G2 is < 0 or > 20)
            {
                error = "G1 and G2 must be on the UCI 0–20 grade scale.";
                return false;
            }

            return true;
        }

        private async Task RollbackStudentRegistrationAsync(string userId)
        {
            var student = await _db.Students.FirstOrDefaultAsync(s => s.UserId == userId);
            if (student != null)
            {
                var profile = await _db.StudentSocioAcademicProfiles.FirstOrDefaultAsync(p => p.StudentId == student.Id);
                if (profile != null)
                    _db.StudentSocioAcademicProfiles.Remove(profile);
                _db.Students.Remove(student);
                await _db.SaveChangesAsync();
            }

            var user = await _userManager.FindByIdAsync(userId);
            if (user != null)
                await _userManager.DeleteAsync(user);
        }

        [HttpPost("login")]
        public async Task<ActionResult<AuthResponseDto>> Login(LoginDto loginDto)
        {
            var user = await _userManager.FindByNameAsync(loginDto.Username);
            if (user != null && await _userManager.CheckPasswordAsync(user, loginDto.Password))
            {
                var authClaims = new List<Claim>
                {
                    new Claim(ClaimTypes.NameIdentifier, user.Id),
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
