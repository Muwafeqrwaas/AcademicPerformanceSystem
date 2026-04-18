using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using APS.Domain.Enums;

namespace APS.Domain.Entities
{
    public class Grade
    {
        public int Id { get; set; }
        
        public string StudentId { get; set; } = string.Empty;
        public virtual Student? Student { get; set; }

        public int CourseId { get; set; }
        public virtual Course? Course { get; set; }

        public int? ExamId { get; set; }
        public virtual Exam? Exam { get; set; }

        public decimal Score { get; set; }
        public decimal MaxScore { get; set; }
        public DateTime GradedAt { get; set; } = DateTime.UtcNow;
        public string? GradedBy { get; set; }
    }

    public class GPA_Record
    {
        public int Id { get; set; }
        public string StudentId { get; set; } = string.Empty;
        public virtual Student? Student { get; set; }

        public string Semester { get; set; } = string.Empty;
        public int Year { get; set; }
        public decimal GPA { get; set; }
        public decimal CGPA { get; set; }
    }

    public class AIRecommendation
    {
        public int Id { get; set; }
        public string StudentId { get; set; } = string.Empty;
        public virtual Student? Student { get; set; }

        public string Content { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty; // Resource, StudyPlan, etc.
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public bool IsRead { get; set; } = false;
    }

    public class RiskAssessment
    {
        public int Id { get; set; }
        public string StudentId { get; set; } = string.Empty;
        public virtual Student? Student { get; set; }

        public RiskLevel RiskLevel { get; set; }
        public string Factors { get; set; } = string.Empty; // JSON or CSV of reasons
        public DateTime AssessedAt { get; set; } = DateTime.UtcNow;
    }

    public class AuditLog
    {
        public int Id { get; set; }
        public string? UserId { get; set; }
        public string Action { get; set; } = string.Empty;
        public string Entity { get; set; } = string.Empty;
        public string EntityId { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
    }

    public class Notification
    {
        public int Id { get; set; }
        public string UserId { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public bool IsRead { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
