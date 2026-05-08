namespace APS.Application.DTOs;

public class AnalyticsSummaryDto
{
    public int TotalStudents { get; set; }
    public int TotalCourses { get; set; }
    public double AverageGpa { get; set; }
    public int GradeCount { get; set; }
    public int AtRiskCount { get; set; }
    public Dictionary<string, int>? GradeDistribution { get; set; }
}

public class DashboardAnalyticsDto
{
    public AnalyticsSummaryDto Summary { get; set; } = new();
    public List<ChartPointDto> GradeTrend { get; set; } = new();
    public List<ChartPointDto> EnrollmentsPerCourse { get; set; } = new();
    public List<ChartPointDto> GpaDistribution { get; set; } = new();
    public List<ChartPointDto> StudentClassification { get; set; } = new();
    public List<ExamDifficultyItemDto> ExamDifficulty { get; set; } = new();
    public List<ChartPointDto> LevelPerformance { get; set; } = new();
    public double PassRate { get; set; }
    public int TotalEnrollments { get; set; }
    public int TotalTeachers { get; set; }
    public int TotalExams { get; set; }
}

public class ChartPointDto
{
    public string Name { get; set; } = string.Empty;
    public double Value { get; set; }
}

public class ExamDifficultyItemDto
{
    public string ExamTitle { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;
    public double AveragePercent { get; set; }
    public int Attempts { get; set; }
}
