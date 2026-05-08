namespace APS.Application.DTOs
{
    public class CourseDto
    {
        public int Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public int Credits { get; set; }
        public int DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public string? TeacherId { get; set; }
        public string? TeacherName { get; set; }
        public string Semester { get; set; } = string.Empty;
        public int Year { get; set; }
    }

    public class CreateCourseDto
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public int Credits { get; set; }
        public int DepartmentId { get; set; }
        public string? TeacherId { get; set; }
        public string Semester { get; set; } = string.Empty;
        public int Year { get; set; }
    }
}
