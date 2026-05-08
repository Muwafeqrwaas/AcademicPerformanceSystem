using APS.Application.Interfaces;
using APS.Domain.Entities;

namespace APS.Application.Mapping;

public static class SocioAcademicMapping
{
    public static StudentPerformanceFeaturesDto ToFeaturesDto(this StudentSocioAcademicProfile p) => new()
    {
        School = p.School,
        Sex = p.Sex,
        Age = p.Age,
        Address = p.Address,
        Famsize = p.Famsize,
        Pstatus = p.Pstatus,
        Medu = p.Medu,
        Fedu = p.Fedu,
        Mjob = p.Mjob,
        Fjob = p.Fjob,
        Reason = p.Reason,
        Guardian = p.Guardian,
        Traveltime = p.Traveltime,
        Studytime = p.Studytime,
        Failures = p.Failures,
        Schoolsup = p.Schoolsup,
        Famsup = p.Famsup,
        Paid = p.Paid,
        Activities = p.Activities,
        Nursery = p.Nursery,
        Higher = p.Higher,
        Internet = p.Internet,
        Romantic = p.Romantic,
        Famrel = p.Famrel,
        Freetime = p.Freetime,
        Goout = p.Goout,
        Dalc = p.Dalc,
        Walc = p.Walc,
        Health = p.Health,
        Absences = p.Absences,
        G1 = p.G1,
        G2 = p.G2
    };

    public static StudentSocioAcademicProfile ToEntity(string studentId, StudentPerformanceFeaturesDto d) => new()
    {
        StudentId = studentId,
        School = d.School,
        Sex = d.Sex,
        Age = d.Age,
        Address = d.Address,
        Famsize = d.Famsize,
        Pstatus = d.Pstatus,
        Medu = d.Medu,
        Fedu = d.Fedu,
        Mjob = d.Mjob,
        Fjob = d.Fjob,
        Reason = d.Reason,
        Guardian = d.Guardian,
        Traveltime = d.Traveltime,
        Studytime = d.Studytime,
        Failures = d.Failures,
        Schoolsup = d.Schoolsup,
        Famsup = d.Famsup,
        Paid = d.Paid,
        Activities = d.Activities,
        Nursery = d.Nursery,
        Higher = d.Higher,
        Internet = d.Internet,
        Romantic = d.Romantic,
        Famrel = d.Famrel,
        Freetime = d.Freetime,
        Goout = d.Goout,
        Dalc = d.Dalc,
        Walc = d.Walc,
        Health = d.Health,
        Absences = d.Absences,
        G1 = d.G1,
        G2 = d.G2
    };
}
