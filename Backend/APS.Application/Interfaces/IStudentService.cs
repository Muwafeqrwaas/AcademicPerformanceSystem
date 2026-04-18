using APS.Application.DTOs;

namespace APS.Application.Interfaces
{
    public interface IStudentService
    {
        Task<IEnumerable<StudentDto>> GetAllStudentsAsync();
        Task<StudentDto?> GetStudentByIdAsync(string id);
        Task<StudentDto> CreateStudentAsync(CreateStudentDto studentDto);
        Task<bool> UpdateStudentAsync(string id, StudentDto studentDto);
        Task<bool> DeleteStudentAsync(string id);
    }
}
