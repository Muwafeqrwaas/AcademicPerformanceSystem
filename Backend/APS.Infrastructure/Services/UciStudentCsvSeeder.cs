using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using APS.Application.Interfaces;
using APS.Domain.Entities;
using APS.Domain.Enums;
using APS.Infrastructure.Data;

namespace APS.Infrastructure.Services;

/// <summary>
/// Imports UCI student_data.csv: Identity users + Students with realistic Arabic names,
/// demo department/course/exams, enrollments, and Grade rows (G1–G3 on 0–100 scale) for dashboard analytics.
/// </summary>
public static partial class UciStudentCsvSeeder
{
    private const string DemoPassword = "DemoUci@2026";
    private const string DeptCode = "UCI-DEMO";
    private const string CourseCode = "UCI-PERF";
    private const string EnrollSemester = "UCI-2024";
    private const int EnrollYear = 2024;

    [GeneratedRegex(@"^UCI-(\d+)$", RegexOptions.CultureInvariant)]
    private static partial Regex UciStudentNumberRegex();

    public static async Task TrySeedFromCsvAsync(
        IServiceProvider services,
        IHostEnvironment env,
        IConfiguration configuration,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        if (!configuration.GetValue("DataSeed:ImportUciRowsIfNoStudents", false))
            return;

        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var gpaSvc = scope.ServiceProvider.GetRequiredService<IGpaComputationService>();

        if (await db.Students.AsNoTracking().AnyAsync(s => s.StudentNumber.StartsWith("UCI-"), cancellationToken))
        {
            logger.LogInformation("UCI CSV seed skipped: UCI demo students already exist.");
            return;
        }

        var maxRows = configuration.GetValue("DataSeed:MaxRows", 400);
        var csvRelative = configuration["DataSeed:CsvRelativePath"] ?? Path.Combine("Data", "student_data.csv");
        var csvPath = Path.Combine(env.ContentRootPath, csvRelative);

        if (!File.Exists(csvPath))
        {
            logger.LogWarning("UCI CSV seed skipped: file not found at {Path}", csvPath);
            return;
        }

        var lines = await File.ReadAllLinesAsync(csvPath, cancellationToken);
        if (lines.Length < 2)
        {
            logger.LogWarning("UCI CSV seed skipped: not enough lines in {Path}", csvPath);
            return;
        }

        var header = lines[0].Split(',', StringSplitOptions.TrimEntries);
        if (header.Length < 33)
        {
            logger.LogWarning("UCI CSV seed skipped: unexpected header column count {Count}", header.Length);
            return;
        }

        var infra = await EnsureUciDemoInfrastructureAsync(db, cancellationToken);

        var seeded = 0;
        for (var i = 1; i < lines.Length && seeded < maxRows; i++)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var line = lines[i].Trim();
            if (string.IsNullOrEmpty(line)) continue;

            var parts = line.Split(',', StringSplitOptions.TrimEntries);
            if (parts.Length < 33)
            {
                logger.LogDebug("Skipping row {Row}: expected 33 columns, got {Count}", i, parts.Length);
                continue;
            }

            if (!TryParseUciRow(parts, out var row))
                continue;

            var username = $"uci_{i:D4}";
            var email = $"uci_{i:D4}@students.demo.aps";

            if (await userManager.FindByNameAsync(username) != null)
                continue;

            var (first, last, full) = RealisticStudentNameGenerator.ForRow(i, row.Sex);

            var user = new User
            {
                UserName = username,
                Email = email,
                EmailConfirmed = true,
                FullName = full,
                Role = UserRole.Student,
                IsActive = true,
                SecurityStamp = Guid.NewGuid().ToString(),
            };

            var create = await userManager.CreateAsync(user, DemoPassword);
            if (!create.Succeeded)
            {
                logger.LogWarning(
                    "Failed to create demo user {User}: {Errors}",
                    username,
                    string.Join("; ", create.Errors.Select(e => e.Description)));
                continue;
            }

            var level = Math.Clamp((int)Math.Round(row.Age) - 14, 1, 4);
            var student = new Student
            {
                UserId = user.Id,
                StudentNumber = $"UCI-{i:D5}",
                FirstName = first,
                LastName = last,
                Level = level,
                DepartmentId = infra.DepartmentId,
                GPA = 0
            };

            db.Students.Add(student);
            await db.SaveChangesAsync(cancellationToken);

            await AddEnrollmentAndGradesAsync(db, student.Id, row, infra, i, cancellationToken);
            seeded++;
        }

