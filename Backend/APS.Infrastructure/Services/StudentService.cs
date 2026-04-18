using Microsoft.EntityFrameworkCore;
using APS.Application.DTOs;
using APS.Application.Interfaces;
using APS.Domain.Entities;
using APS.Infrastructure.Data;

namespace APS.Infrastructure.Services;

public class StudentService : IStudentService
{
    private readonly ApplicationDbContext _context;

    public StudentService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<StudentDto>> GetAllStudentsAsync()
    {
        return await _context.Students
            .AsNoTracking()
            .Where(s => !s.IsArchived)
            .Include(s => s.User)
            .Include(s => s.Department)
            .Select(s => new StudentDto
            {
                Id = s.Id,
                UserId = s.UserId,
                StudentNumber = s.StudentNumber,
                FirstName = s.FirstName,
                LastName = s.LastName,
                Level = s.Level,
                GPA = s.GPA,
                DepartmentId = s.DepartmentId,
                DepartmentName = s.Department != null ? s.Department.Name : null,
                Email = s.User != null ? s.User.Email : null
            })
            .ToListAsync();
    }

    public async Task<StudentDto?> GetStudentByIdAsync(string id)
    {
        var s = await _context.Students
            .AsNoTracking()
            .Include(s => s.User)
            .Include(s => s.Department)
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsArchived);

        if (s == null) return null;

        return new StudentDto
        {
            Id = s.Id,
            UserId = s.UserId,
            StudentNumber = s.StudentNumber,
            FirstName = s.FirstName,
            LastName = s.LastName,
            Level = s.Level,
            GPA = s.GPA,
            DepartmentId = s.DepartmentId,
            DepartmentName = s.Department != null ? s.Department.Name : null,
            Email = s.User != null ? s.User.Email : null
        };
    }

    public async Task<StudentDto> CreateStudentAsync(CreateStudentDto dto)
    {
        var student = new Student
        {
            UserId = dto.UserId,
            StudentNumber = dto.StudentNumber,
            FirstName = dto.FirstName,
            LastName = dto.LastName,
            Level = dto.Level,
            DepartmentId = dto.DepartmentId,
            GPA = 0
        };

        _context.Students.Add(student);
        await _context.SaveChangesAsync();

        return new StudentDto
        {
            Id = student.Id,
            UserId = student.UserId,
            StudentNumber = student.StudentNumber,
            FirstName = student.FirstName,
            LastName = student.LastName,
            Level = student.Level,
            GPA = student.GPA,
            DepartmentId = student.DepartmentId
        };
    }

    public async Task<bool> UpdateStudentAsync(string id, StudentDto dto)
    {
        var student = await _context.Students.FindAsync(id);
        if (student == null || student.IsArchived) return false;

        student.FirstName = dto.FirstName;
        student.LastName = dto.LastName;
        student.Level = dto.Level;
        student.DepartmentId = dto.DepartmentId;
        student.StudentNumber = dto.StudentNumber;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteStudentAsync(string id)
    {
        var student = await _context.Students.FindAsync(id);
        if (student == null || student.IsArchived) return false;

        student.IsArchived = true;
        student.ArchivedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return true;
    }
}
