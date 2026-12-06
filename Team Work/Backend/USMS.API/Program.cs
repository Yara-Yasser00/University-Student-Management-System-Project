using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;

var builder = WebApplication.CreateBuilder(args);

// ---------- Database ----------
builder.Services.AddDbContext<UsmsDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("Usms")));

// ---------- JSON: camelCase, enums as text, section 1 date formats ----------
builder.Services.ConfigureHttpJsonOptions(o => JsonSetup.Apply(o.SerializerOptions));
builder.Services.AddControllers()
    .AddJsonOptions(o => JsonSetup.Apply(o.JsonSerializerOptions))
    .ConfigureApiBehaviorOptions(o =>
    {
        // Model binding errors (bad JSON, wrong types) answer 400 validation_error.
        o.InvalidModelStateResponseFactory = context =>
        {
            var fieldErrors = new Dictionary<string, string>();
            foreach (var (key, entry) in context.ModelState)
            {
                if (entry.Errors.Count == 0) continue;
                var field = key.StartsWith("$.") ? key[2..] : key;
                if (field.Length > 0) field = char.ToLowerInvariant(field[0]) + field[1..];
                var error = entry.Errors[0];
                // JSON reader errors carry parser details; send a plain sentence instead.
                var isJsonError = error.Exception is not null || error.ErrorMessage.Contains("Path: $");
                if (field is "" or "$")
                    field = "body";
                else if (field is "request" or "body" && context.ModelState.Count > 1)
                    continue; // "the body is required" duplicates the real field error
                fieldErrors[field] = isJsonError || string.IsNullOrEmpty(error.ErrorMessage)
                    ? "The value is not valid."
                    : error.ErrorMessage;
            }
            return new BadRequestObjectResult(new ErrorResponse
            {
                Code = ErrorCodes.ValidationError,
                Message = "Please correct the highlighted fields.",
                FieldErrors = fieldErrors
            });
        };
    });

// ---------- CORS for the Angular dev server ----------
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? ["http://localhost:4200"];
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .WithOrigins(allowedOrigins)
    .AllowAnyHeader()
    .AllowAnyMethod()));

// ---------- Authentication: JWT, 8 hours, no refresh ----------
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection("Jwt"));
var jwt = builder.Configuration.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
if (string.IsNullOrWhiteSpace(jwt.Key) || Encoding.UTF8.GetByteCount(jwt.Key) < 32)
    throw new InvalidOperationException("Jwt:Key must be set (at least 32 bytes).");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false;
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero,
            NameClaimType = ClaimNames.LoginId,
            RoleClaimType = ClaimNames.Role
        };
        o.Events = new JwtBearerEvents
        {
            // 401 unauthorized: no token, bad token or expired token.
            OnChallenge = async context =>
            {
                context.HandleResponse();
                await ErrorResponse.WriteAsync(context.HttpContext, StatusCodes.Status401Unauthorized, new ErrorResponse
                {
                    Code = ErrorCodes.Unauthorized,
                    Message = "Please sign in."
                });
            },
            // 403 forbidden: signed in with the wrong role.
            OnForbidden = context => ErrorResponse.WriteAsync(context.HttpContext, StatusCodes.Status403Forbidden,
                ErrorResponse.From(ApiException.Forbidden()))
        };
    });
builder.Services.AddAuthorization();

