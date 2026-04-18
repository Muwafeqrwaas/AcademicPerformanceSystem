using System.Diagnostics;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.ML;
using Microsoft.ML.Data;
using Microsoft.ML.Transforms;
using Microsoft.ML.Trainers.FastTree;
using APS.Application.Interfaces;

namespace APS.Infrastructure.MachineLearning;

/// <summary>
/// Trains a regression model on the UCI student performance CSV (G3 as label),
/// aligned with typical Kaggle workflows: categorical encoding + FastTree regression.
/// </summary>
public sealed class StudentPerformancePredictionService : IStudentPerformancePredictionService
{
    private readonly IHostEnvironment _env;
    private readonly ILogger<StudentPerformancePredictionService>? _logger;
    private readonly MLContext _ml = new(seed: 1);
    private ITransformer? _model;
    private PredictionEngine<UciStudentData, G3ScorePrediction>? _engine;
    private StudentPerformanceMetricsDto? _metrics;

    public StudentPerformancePredictionService(IHostEnvironment env, ILogger<StudentPerformancePredictionService>? logger = null)
    {
        _env = env;
        _logger = logger;
    }

    public bool IsModelReady => _model != null && _engine != null;
    public StudentPerformanceMetricsDto? Metrics => _metrics;

    public Task EnsureModelTrainedAsync(CancellationToken cancellationToken = default)
    {
        if (IsModelReady) return Task.CompletedTask;

        var csvPath = Path.Combine(_env.ContentRootPath, "Data", "student_data.csv");
        if (!File.Exists(csvPath))
            throw new FileNotFoundException("student_data.csv not found", csvPath);

        var modelDir = Path.Combine(_env.ContentRootPath, "Data", "Models");
        Directory.CreateDirectory(modelDir);
        var modelPath = Path.Combine(modelDir, "g3_fasttree.zip");

        if (File.Exists(modelPath))
        {
            _model = _ml.Model.Load(modelPath, out _);
            _engine = _ml.Model.CreatePredictionEngine<UciStudentData, G3ScorePrediction>(_model);
            return Task.CompletedTask;
        }

        cancellationToken.ThrowIfCancellationRequested();

        var data = _ml.Data.LoadFromTextFile<UciStudentData>(csvPath, hasHeader: true, separatorChar: ',');
        var split = _ml.Data.TrainTestSplit(data, testFraction: 0.2);

        var categorical = new[]
        {
            nameof(UciStudentData.School), nameof(UciStudentData.Sex), nameof(UciStudentData.Address),
            nameof(UciStudentData.Famsize), nameof(UciStudentData.Pstatus), nameof(UciStudentData.Mjob),
            nameof(UciStudentData.Fjob), nameof(UciStudentData.Reason), nameof(UciStudentData.Guardian),
            nameof(UciStudentData.Schoolsup), nameof(UciStudentData.Famsup), nameof(UciStudentData.Paid),
            nameof(UciStudentData.Activities), nameof(UciStudentData.Nursery), nameof(UciStudentData.Higher),
            nameof(UciStudentData.Internet), nameof(UciStudentData.Romantic)
        };

        var numeric = new[]
        {
            nameof(UciStudentData.Age), nameof(UciStudentData.Medu), nameof(UciStudentData.Fedu),
            nameof(UciStudentData.Traveltime), nameof(UciStudentData.Studytime), nameof(UciStudentData.Failures),
            nameof(UciStudentData.Famrel), nameof(UciStudentData.Freetime), nameof(UciStudentData.Goout),
            nameof(UciStudentData.Dalc), nameof(UciStudentData.Walc), nameof(UciStudentData.Health),
            nameof(UciStudentData.Absences), nameof(UciStudentData.G1), nameof(UciStudentData.G2)
        };

        // Single estimator encodes all categoricals in one pass (chaining multiple OneHotEncoding breaks the schema).
        var categoricalPairs = categorical
            .Select(c => new InputOutputColumnPair(c + "Enc", c))
            .ToArray();

        var pipeline = _ml.Transforms.Categorical.OneHotEncoding(
                categoricalPairs,
                OneHotEncodingEstimator.OutputKind.Indicator)
            .Append(_ml.Transforms.Concatenate("Features",
                categorical.Select(c => c + "Enc").Concat(numeric).ToArray()))
            .Append(_ml.Regression.Trainers.FastTree(
                labelColumnName: nameof(UciStudentData.G3),
                featureColumnName: "Features",
                numberOfLeaves: 20,
                numberOfTrees: 100,
                minimumExampleCountPerLeaf: 5));

        var sw = Stopwatch.StartNew();
        _model = pipeline.Fit(split.TrainSet);
        sw.Stop();
        _logger?.LogInformation("ML training finished in {Ms} ms", sw.ElapsedMilliseconds);

        var testPredictions = _model.Transform(split.TestSet);
        var m = _ml.Regression.Evaluate(testPredictions, labelColumnName: nameof(UciStudentData.G3));
        _metrics = new StudentPerformanceMetricsDto
        {
            Rsquared = m.RSquared,
            RootMeanSquaredError = m.RootMeanSquaredError,
            MeanAbsoluteError = m.MeanAbsoluteError
        };

        _ml.Model.Save(_model, split.TrainSet.Schema, modelPath);
        _engine = _ml.Model.CreatePredictionEngine<UciStudentData, G3ScorePrediction>(_model);

        return Task.CompletedTask;
    }

