using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;
using APS.Domain.Entities;
using APS.Infrastructure.Data;

JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear();

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// Dependency Injection
builder.Services.AddScoped<APS.Application.Interfaces.IStudentService, APS.Infrastructure.Services.StudentService>();
builder.Services.AddScoped<APS.Application.Interfaces.IGpaComputationService, APS.Infrastructure.Services.GpaComputationService>();
builder.Services.AddScoped<APS.Application.Interfaces.IAuditService, APS.Infrastructure.Services.AuditService>();
builder.Services.AddSingleton<APS.Application.Interfaces.IStudentPerformancePredictionService, APS.Infrastructure.MachineLearning.StudentPerformancePredictionService>();
builder.Services.AddHttpClient("AiService", (sp, client) =>
{
    var baseUrl = sp.GetRequiredService<IConfiguration>()["AiService:BaseUrl"] ?? "http://localhost:8000/";
    if (!baseUrl.EndsWith('/'))
        baseUrl += "/";
    client.BaseAddress = new Uri(baseUrl);
    client.Timeout = TimeSpan.FromSeconds(30);
});
builder.Services.AddScoped<APS.Application.Interfaces.IAiPredictionService, APS.Infrastructure.Services.AiPredictionService>();

// Swagger configuration with JWT support
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "Academic Performance API", Version = "v1" });
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        In = ParameterLocation.Header,
        Description = "Please enter a valid token",
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        BearerFormat = "JWT",
        Scheme = "Bearer"
    });
    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            new string[]{}
        }
    });
});

// Database configuration
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"),
    b => b.MigrationsAssembly("APS.Infrastructure")));

// Identity configuration
builder.Services.AddIdentity<User, IdentityRole>(options => {
    options.Password.RequireDigit = true;
    options.Password.RequireLowercase = true;
    options.Password.RequireUppercase = false;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequiredLength = 8;
    options.User.RequireUniqueEmail = true;
})
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();

// Authentication & JWT configuration
builder.Services.AddAuthentication(options => {
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options => {
    options.SaveToken = true;
    options.RequireHttpsMetadata = false;
    options.TokenValidationParameters = new TokenValidationParameters()
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidAudience = builder.Configuration["Jwt:Audience"],
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!))
    };
});

// CORS configuration (allow React app)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp",
        builder => builder.AllowAnyOrigin()
                          .AllowAnyMethod()
                          .AllowAnyHeader());
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseCors("AllowReactApp");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

using (var scope = app.Services.CreateScope())
{
    var predictor = scope.ServiceProvider.GetRequiredService<APS.Application.Interfaces.IStudentPerformancePredictionService>();
    await predictor.EnsureModelTrainedAsync();
}

await APS.Infrastructure.Services.UciStudentCsvSeeder.TrySeedFromCsvAsync(
    app.Services,
    app.Environment,
    app.Configuration,
    app.Logger);

await APS.Infrastructure.Services.UciStudentCsvSeeder.TryBackfillUciGradesAsync(
    app.Services,
    app.Environment,
    app.Configuration,
    app.Logger);

await APS.Infrastructure.Services.DemoRosterSeeder.TryEnsureDemoAccountsAsync(
    app.Services,
    app.Configuration,
    app.Logger);

app.Run();
