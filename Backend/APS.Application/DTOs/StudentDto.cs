namespace APS.Application.DTOs
{
    public class StudentDto
    {
        public string? Id { get; set; }
        public string UserId { get; set; } = string.Empty;
        public string StudentNumber { get; set; } = string.Empty;
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public int Level { get; set; }
        public decimal GPA { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public string? Email { get; set; }
    }

    public class CreateStudentDto
    {
        public string UserId { get; set; } = string.Empty;
        public string StudentNumber { get; set; } = string.Empty;
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public int Level { get; set; }
        public int? DepartmentId { get; set; }
    }
}
