namespace APS.Application.DTOs;

public class TeacherDto
{
    public string Id { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Specialization { get; set; } = string.Empty;
    public string? Email { get; set; }
}

public class CreateTeacherDto
{
    public string UserId { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Specialization { get; set; } = string.Empty;
}

public class EnrollmentDto
{
    public int Id { get; set; }
    public string StudentId { get; set; } = string.Empty;
    public string? StudentName { get; set; }
    public int CourseId { get; set; }
    public string? CourseCode { get; set; }
    public string? CourseName { get; set; }
    public string Semester { get; set; } = string.Empty;
    public int Year { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class CreateEnrollmentDto
{
    public string StudentId { get; set; } = string.Empty;
    public int CourseId { get; set; }
    public string Semester { get; set; } = string.Empty;
    public int Year { get; set; }
    public string Status { get; set; } = "Active";
}

public class GradeDto
{
    public int Id { get; set; }
    public string StudentId { get; set; } = string.Empty;
    public string? StudentName { get; set; }
    public int CourseId { get; set; }
    public string? CourseCode { get; set; }
    public string? CourseName { get; set; }
    public int? ExamId { get; set; }
    public string? ExamTitle { get; set; }
    public decimal Score { get; set; }
    public decimal MaxScore { get; set; }
    public DateTime GradedAt { get; set; }
    public string? GradedBy { get; set; }
    public double Percentage => MaxScore > 0 ? (double)(Score / MaxScore * 100m) : 0;
}

public class CreateGradeDto
{
    public string StudentId { get; set; } = string.Empty;
    public int CourseId { get; set; }
    public int? ExamId { get; set; }
    public decimal Score { get; set; }
    public decimal MaxScore { get; set; } = 100;
}

public class UpdateGradeDto
{
    public decimal Score { get; set; }
    public decimal MaxScore { get; set; } = 100;
}

public class ExamDto
{
    public int Id { get; set; }
    public int CourseId { get; set; }
    public string? CourseName { get; set; }
    public string Title { get; set; } = string.Empty;
    public DateTime ExamDate { get; set; }
    public decimal TotalMarks { get; set; }
    public string Type { get; set; } = string.Empty;
}

public class CreateExamDto
{
    public int CourseId { get; set; }
    public string Title { get; set; } = string.Empty;
    public DateTime ExamDate { get; set; }
    public decimal TotalMarks { get; set; } = 100;
    public string Type { get; set; } = "Midterm";
}

public class QuestionDto
{
    public int Id { get; set; }
    public int ExamId { get; set; }
    public string Content { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public decimal Points { get; set; }
    public string DifficultyLevel { get; set; } = "Medium";
    public string Topic { get; set; } = string.Empty;
}

public class CreateQuestionDto
{
    public int ExamId { get; set; }
    public string Content { get; set; } = string.Empty;
    public string Type { get; set; } = "MultipleChoice";
    public decimal Points { get; set; } = 1;
    public string DifficultyLevel { get; set; } = "Medium";
    public string Topic { get; set; } = string.Empty;
}

public class ProfileUpdateDto
{
    public string? FullName { get; set; }
    public string? Email { get; set; }
    public string? PhoneNumber { get; set; }
    public string? ProfilePictureUrl { get; set; }
}

public class ProfileDto
{
    public string Id { get; set; } = string.Empty;
    public string? UserName { get; set; }
    public string? FullName { get; set; }
    public string? Email { get; set; }
    public string? PhoneNumber { get; set; }
    public string? ProfilePictureUrl { get; set; }
    public string Role { get; set; } = string.Empty;
}

public class NotificationDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public bool IsRead { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class AIRecommendationDto
{
    public int Id { get; set; }
    public string StudentId { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public bool IsRead { get; set; }
}

public class AcademicRecordDto
{
    public StudentDto? Student { get; set; }
    public List<EnrollmentDto> Enrollments { get; set; } = new();
    public List<GradeDto> Grades { get; set; } = new();
    public List<GpaRecordDto> GpaHistory { get; set; } = new();
}

public class GpaRecordDto
{
    public string Semester { get; set; } = string.Empty;
    public int Year { get; set; }
    public decimal TermGpa { get; set; }
    public decimal CumulativeGpa { get; set; }
}

public class StudentPerformanceDto
{
    public string StudentId { get; set; } = string.Empty;
    public double OverallAveragePercent { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<CourseTrendDto> CourseTrends { get; set; } = new();
}

public class CourseTrendDto
{
    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;
    public double AveragePercent { get; set; }
    public int GradeCount { get; set; }
}

public class StudentCompareDto
{
    public string StudentId { get; set; } = string.Empty;
    public double StudentGpa { get; set; }
    public double CohortAverageGpa { get; set; }
    public double OverallAverageGpa { get; set; }
    public int CohortSize { get; set; }
    public string CohortLabel { get; set; } = string.Empty;
}
