using System.ComponentModel.DataAnnotations;
using APS.Application.Interfaces;
using APS.Domain.Enums;
using APS.Application.DTOs;

namespace APS.Application.DTOs.Auth
{
    public class RegisterDto
    {
        [Required]
        public string Username { get; set; } = string.Empty;

        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;

        [Required]
        public string Password { get; set; } = string.Empty;

        [Required]
        public string FullName { get; set; } = string.Empty;

        [Required]
        public UserRole Role { get; set; }

        /// <summary>Required when <see cref="Role"/> is Student — UCI student_data.csv attributes for ML analysis.</summary>
        public StudentPerformanceFeaturesDto? SocioAcademicSurvey { get; set; }
    }

    public class LoginDto
    {
        [Required]
        public string Username { get; set; } = string.Empty;

        [Required]
        public string Password { get; set; } = string.Empty;
    }

    public class AuthResponseDto
    {
        public bool IsSuccess { get; set; }
        public string? Token { get; set; }
        public string? Message { get; set; }
        public string? FullName { get; set; }
        public string? Role { get; set; }

        /// <summary>ML.NET G3 used as input to the clustering pipeline (students only).</summary>
        public float? PredictedG3ForClustering { get; set; }

        /// <summary>11-step clustering output right after registration (Python service or fallback).</summary>
        public StudentClusterPredictionResultDto? Clustering { get; set; }
    }
}
