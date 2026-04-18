using Microsoft.AspNetCore.Identity;
using APS.Domain.Enums;

namespace APS.Domain.Entities
{
    public class User : IdentityUser
    {
        public string? FullName { get; set; }
        public UserRole Role { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public string? ProfilePictureUrl { get; set; }
    }
}
