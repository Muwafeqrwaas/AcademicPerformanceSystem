using APS.Application.DTOs;
using APS.Application.Interfaces;

namespace APS.Application.Mapping;

/// <summary>Builds Python clustering inputs from the saved UCI survey (G3 from regression or fallback).</summary>
public static class ClusteringSurveyMapper
{
    public static StudentClusterFeaturesDto ToClusterFeaturesDto(StudentPerformanceFeaturesDto survey, float g3) =>
        new()
        {
            G1 = survey.G1,
            G2 = survey.G2,
            G3 = Math.Clamp(g3, 0f, 20f),
            Studytime = survey.Studytime,
            Failures = survey.Failures,
            Goout = survey.Goout,
            Dalc = survey.Dalc,
            Walc = survey.Walc,
            Absences = survey.Absences,
        };
}
