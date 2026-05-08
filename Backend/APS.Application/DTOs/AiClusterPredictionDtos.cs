namespace APS.Application.DTOs;

/// <summary>Minimal UCI-style inputs required for clustering features (matches Python /predict).</summary>
public class StudentClusterFeaturesDto
{
    public float G1 { get; set; }
    public float G2 { get; set; }
    public float G3 { get; set; }
    public float Studytime { get; set; } = 2;
    public float Failures { get; set; }
    public float Goout { get; set; } = 3;
    public float Dalc { get; set; } = 1;
    public float Walc { get; set; } = 1;
    public float Absences { get; set; }
}

/// <summary>Response shape aligned with FastAPI /predict (camelCase JSON).</summary>
public class StudentClusterPredictionResultDto
{
    public string ClusterLabel { get; set; } = "Unknown";
    public int ClusterId { get; set; } = -1;
    public double Confidence { get; set; }
    public bool IsBorderline { get; set; }
    public int? KmeansClusterId { get; set; }
    public int? FcmRawClusterId { get; set; }
    public List<string> Recommendations { get; set; } = new();
    public Dictionary<string, double>? EngineeredFeatures { get; set; }
    public string Source { get; set; } = "fallback";

    /// <summary>Optional diagnostics when Python clustering pipeline is used.</summary>
    public int? OptimalK { get; set; }
    public int? TrainingSampleCount { get; set; }
    public double? TrainingSilhouette { get; set; }
    public double? TrainingDaviesBouldin { get; set; }
    public List<string>? PipelineStepSummary { get; set; }
}
