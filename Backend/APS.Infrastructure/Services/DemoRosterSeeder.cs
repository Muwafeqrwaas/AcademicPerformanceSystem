using System.Linq;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using APS.Application.Interfaces;
using APS.Application.Mapping;
using APS.Domain.Entities;
using APS.Domain.Enums;
using APS.Infrastructure.Data;

namespace APS.Infrastructure.Services;

/// <summary>
/// Ensures demo_teacher / demo_student accounts, links the teacher to demo (and UCI) courses,
/// and creates enrollments so role dashboards are never empty after a fresh run.
/// </summary>
public static class DemoRosterSeeder
{
    private const string DemoDeptCode = "APS-DEMO";
    private const string DemoCourseCurrent = "DEMO-CURRENT";
    private const string DemoCoursePast = "DEMO-PAST";
    private const string UciPerfCode = "UCI-PERF";

    public static async Task TryEnsureDemoAccountsAsync(
        IServiceProvider services,
        IConfiguration configuration,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        if (!configuration.GetValue("DataSeed:EnsureDemoAccounts", true))
            return;

        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();

        var pwd = configuration["DataSeed:DemoPassword"] ?? "Demo@2026";
        var sem = configuration["Academic:CurrentSemester"] ?? "Fall 2024";
        var year = configuration.GetValue("Academic:CurrentYear", DateTime.UtcNow.Year);
        var pastYear = Math.Max(1, year - 1);
        var pastSem = $"DemoPast-{pastYear}";

        var dept = await db.Departments.FirstOrDefaultAsync(d => d.Code == DemoDeptCode, cancellationToken);
        if (dept == null)
        {
            dept = new Department { Name = "Demo Department", Code = DemoDeptCode };
            db.Departments.Add(dept);
            await db.SaveChangesAsync(cancellationToken);
        }

        var teacherUser = await userManager.FindByNameAsync("demo_teacher");
        if (teacherUser == null)
        {
            teacherUser = new User
            {
                UserName = "demo_teacher",
                Email = "demo.teacher@demo.aps",
                EmailConfirmed = true,
                FullName = "Demo Teacher",
                Role = UserRole.Teacher
            };
            var created = await userManager.CreateAsync(teacherUser, pwd);
            if (!created.Succeeded)
            {
                logger.LogWarning(
                    "Demo roster: could not create demo_teacher: {Errors}",
                    string.Join("; ", created.Errors.Select(e => e.Description)));
                return;
            }
        }

        var teacher = await db.Teachers.FirstOrDefaultAsync(t => t.UserId == teacherUser.Id, cancellationToken);
        if (teacher == null)
        {
            teacher = new Teacher
            {
                UserId = teacherUser.Id,
                FirstName = "Demo",
                LastName = "Teacher",
                Specialization = "General Studies"
            };
            db.Teachers.Add(teacher);
            await db.SaveChangesAsync(cancellationToken);
        }

        await BackfillCourseYearFromEnrollmentsAsync(db, cancellationToken);

        var uci = await db.Courses.FirstOrDefaultAsync(c => c.Code == UciPerfCode, cancellationToken);
        if (uci != null)
        {
            if (string.IsNullOrEmpty(uci.TeacherId))
                uci.TeacherId = teacher.Id;

            var anchor = await db.Enrollments.AsNoTracking()
                .Where(e => e.CourseId == uci.Id)
                .Select(e => new { e.Semester, e.Year })
                .FirstOrDefaultAsync(cancellationToken);
            if (anchor != null)
            {
                uci.Semester = anchor.Semester;
                uci.Year = anchor.Year;
            }
            else if (uci.Year == 0)
            {
                uci.Year = year;
                uci.Semester = sem;
            }
        }

        var curCourse = await db.Courses.FirstOrDefaultAsync(c => c.Code == DemoCourseCurrent, cancellationToken);
        if (curCourse == null)
        {
            curCourse = new Course
            {
                Code = DemoCourseCurrent,
                Name = "Introduction to Academic Analytics (Demo)",
                Credits = 3,
                DepartmentId = dept.Id,
                TeacherId = teacher.Id,
                Semester = sem,
                Year = year
            };
            db.Courses.Add(curCourse);
            await db.SaveChangesAsync(cancellationToken);
        }
        else
        {
            curCourse.TeacherId = teacher.Id;
            curCourse.DepartmentId = dept.Id;
            curCourse.Semester = sem;
            curCourse.Year = year;
        }

        var pastCourse = await db.Courses.FirstOrDefaultAsync(c => c.Code == DemoCoursePast, cancellationToken);
        if (pastCourse == null)
        {
            pastCourse = new Course
            {
                Code = DemoCoursePast,
                Name = "Study skills workshop (Demo — completed)",
                Credits = 1,
                DepartmentId = dept.Id,
                TeacherId = teacher.Id,
                Semester = pastSem,
                Year = pastYear
            };
            db.Courses.Add(pastCourse);
            await db.SaveChangesAsync(cancellationToken);
        }
        else
        {
            pastCourse.TeacherId = teacher.Id;
            pastCourse.DepartmentId = dept.Id;
            pastCourse.Semester = pastSem;
            pastCourse.Year = pastYear;
        }

        await db.SaveChangesAsync(cancellationToken);

        var studentUser = await userManager.FindByNameAsync("demo_student");
        if (studentUser == null)
        {
            studentUser = new User
            {
                UserName = "demo_student",
                Email = "demo.student@demo.aps",
                EmailConfirmed = true,
                FullName = "Demo Student",
                Role = UserRole.Student
            };
            var created = await userManager.CreateAsync(studentUser, pwd);
            if (!created.Succeeded)
            {
                logger.LogWarning(
                    "Demo roster: could not create demo_student: {Errors}",
                    string.Join("; ", created.Errors.Select(e => e.Description)));
                await db.SaveChangesAsync(cancellationToken);
                return;
            }
        }

        var student = await db.Students.FirstOrDefaultAsync(s => s.UserId == studentUser.Id, cancellationToken);
        if (student == null)
        {
            student = new Student
            {
                UserId = studentUser.Id,
                StudentNumber = "DEMO-001",
                FirstName = "Demo",
                LastName = "Student",
                Level = 2,
                GPA = 3.2m,
                DepartmentId = dept.Id
            };
            db.Students.Add(student);
            await db.SaveChangesAsync(cancellationToken);
        }

        await EnsureEnrollmentAsync(db, student.Id, curCourse.Id, sem, year, "Active", cancellationToken);
        await EnsureEnrollmentAsync(db, student.Id, pastCourse.Id, pastSem, pastYear, "Completed", cancellationToken);

        var hasSurvey = await db.StudentSocioAcademicProfiles.AnyAsync(p => p.StudentId == student.Id, cancellationToken);
        if (!hasSurvey)
        {
            var demoSurvey = new StudentPerformanceFeaturesDto
            {
                School = "GP",
                Sex = "F",
                Age = 18,
                Address = "U",
                Famsize = "LE3",
                Pstatus = "T",
                Medu = 2,
                Fedu = 2,
                Mjob = "other",
                Fjob = "other",
                Reason = "course",
                Guardian = "mother",
                Traveltime = 1,
                Studytime = 2,
                Failures = 0,
                Schoolsup = "no",
                Famsup = "yes",
                Paid = "no",
                Activities = "no",
                Nursery = "yes",
                Higher = "yes",
                Internet = "yes",
                Romantic = "no",
                Famrel = 4,
                Freetime = 3,
                Goout = 2,
                Dalc = 1,
                Walc = 1,
                Health = 4,
                Absences = 4,
                G1 = 11,
                G2 = 12
            };
            db.StudentSocioAcademicProfiles.Add(SocioAcademicMapping.ToEntity(student.Id, demoSurvey));
        }

        await db.SaveChangesAsync(cancellationToken);

        logger.LogInformation(
            "Demo roster ready. Logins: demo_teacher / demo_student — password from DataSeed:DemoPassword (default Demo@2026). Current term: {Sem} {Year}.",
            sem,
            year);
    }