// ---------- Services ----------
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, CurrentUser>();
builder.Services.AddScoped<IPasswordHasher<UserAccount>, PasswordHasher<UserAccount>>();
builder.Services.AddSingleton<TokenService>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<PermissionService>();
builder.Services.AddScoped<NotificationService>();
builder.Services.AddScoped<NotificationSender>();
builder.Services.AddScoped<StudentLevelService>();
builder.Services.AddScoped<LookupService>();
builder.Services.AddScoped<ProfileService>();
builder.Services.AddScoped<TermService>();
builder.Services.AddScoped<AcademicRecordService>();
builder.Services.AddScoped<AttendanceService>();
builder.Services.AddScoped<DeprivationService>();
builder.Services.AddScoped<MarkSheetService>();
builder.Services.AddScoped<CreditLimitService>();
builder.Services.AddScoped<RegistrationPeriodService>();
builder.Services.AddScoped<SchedulePublicationService>();
builder.Services.AddScoped<ClassSessionGenerator>();
builder.Services.AddScoped<ExamConflictService>();
builder.Services.AddScoped<SuccessRateService>();
builder.Services.AddScoped<NewPersonService>();
builder.Services.AddScoped<USMS.API.Services.Students.StudentContextService>();
builder.Services.AddScoped<USMS.API.Services.Students.StudentRegistrationService>();
builder.Services.AddScoped<USMS.API.Services.Students.StudentPagesService>();
builder.Services.AddScoped<USMS.API.Services.Instructors.InstructorContextService>();
builder.Services.AddScoped<USMS.API.Services.Instructors.InstructorAdvisingService>();
builder.Services.AddScoped<USMS.API.Services.Instructors.InstructorPagesService>();
builder.Services.AddScoped<USMS.API.Services.Instructors.InstructorAttendanceService>();
builder.Services.AddScoped<USMS.API.Services.Instructors.InstructorGradebookService>();
builder.Services.AddScoped<USMS.API.Services.Colleges.CollegeDashboardService>();
builder.Services.AddScoped<USMS.API.Services.Colleges.CollegeStudentService>();
builder.Services.AddScoped<USMS.API.Services.Colleges.CollegeInstructorService>();
builder.Services.AddScoped<USMS.API.Services.Colleges.CollegeDepartmentService>();
builder.Services.AddScoped<USMS.API.Services.Colleges.CollegeCourseService>();
builder.Services.AddScoped<USMS.API.Services.Colleges.CollegeScheduleService>();
builder.Services.AddScoped<USMS.API.Services.Colleges.CollegeRulesService>();
builder.Services.AddScoped<USMS.API.Services.Colleges.CollegeExamService>();
builder.Services.AddScoped<USMS.API.Services.Colleges.CollegeResultsService>();
builder.Services.AddScoped<USMS.API.Services.Colleges.CollegeStatisticsService>();
builder.Services.AddScoped<USMS.API.Services.Universities.UniversityCollegeService>();
builder.Services.AddScoped<USMS.API.Services.Universities.UniversityAdminService>();
builder.Services.AddScoped<USMS.API.Services.Universities.UniversityStatisticsService>();
builder.Services.AddScoped<USMS.API.Services.Universities.UniversityPermissionService>();

// ---------- Swagger (Development only), with the Authorize button ----------
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(o =>
{
    o.SwaggerDoc("v1", new OpenApiInfo { Title = "USMS API", Version = "v1" });
    o.CustomSchemaIds(t => t.FullName!.Replace("+", "."));
    o.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Paste the token from POST /api/auth/login."
    });
    o.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", document)] = []
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    await DevelopmentStartup.RunAsync(app);
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseMiddleware<ErrorHandlingMiddleware>();

// Empty 404 / 405 answers (unknown route, wrong method) get the unified error shape.
app.UseStatusCodePages(async context =>
{
    var http = context.HttpContext;
    var status = http.Response.StatusCode;
    var error = status switch
    {
        StatusCodes.Status404NotFound => new ErrorResponse { Code = ErrorCodes.NotFound, Message = "The requested item was not found." },
        StatusCodes.Status401Unauthorized => new ErrorResponse { Code = ErrorCodes.Unauthorized, Message = "Please sign in." },
        StatusCodes.Status403Forbidden => ErrorResponse.From(ApiException.Forbidden()),
        _ => new ErrorResponse { Code = "http_" + status, Message = "The request could not be completed." }
    };
    await ErrorResponse.WriteAsync(http, status, error);
});

app.UseCors();
app.UseAuthentication();
app.UseMiddleware<AccountStatusMiddleware>(); // account_inactive on any request
app.UseAuthorization();
app.MapControllers();

app.Run();
