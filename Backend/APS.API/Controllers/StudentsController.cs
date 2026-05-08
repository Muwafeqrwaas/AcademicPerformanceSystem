using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using APS.Application.DTOs;
using APS.Application.Interfaces;
using APS.Infrastructure.Data;

namespace APS.API.Controllers;

[Authorize]
[Route("api/[controller]")]
[ApiController]
public class StudentsController : ControllerBase
{
    private readonly IStudentService _studentService;
    private readonly ApplicationDbContext _db;

    public StudentsController(IStudentService studentService, ApplicationDbContext db)
    {
        _studentService = studentService;
        _db = db;
    }

    [HttpGet]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<IEnumerable<StudentDto>>> GetStudents()
    {
        var students = await _studentService.GetAllStudentsAsync();
        return Ok(students);
    }

    [HttpGet("{id}")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<StudentDto>> GetStudent(string id)
    {
        var student = await _studentService.GetStudentByIdAsync(id);
        if (student == null) return NotFound();
        return Ok(student);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<StudentDto>> CreateStudent(CreateStudentDto createStudentDto)
    {
        var student = await _studentService.CreateStudentAsync(createStudentDto);
        return CreatedAtAction(nameof(GetStudent), new { id = student.Id }, student);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateStudent(string id, StudentDto studentDto)
    {
        var success = await _studentService.UpdateStudentAsync(id, studentDto);
        if (!success) return NotFound();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteStudent(string id)
    {
        var success = await _studentService.DeleteStudentAsync(id);
        if (!success) return NotFound();
        return NoContent();
    }

    [HttpGet("{id}/academic-record")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<AcademicRecordDto>> AcademicRecord(string id, CancellationToken cancellationToken)
    {
        var student = await _studentService.GetStudentByIdAsync(id);
        if (student == null) return NotFound();

        var enrollments = await _db.Enrollments.AsNoTracking()
            .Include(e => e.Student)
            .Include(e => e.Course)
            .Where(e => e.StudentId == id)
            .OrderByDescending(e => e.Year).ThenBy(e => e.Semester)
            .Select(e => new EnrollmentDto
            {
                Id = e.Id,
                StudentId = e.StudentId,
                StudentName = e.Student!.FirstName + " " + e.Student.LastName,
                CourseId = e.CourseId,
                CourseCode = e.Course!.Code,
                CourseName = e.Course.Name,
                Semester = e.Semester,
                Year = e.Year,
                Status = e.Status
            })
            .ToListAsync(cancellationToken);

        var grades = await _db.Grades.AsNoTracking()
            .Include(g => g.Student)
            .Include(g => g.Course)
            .Include(g => g.Exam)
            .Where(g => g.StudentId == id)
            .OrderByDescending(g => g.GradedAt)
            .Select(g => new GradeDto
            {
                Id = g.Id,
                StudentId = g.StudentId,
                StudentName = g.Student!.FirstName + " " + g.Student.LastName,
                CourseId = g.CourseId,
                CourseCode = g.Course!.Code,
                CourseName = g.Course.Name,
                ExamId = g.ExamId,
                ExamTitle = g.Exam != null ? g.Exam.Title : null,
                Score = g.Score,
                MaxScore = g.MaxScore,
                GradedAt = g.GradedAt,
                GradedBy = g.GradedBy
            })
            .ToListAsync(cancellationToken);

        var gpaHistory = await _db.GPA_Records.AsNoTracking()
            .Where(r => r.StudentId == id)
            .OrderByDescending(r => r.Year).ThenByDescending(r => r.Semester)
            .Select(r => new GpaRecordDto
            {
                Semester = r.Semester,
                Year = r.Year,
                TermGpa = r.GPA,
                CumulativeGpa = r.CGPA
            })
            .ToListAsync(cancellationToken);

        return Ok(new AcademicRecordDto
        {
            Student = student,
            Enrollments = enrollments,
            Grades = grades,
            GpaHistory = gpaHistory
        });
    }

    [HttpGet("{id}/performance")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<StudentPerformanceDto>> Performance(string id, CancellationToken cancellationToken)
    {
        var exists = await _db.Students.AnyAsync(s => s.Id == id && !s.IsArchived, cancellationToken);
        if (!exists) return NotFound();

        var grades = await _db.Grades.AsNoTracking()
            .Where(g => g.StudentId == id && g.MaxScore > 0)
            .Include(g => g.Course)
            .ToListAsync(cancellationToken);

        var byCourse = grades
            .GroupBy(g => new { g.Course!.Code, g.Course.Name })
            .Select(g => new CourseTrendDto
            {
                CourseCode = g.Key.Code,
                CourseName = g.Key.Name,
                AveragePercent = g.Average(x => (double)(x.Score / x.MaxScore * 100m)),
                GradeCount = g.Count()
            })
            .ToList();

        var overall = grades.Count == 0
            ? 0
            : grades.Average(g => (double)(g.Score / g.MaxScore * 100m));

        var strengths = byCourse.Where(c => c.AveragePercent >= 75).Select(c => c.CourseName).ToList();
        var weaknesses = byCourse.Where(c => c.AveragePercent < 60).Select(c => c.CourseName).ToList();

        return Ok(new StudentPerformanceDto
        {
            StudentId = id,
            OverallAveragePercent = overall,
            Strengths = strengths,
            Weaknesses = weaknesses,
            CourseTrends = byCourse
        });
    }

    [HttpGet("{id}/compare")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<StudentCompareDto>> Compare(string id, CancellationToken cancellationToken)
    {
        var st = await _db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id && !s.IsArchived, cancellationToken);
        if (st == null) return NotFound();

        var cohortGpAs = await _db.Students.AsNoTracking()
            .Where(s => !s.IsArchived && s.Level == st.Level && s.DepartmentId == st.DepartmentId && s.Id != id)
            .Select(s => (double)s.GPA)
            .ToListAsync(cancellationToken);

        var cohortAvg = cohortGpAs.Count == 0 ? 0 : cohortGpAs.Average();
        var overallAvg = await _db.Students.AsNoTracking()
            .Where(s => !s.IsArchived)
            .Select(s => (double)s.GPA)
            .DefaultIfEmpty()
            .AverageAsync(cancellationToken);

        return Ok(new StudentCompareDto
        {
            StudentId = id,
            StudentGpa = (double)st.GPA,
            CohortAverageGpa = cohortAvg,
            OverallAverageGpa = overallAvg,
            CohortSize = cohortGpAs.Count,
            CohortLabel = $"Level {st.Level}, same department"
        });
    }
}