        if (seeded > 0)
        {
            await gpaSvc.RecalculateAllAsync(cancellationToken);
            logger.LogInformation(
                "Seeded {Count} UCI students with grades & enrollments. Example login: {ExampleUser} / {Pwd}",
                seeded,
                "uci_0001",
                DemoPassword);
        }
        else
        {
            logger.LogWarning("UCI CSV seed produced zero students (check CSV format or existing users).");
        }
    }

    /// <summary>Fills grades/enrollment for existing UCI-* students that have no grade rows yet.</summary>
    public static async Task TryBackfillUciGradesAsync(
        IServiceProvider services,
        IHostEnvironment env,
        IConfiguration configuration,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        if (!configuration.GetValue("DataSeed:BackfillUciGradesIfMissing", true))
            return;

        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var gpaSvc = scope.ServiceProvider.GetRequiredService<IGpaComputationService>();

        var csvRelative = configuration["DataSeed:CsvRelativePath"] ?? Path.Combine("Data", "student_data.csv");
        var csvPath = Path.Combine(env.ContentRootPath, csvRelative);
        if (!File.Exists(csvPath))
        {
            logger.LogWarning("UCI backfill skipped: CSV not found at {Path}", csvPath);
            return;
        }

        var lines = await File.ReadAllLinesAsync(csvPath, cancellationToken);
        if (lines.Length < 2) return;

        var infra = await EnsureUciDemoInfrastructureAsync(db, cancellationToken);

        var uciStudents = await db.Students
            .Include(s => s.User)
            .Where(s => !s.IsArchived && s.StudentNumber.StartsWith("UCI-"))
            .ToListAsync(cancellationToken);

        var filled = 0;
        var renamed = 0;
        foreach (var st in uciStudents)
        {
            var m = UciStudentNumberRegex().Match(st.StudentNumber);
            if (!m.Success || !int.TryParse(m.Groups[1].Value, out var rowIdx)) continue;
            if (rowIdx < 1 || rowIdx >= lines.Length) continue;

            var parts = lines[rowIdx].Trim().Split(',', StringSplitOptions.TrimEntries);
            if (parts.Length < 33 || !TryParseUciRow(parts, out var row)) continue;

            var legacyName = st.FirstName == "Student" && LegacyLastNameRegex().IsMatch(st.LastName);
            if (legacyName)
            {
                var (first, last, full) = RealisticStudentNameGenerator.ForRow(rowIdx, row.Sex);
                st.FirstName = first;
                st.LastName = last;
                if (st.User != null)
                    st.User.FullName = full;
                renamed++;
            }

            var hasGrades = await db.Grades.AsNoTracking().AnyAsync(g => g.StudentId == st.Id, cancellationToken);
            if (!hasGrades)
            {
                await AddEnrollmentAndGradesAsync(db, st.Id, row, infra, rowIdx, cancellationToken);
                filled++;
            }
        }

        if (filled > 0 || renamed > 0)
        {
            await db.SaveChangesAsync(cancellationToken);
            await gpaSvc.RecalculateAllAsync(cancellationToken);
            logger.LogInformation("UCI backfill: grades added for {G} students, names refreshed for {N} students.", filled, renamed);
        }
    }

    [GeneratedRegex(@"^#\d+$", RegexOptions.CultureInvariant)]
    private static partial Regex LegacyLastNameRegex();

    private static async Task<UciDemoInfrastructure> EnsureUciDemoInfrastructureAsync(
        ApplicationDbContext db,
        CancellationToken cancellationToken)
    {
        var dept = await db.Departments.FirstOrDefaultAsync(d => d.Code == DeptCode, cancellationToken);
        if (dept == null)
        {
            dept = new Department { Name = "UCI Demo Cohort", Code = DeptCode };
            db.Departments.Add(dept);
            await db.SaveChangesAsync(cancellationToken);
        }

        var course = await db.Courses.FirstOrDefaultAsync(c => c.Code == CourseCode, cancellationToken);
        if (course == null)
        {
            course = new Course
            {
                Code = CourseCode,
                Name = "Student performance (UCI dataset)",
                Credits = 3,
                DepartmentId = dept.Id,
                Semester = EnrollSemester,
                Year = EnrollYear
            };
            db.Courses.Add(course);
            await db.SaveChangesAsync(cancellationToken);
        }
        else if (course.Year != EnrollYear || course.Semester != EnrollSemester)
        {
            course.Year = EnrollYear;
            course.Semester = EnrollSemester;
            await db.SaveChangesAsync(cancellationToken);
        }

        var titles = new[] { "Period assessment G1", "Period assessment G2", "Final grade G3" };
        var baseDates = new[]
        {
            new DateTime(2024, 2, 15),
            new DateTime(2024, 4, 20),
            new DateTime(2024, 6, 10)
        };

        var exams = new List<Exam>();
        for (var k = 0; k < 3; k++)
        {
            var ex = await db.Exams.FirstOrDefaultAsync(
                e => e.CourseId == course.Id && e.Title == titles[k],
                cancellationToken);
            if (ex == null)
            {
                ex = new Exam
                {
                    CourseId = course.Id,
                    Title = titles[k],
                    ExamDate = baseDates[k],
                    TotalMarks = 100,
                    Type = k < 2 ? "Period" : "Final"
                };
                db.Exams.Add(ex);
                await db.SaveChangesAsync(cancellationToken);
            }

            exams.Add(ex);
        }

        return new UciDemoInfrastructure(dept.Id, course.Id, exams[0].Id, exams[1].Id, exams[2].Id);
    }

    private static async Task AddEnrollmentAndGradesAsync(
        ApplicationDbContext db,
        string studentId,
        UciRow row,
        UciDemoInfrastructure infra,
        int csvRowIndex,
        CancellationToken cancellationToken)
    {
        var enrolled = await db.Enrollments.AnyAsync(
            e => e.StudentId == studentId && e.CourseId == infra.CourseId && e.Semester == EnrollSemester && e.Year == EnrollYear,
            cancellationToken);
        if (!enrolled)
        {
            db.Enrollments.Add(new Enrollment
            {
                StudentId = studentId,
                CourseId = infra.CourseId,
                Semester = EnrollSemester,
                Year = EnrollYear,
                Status = "Active"
            });
        }

        static decimal ToScore100(float g20) => Math.Round((decimal)g20 * 5m, 2, MidpointRounding.AwayFromZero);

        var g1 = ToScore100(row.G1);
        var g2 = ToScore100(row.G2);
        var g3 = ToScore100(row.G3);

        var examIds = new[] { infra.ExamG1Id, infra.ExamG2Id, infra.ExamG3Id };
        var scores = new[] { g1, g2, g3 };
        var baseGraded = new DateTime(2024, 2, 10).AddDays((csvRowIndex % 90));

        for (var j = 0; j < 3; j++)
        {
            var exists = await db.Grades.AnyAsync(
                g => g.StudentId == studentId && g.ExamId == examIds[j],
                cancellationToken);
            if (exists) continue;

            db.Grades.Add(new Grade
            {
                StudentId = studentId,
                CourseId = infra.CourseId,
                ExamId = examIds[j],
                Score = scores[j],
                MaxScore = 100,
                GradedAt = baseGraded.AddMonths(j * 2).AddHours(csvRowIndex % 20),
                GradedBy = "UCI-Import"
            });
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    private static bool TryParseUciRow(string[] parts, out UciRow row)
    {
        row = default!;
        if (!float.TryParse(parts[2], NumberStyles.Float, CultureInfo.InvariantCulture, out var age)
            || !float.TryParse(parts[30], NumberStyles.Float, CultureInfo.InvariantCulture, out var g1)
            || !float.TryParse(parts[31], NumberStyles.Float, CultureInfo.InvariantCulture, out var g2)
            || !float.TryParse(parts[32], NumberStyles.Float, CultureInfo.InvariantCulture, out var g3))
            return false;

        row = new UciRow(parts[1], age, g1, g2, g3);
        return true;
    }

    private readonly record struct UciRow(string Sex, float Age, float G1, float G2, float G3);

    private readonly record struct UciDemoInfrastructure(
        int DepartmentId,
        int CourseId,
        int ExamG1Id,
        int ExamG2Id,
        int ExamG3Id);
}
