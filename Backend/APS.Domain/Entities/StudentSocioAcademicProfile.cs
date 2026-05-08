using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace APS.Domain.Entities;

/// <summary>
/// Mirrors UCI student_data.csv attributes (except G3 label) for ML features and clustering.
/// </summary>
public class StudentSocioAcademicProfile
{
    [Key]
    [ForeignKey(nameof(Student))]
    public string StudentId { get; set; } = string.Empty;

    public virtual Student Student { get; set; } = null!;

    public string School { get; set; } = "GP";
    public string Sex { get; set; } = "F";
    public float Age { get; set; } = 18;
    public string Address { get; set; } = "U";
    public string Famsize { get; set; } = "GT3";
    public string Pstatus { get; set; } = "A";
    public float Medu { get; set; }
    public float Fedu { get; set; }
    public string Mjob { get; set; } = "other";
    public string Fjob { get; set; } = "other";
    public string Reason { get; set; } = "course";
    public string Guardian { get; set; } = "mother";
    public float Traveltime { get; set; }
    public float Studytime { get; set; }
    public float Failures { get; set; }
    public string Schoolsup { get; set; } = "no";
    public string Famsup { get; set; } = "yes";
    public string Paid { get; set; } = "no";
    public string Activities { get; set; } = "no";
    public string Nursery { get; set; } = "yes";
    public string Higher { get; set; } = "yes";
    public string Internet { get; set; } = "no";
    public string Romantic { get; set; } = "no";
    public float Famrel { get; set; } = 4;
    public float Freetime { get; set; } = 3;
    public float Goout { get; set; } = 3;
    public float Dalc { get; set; } = 1;
    public float Walc { get; set; } = 1;
    public float Health { get; set; } = 3;
    public float Absences { get; set; }
    /// <summary>UCI scale ~0–20 (first period grade).</summary>
    public float G1 { get; set; }
    /// <summary>UCI scale ~0–20 (second period grade).</summary>
    public float G2 { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
