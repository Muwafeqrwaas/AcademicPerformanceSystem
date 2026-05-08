using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace APS.Domain.Entities
{
    public class Course
    {
        public int Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public int Credits { get; set; }
        
        public int DepartmentId { get; set; }
        public virtual Department? Department { get; set; }

        public string? TeacherId { get; set; }
        public virtual Teacher? Teacher { get; set; }

        public string Semester { get; set; } = string.Empty; // e.g., Fall 2024

        /// <summary>Academic year aligned with enrollments (e.g. 2024).</summary>
        public int Year { get; set; }

        public virtual ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
        public virtual ICollection<Exam> Exams { get; set; } = new List<Exam>();
    }

    public class Enrollment
    {
        public int Id { get; set; }
        
        public string StudentId { get; set; } = string.Empty;
        public virtual Student? Student { get; set; }

        public int CourseId { get; set; }
        public virtual Course? Course { get; set; }

        public string Semester { get; set; } = string.Empty;
        public int Year { get; set; }
        public string Status { get; set; } = "Active"; // Active, Completed, Dropped
    }

    public class Exam
    {
        public int Id { get; set; }
        
        public int CourseId { get; set; }
        public virtual Course? Course { get; set; }

        public string Title { get; set; } = string.Empty;
        public DateTime ExamDate { get; set; }
        public decimal TotalMarks { get; set; }
        public string Type { get; set; } = string.Empty; // Midterm, Final, Quiz

        public virtual ICollection<Question> Questions { get; set; } = new List<Question>();
        public virtual ICollection<Grade> Grades { get; set; } = new List<Grade>();
    }

    public class Question
    {
        public int Id { get; set; }
        public int ExamId { get; set; }
        public virtual Exam? Exam { get; set; }

        public string Content { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty; // MultipleChoice, Essay, etc.
        public decimal Points { get; set; }
        public string DifficultyLevel { get; set; } = "Medium";
        public string Topic { get; set; } = string.Empty;
    }
}
