using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using APS.Domain.Entities;

namespace APS.Infrastructure.Data
{
    public class ApplicationDbContext : IdentityDbContext<User>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<Student> Students { get; set; }
        public DbSet<Teacher> Teachers { get; set; }
        public DbSet<Department> Departments { get; set; }
        public DbSet<Course> Courses { get; set; }
        public DbSet<Enrollment> Enrollments { get; set; }
        public DbSet<Exam> Exams { get; set; }
        public DbSet<Question> Questions { get; set; }
        public DbSet<Grade> Grades { get; set; }
        public DbSet<GPA_Record> GPA_Records { get; set; }
        public DbSet<AIRecommendation> AIRecommendations { get; set; }
        public DbSet<RiskAssessment> RiskAssessments { get; set; }
        public DbSet<AuditLog> AuditLogs { get; set; }
        public DbSet<Notification> Notifications { get; set; }
        public DbSet<StudentSocioAcademicProfile> StudentSocioAcademicProfiles { get; set; }

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            // Fluent API configurations if needed
            
            builder.Entity<Student>()
                .Property(s => s.GPA)
                .HasPrecision(3, 2);

            builder.Entity<Grade>()
                .Property(g => g.Score)
                .HasPrecision(5, 2);

            builder.Entity<Grade>()
                .Property(g => g.MaxScore)
                .HasPrecision(5, 2);

            builder.Entity<GPA_Record>()
                .Property(g => g.GPA)
                .HasPrecision(3, 2);

            builder.Entity<GPA_Record>()
                .Property(g => g.CGPA)
                .HasPrecision(3, 2);

            builder.Entity<Exam>()
                .Property(e => e.TotalMarks)
                .HasPrecision(5, 2);

            builder.Entity<Question>()
                .Property(q => q.Points)
                .HasPrecision(5, 2);

            // Configure relationships
            builder.Entity<Enrollment>()
                .HasOne(e => e.Student)
                .WithMany(s => s.Enrollments)
                .HasForeignKey(e => e.StudentId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<Grade>()
                .HasOne(g => g.Student)
                .WithMany(s => s.Grades)
                .HasForeignKey(g => g.StudentId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<StudentSocioAcademicProfile>()
                .HasOne(p => p.Student)
                .WithOne(s => s.SocioAcademicProfile)
                .HasForeignKey<StudentSocioAcademicProfile>(p => p.StudentId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