    private static async Task BackfillCourseYearFromEnrollmentsAsync(ApplicationDbContext db, CancellationToken cancellationToken)
    {
        var needs = await db.Courses.Where(c => c.Year == 0).ToListAsync(cancellationToken);
        foreach (var c in needs)
        {
            var anchor = await db.Enrollments.AsNoTracking()
                .Where(e => e.CourseId == c.Id)
                .Select(e => new { e.Semester, e.Year })
                .FirstOrDefaultAsync(cancellationToken);
            if (anchor == null)
                continue;
            c.Year = anchor.Year;
            if (!string.IsNullOrWhiteSpace(anchor.Semester))
                c.Semester = anchor.Semester;
        }

        if (needs.Count > 0)
            await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task EnsureEnrollmentAsync(
        ApplicationDbContext db,
        string studentId,
        int courseId,
        string semester,
        int enrollYear,
        string status,
        CancellationToken cancellationToken)
    {
        var exists = await db.Enrollments.AnyAsync(
            e => e.StudentId == studentId && e.CourseId == courseId && e.Semester == semester && e.Year == enrollYear,
            cancellationToken);
        if (!exists)
        {
            db.Enrollments.Add(new Enrollment
            {
                StudentId = studentId,
                CourseId = courseId,
                Semester = semester,
                Year = enrollYear,
                Status = status
            });
        }
    }
}