    public GradePredictionResultDto Predict(StudentPerformanceFeaturesDto input)
    {
        if (_engine == null)
            throw new InvalidOperationException("Model not loaded");

        var row = new UciStudentData
        {
            School = input.School,
            Sex = input.Sex,
            Age = input.Age,
            Address = input.Address,
            Famsize = input.Famsize,
            Pstatus = input.Pstatus,
            Medu = input.Medu,
            Fedu = input.Fedu,
            Mjob = input.Mjob,
            Fjob = input.Fjob,
            Reason = input.Reason,
            Guardian = input.Guardian,
            Traveltime = input.Traveltime,
            Studytime = input.Studytime,
            Failures = input.Failures,
            Schoolsup = input.Schoolsup,
            Famsup = input.Famsup,
            Paid = input.Paid,
            Activities = input.Activities,
            Nursery = input.Nursery,
            Higher = input.Higher,
            Internet = input.Internet,
            Romantic = input.Romantic,
            Famrel = input.Famrel,
            Freetime = input.Freetime,
            Goout = input.Goout,
            Dalc = input.Dalc,
            Walc = input.Walc,
            Health = input.Health,
            Absences = input.Absences,
            G1 = input.G1,
            G2 = input.G2,
            G3 = 0
        };

        var p = _engine.Predict(row);
        return new GradePredictionResultDto { PredictedFinalGradeG3 = p.Score };
    }

    private sealed class UciStudentData
    {
        [LoadColumn(0)] public string School { get; set; } = "";
        [LoadColumn(1)] public string Sex { get; set; } = "";
        [LoadColumn(2)] public float Age { get; set; }
        [LoadColumn(3)] public string Address { get; set; } = "";
        [LoadColumn(4)] public string Famsize { get; set; } = "";
        [LoadColumn(5)] public string Pstatus { get; set; } = "";
        [LoadColumn(6)] public float Medu { get; set; }
        [LoadColumn(7)] public float Fedu { get; set; }
        [LoadColumn(8)] public string Mjob { get; set; } = "";
        [LoadColumn(9)] public string Fjob { get; set; } = "";
        [LoadColumn(10)] public string Reason { get; set; } = "";
        [LoadColumn(11)] public string Guardian { get; set; } = "";
        [LoadColumn(12)] public float Traveltime { get; set; }
        [LoadColumn(13)] public float Studytime { get; set; }
        [LoadColumn(14)] public float Failures { get; set; }
        [LoadColumn(15)] public string Schoolsup { get; set; } = "";
        [LoadColumn(16)] public string Famsup { get; set; } = "";
        [LoadColumn(17)] public string Paid { get; set; } = "";
        [LoadColumn(18)] public string Activities { get; set; } = "";
        [LoadColumn(19)] public string Nursery { get; set; } = "";
        [LoadColumn(20)] public string Higher { get; set; } = "";
        [LoadColumn(21)] public string Internet { get; set; } = "";
        [LoadColumn(22)] public string Romantic { get; set; } = "";
        [LoadColumn(23)] public float Famrel { get; set; }
        [LoadColumn(24)] public float Freetime { get; set; }
        [LoadColumn(25)] public float Goout { get; set; }
        [LoadColumn(26)] public float Dalc { get; set; }
        [LoadColumn(27)] public float Walc { get; set; }
        [LoadColumn(28)] public float Health { get; set; }
        [LoadColumn(29)] public float Absences { get; set; }
        [LoadColumn(30)] public float G1 { get; set; }
        [LoadColumn(31)] public float G2 { get; set; }
        [LoadColumn(32)] public float G3 { get; set; }
    }

    private sealed class G3ScorePrediction
    {
        [ColumnName("Score")]
        public float Score { get; set; }
    }
}
