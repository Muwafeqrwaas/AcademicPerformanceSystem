namespace APS.Application.DTOs;

public class StudentDashboardDto
{
    public string StudentId { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public decimal Gpa { get; set; }
    public string CurrentTermLabel { get; set; } = string.Empty;
    public List<EnrollmentCardDto> CurrentEnrollments { get; set; } = new();
    public List<EnrollmentCardDto> PastEnrollments { get; set; } = new();
    public List<ChartPointDto> GradeTrend { get; set; } = new();
    public List<ChartPointDto> PerformanceByCourse { get; set; } = new();
    public List<AIRecommendationDto> Recommendations { get; set; } = new();
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public double OverallAveragePercent { get; set; }
}

public class EnrollmentCardDto
{
    public int EnrollmentId { get; set; }
    public int CourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public int Year { get; set; }
    public string Status { get; set; } = string.Empty;
    public double? AveragePercentInCourse { get; set; }
}

public class TeacherDashboardDto
{
    public string TeacherId { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public List<CourseCardDto> CurrentCourses { get; set; } = new();
    public List<CourseCardDto> PastCourses { get; set; } = new();
    public List<TeacherStudentRowDto> StudentsCurrentTerm { get; set; } = new();
    public List<TeacherStudentRowDto> StudentsPastTerms { get; set; } = new();
    public List<ChartPointDto> AveragePercentByCourse { get; set; } = new();
    public List<ChartPointDto> GradeDistribution { get; set; } = new();
    public List<string> TeachingInsights { get; set; } = new();
}

public class CourseCardDto
{
    public int CourseId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public int Year { get; set; }
    public int EnrollmentCount { get; set; }
    public double? ClassAveragePercent { get; set; }
}

public class TeacherStudentRowDto
{
    public string StudentId { get; set; } = string.Empty;
    public int CourseId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentNumber { get; set; } = string.Empty;
    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;
    public string Semester { get; set; } = string.Empty;
    public int Year { get; set; }
    public decimal Gpa { get; set; }
    public string EnrollmentStatus { get; set; } = string.Empty;
}
