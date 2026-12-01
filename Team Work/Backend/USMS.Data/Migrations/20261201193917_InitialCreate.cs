using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace USMS.Data.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AcademicTerm",
                columns: table => new
                {
                    TermID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AcademicYear = table.Column<string>(type: "nvarchar(9)", maxLength: 9, nullable: false),
                    TermName = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    StartDate = table.Column<DateOnly>(type: "date", nullable: false),
                    EndDate = table.Column<DateOnly>(type: "date", nullable: false),
                    IsCurrent = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AcademicTerm", x => x.TermID);
                });

            migrationBuilder.CreateTable(
                name: "GradeScale",
                columns: table => new
                {
                    Letter = table.Column<string>(type: "nvarchar(2)", maxLength: 2, nullable: false),
                    MinTotal = table.Column<byte>(type: "tinyint", nullable: false),
                    GradePoints = table.Column<decimal>(type: "decimal(3,2)", precision: 3, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GradeScale", x => x.Letter);
                });

            migrationBuilder.CreateTable(
                name: "Person",
                columns: table => new
                {
                    PersonID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    NameEn = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    NameAr = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Gender = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Nationality = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    NationalID = table.Column<string>(type: "nvarchar(14)", maxLength: 14, nullable: false),
                    DateOfBirth = table.Column<DateOnly>(type: "date", nullable: false),
                    PlaceOfBirth = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Mobile = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Address = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: true),
                    EmergencyName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    EmergencyPhone = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Person", x => x.PersonID);
                });

            migrationBuilder.CreateTable(
                name: "Admin",
                columns: table => new
                {
                    AdminID = table.Column<int>(type: "int", nullable: false),
                    AdminType = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Admin", x => x.AdminID);
                    table.ForeignKey(
                        name: "FK_Admin_Person_AdminID",
                        column: x => x.AdminID,
                        principalTable: "Person",
                        principalColumn: "PersonID",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "UserAccount",
                columns: table => new
                {
                    LoginID = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    PersonID = table.Column<int>(type: "int", nullable: false),
                    Email = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    PasswordHash = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    Role = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    LastSignInAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserAccount", x => x.LoginID);
                    table.ForeignKey(
                        name: "FK_UserAccount_Person_PersonID",
                        column: x => x.PersonID,
                        principalTable: "Person",
                        principalColumn: "PersonID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "UniversityAdmin",
                columns: table => new
                {
                    AdminID = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UniversityAdmin", x => x.AdminID);
                    table.ForeignKey(
                        name: "FK_UniversityAdmin_Admin_AdminID",
                        column: x => x.AdminID,
                        principalTable: "Admin",
                        principalColumn: "AdminID",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Notification",
                columns: table => new
                {
                    NotificationID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    LoginID = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Body = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    IsRead = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Notification", x => x.NotificationID);
                    table.ForeignKey(
                        name: "FK_Notification_UserAccount_LoginID",
                        column: x => x.LoginID,
                        principalTable: "UserAccount",
                        principalColumn: "LoginID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Permission",
                columns: table => new
                {
                    PermissionKey = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    UpdatedByAdminID = table.Column<int>(type: "int", nullable: true),
                    Role = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    GroupName = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    Label = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    DefaultOn = table.Column<bool>(type: "bit", nullable: false),
                    IsLocked = table.Column<bool>(type: "bit", nullable: false),
                    IsEnabled = table.Column<bool>(type: "bit", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Permission", x => x.PermissionKey);
                    table.ForeignKey(
                        name: "FK_Permission_UniversityAdmin_UpdatedByAdminID",
                        column: x => x.UpdatedByAdminID,
                        principalTable: "UniversityAdmin",
                        principalColumn: "AdminID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "PermissionChangeLog",
                columns: table => new
                {
                    ChangeID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PermissionKey = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    ChangedByAdminID = table.Column<int>(type: "int", nullable: false),
                    OldIsEnabled = table.Column<bool>(type: "bit", nullable: false),
                    NewIsEnabled = table.Column<bool>(type: "bit", nullable: false),
                    ChangedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PermissionChangeLog", x => x.ChangeID);
                    table.ForeignKey(
                        name: "FK_PermissionChangeLog_Permission_PermissionKey",
                        column: x => x.PermissionKey,
                        principalTable: "Permission",
                        principalColumn: "PermissionKey",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PermissionChangeLog_UniversityAdmin_ChangedByAdminID",
                        column: x => x.ChangedByAdminID,
                        principalTable: "UniversityAdmin",
                        principalColumn: "AdminID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Attendance",
                columns: table => new
                {
                    SessionID = table.Column<int>(type: "int", nullable: false),
                    EnrollmentID = table.Column<int>(type: "int", nullable: false),
                    RecordedByStaffID = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    RecordedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Attendance", x => new { x.SessionID, x.EnrollmentID });
                });

            migrationBuilder.CreateTable(
                name: "ClassGroup",
                columns: table => new
                {
                    GroupID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OfferingID = table.Column<int>(type: "int", nullable: false),
                    TAStaffID = table.Column<int>(type: "int", nullable: false),
                    RoomCode = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    GroupNumber = table.Column<byte>(type: "tinyint", nullable: false),
                    GroupType = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Day = table.Column<string>(type: "nvarchar(3)", maxLength: 3, nullable: false),
                    StartTime = table.Column<TimeOnly>(type: "time", nullable: false),
                    SeatCapacity = table.Column<short>(type: "smallint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClassGroup", x => x.GroupID);
                });

            migrationBuilder.CreateTable(
                name: "ClassSession",
                columns: table => new
                {
                    SessionID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OfferingID = table.Column<int>(type: "int", nullable: false),
                    GroupID = table.Column<int>(type: "int", nullable: true),
                    SessionNumber = table.Column<byte>(type: "tinyint", nullable: false),
                    SessionDate = table.Column<DateOnly>(type: "date", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClassSession", x => x.SessionID);
                    table.ForeignKey(
                        name: "FK_ClassSession_ClassGroup_GroupID",
                        column: x => x.GroupID,
                        principalTable: "ClassGroup",
                        principalColumn: "GroupID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "College",
                columns: table => new
                {
                    CollegeCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    DeanStaffID = table.Column<int>(type: "int", nullable: true),
                    NameEn = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    NameAr = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    EstablishedYear = table.Column<short>(type: "smallint", nullable: false),
                    LogoUrl = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    PhotoUrl = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    Status = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    SophomoreCredits = table.Column<byte>(type: "tinyint", nullable: false, defaultValue: (byte)30),
                    JuniorCredits = table.Column<byte>(type: "tinyint", nullable: false, defaultValue: (byte)72),
                    SeniorCredits = table.Column<byte>(type: "tinyint", nullable: false, defaultValue: (byte)108),
                    GraduationCredits = table.Column<byte>(type: "tinyint", nullable: false, defaultValue: (byte)132),
                    AttendanceWarningPct = table.Column<byte>(type: "tinyint", nullable: false, defaultValue: (byte)75),
                    ExamDeprivationPct = table.Column<byte>(type: "tinyint", nullable: false, defaultValue: (byte)65)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_College", x => x.CollegeCode);
                });

            migrationBuilder.CreateTable(
                name: "CollegeAdmin",
                columns: table => new
                {
                    AdminID = table.Column<int>(type: "int", nullable: false),
                    CollegeCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    AssignedAt = table.Column<DateOnly>(type: "date", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CollegeAdmin", x => x.AdminID);
                    table.ForeignKey(
                        name: "FK_CollegeAdmin_Admin_AdminID",
                        column: x => x.AdminID,
                        principalTable: "Admin",
                        principalColumn: "AdminID",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_CollegeAdmin_College_CollegeCode",
                        column: x => x.CollegeCode,
                        principalTable: "College",
                        principalColumn: "CollegeCode",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Course",
                columns: table => new
                {
                    CourseID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CollegeCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Code = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Level = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    CreditHours = table.Column<byte>(type: "tinyint", nullable: false),
                    ActivityType = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Course", x => x.CourseID);
                    table.ForeignKey(
                        name: "FK_Course_College_CollegeCode",
                        column: x => x.CollegeCode,
                        principalTable: "College",
                        principalColumn: "CollegeCode",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CreditLoadRule",
                columns: table => new
                {
                    RuleID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CollegeCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    MinGPA = table.Column<decimal>(type: "decimal(3,2)", precision: 3, scale: 2, nullable: false),
                    MaxGPA = table.Column<decimal>(type: "decimal(3,2)", precision: 3, scale: 2, nullable: false),
                    MaxCreditHours = table.Column<byte>(type: "tinyint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CreditLoadRule", x => x.RuleID);
                    table.ForeignKey(
                        name: "FK_CreditLoadRule_College_CollegeCode",
                        column: x => x.CollegeCode,
                        principalTable: "College",
                        principalColumn: "CollegeCode",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ExamPublication",
                columns: table => new
                {
                    CollegeCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    TermID = table.Column<int>(type: "int", nullable: false),
                    ExamType = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    PublishedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ExamPublication", x => new { x.CollegeCode, x.TermID, x.ExamType });
                    table.ForeignKey(
                        name: "FK_ExamPublication_AcademicTerm_TermID",
                        column: x => x.TermID,
                        principalTable: "AcademicTerm",
                        principalColumn: "TermID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ExamPublication_College_CollegeCode",
                        column: x => x.CollegeCode,
                        principalTable: "College",
                        principalColumn: "CollegeCode",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "RegistrationPeriod",
                columns: table => new
                {
                    CollegeCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    TermID = table.Column<int>(type: "int", nullable: false),
                    RegistrationOpens = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RegistrationCloses = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ManualOverride = table.Column<string>(type: "nvarchar(15)", maxLength: 15, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RegistrationPeriod", x => new { x.CollegeCode, x.TermID });
                    table.ForeignKey(
                        name: "FK_RegistrationPeriod_AcademicTerm_TermID",
                        column: x => x.TermID,
                        principalTable: "AcademicTerm",
                        principalColumn: "TermID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_RegistrationPeriod_College_CollegeCode",
                        column: x => x.CollegeCode,
                        principalTable: "College",
                        principalColumn: "CollegeCode",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Room",
                columns: table => new
                {
                    RoomCode = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    CollegeCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: true),
                    Building = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Capacity = table.Column<short>(type: "smallint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Room", x => x.RoomCode);
                    table.ForeignKey(
                        name: "FK_Room_College_CollegeCode",
                        column: x => x.CollegeCode,
                        principalTable: "College",
                        principalColumn: "CollegeCode",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SchedulePublication",
                columns: table => new
                {
                    CollegeCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    TermID = table.Column<int>(type: "int", nullable: false),
                    Level = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    PublishedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SchedulePublication", x => new { x.CollegeCode, x.TermID, x.Level });
                    table.ForeignKey(
                        name: "FK_SchedulePublication_AcademicTerm_TermID",
                        column: x => x.TermID,
                        principalTable: "AcademicTerm",
                        principalColumn: "TermID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SchedulePublication_College_CollegeCode",
                        column: x => x.CollegeCode,
                        principalTable: "College",
                        principalColumn: "CollegeCode",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CoursePrerequisite",
                columns: table => new
                {
                    CourseID = table.Column<int>(type: "int", nullable: false),
                    PrerequisiteCourseID = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CoursePrerequisite", x => new { x.CourseID, x.PrerequisiteCourseID });
                    table.CheckConstraint("CK_CoursePrerequisite_NotSelf", "[CourseID] <> [PrerequisiteCourseID]");
                    table.ForeignKey(
                        name: "FK_CoursePrerequisite_Course_CourseID",
                        column: x => x.CourseID,
                        principalTable: "Course",
                        principalColumn: "CourseID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CoursePrerequisite_Course_PrerequisiteCourseID",
                        column: x => x.PrerequisiteCourseID,
                        principalTable: "Course",
                        principalColumn: "CourseID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CourseOffering",
                columns: table => new
                {
                    OfferingID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CourseID = table.Column<int>(type: "int", nullable: false),
                    TermID = table.Column<int>(type: "int", nullable: false),
                    InstructorStaffID = table.Column<int>(type: "int", nullable: false),
                    LectureRoomCode = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    ApprovedByAdminID = table.Column<int>(type: "int", nullable: true),
                    PublishedByAdminID = table.Column<int>(type: "int", nullable: true),
                    LectureDay = table.Column<string>(type: "nvarchar(3)", maxLength: 3, nullable: false),
                    LectureStart = table.Column<TimeOnly>(type: "time", nullable: false),
                    ResultStatus = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    SubmittedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ReturnReason = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    ApprovedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    PublishedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CourseOffering", x => x.OfferingID);
                    table.CheckConstraint("CK_CourseOffering_ReturnReason", "[ResultStatus] <> N'Returned' OR ([ReturnReason] IS NOT NULL AND LEN([ReturnReason]) > 0)");
                    table.ForeignKey(
                        name: "FK_CourseOffering_AcademicTerm_TermID",
                        column: x => x.TermID,
                        principalTable: "AcademicTerm",
                        principalColumn: "TermID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CourseOffering_CollegeAdmin_ApprovedByAdminID",
                        column: x => x.ApprovedByAdminID,
                        principalTable: "CollegeAdmin",
                        principalColumn: "AdminID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CourseOffering_CollegeAdmin_PublishedByAdminID",
                        column: x => x.PublishedByAdminID,
                        principalTable: "CollegeAdmin",
                        principalColumn: "AdminID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CourseOffering_Course_CourseID",
                        column: x => x.CourseID,
                        principalTable: "Course",
                        principalColumn: "CourseID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CourseOffering_Room_LectureRoomCode",
                        column: x => x.LectureRoomCode,
                        principalTable: "Room",
                        principalColumn: "RoomCode",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Department",
                columns: table => new
                {
                    DepartmentID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CollegeCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    HeadStaffID = table.Column<int>(type: "int", nullable: true),
                    Code = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Department", x => x.DepartmentID);
                    table.ForeignKey(
                        name: "FK_Department_College_CollegeCode",
                        column: x => x.CollegeCode,
                        principalTable: "College",
                        principalColumn: "CollegeCode",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "DepartmentCourse",
                columns: table => new
                {
                    DepartmentID = table.Column<int>(type: "int", nullable: false),
                    CourseID = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DepartmentCourse", x => new { x.DepartmentID, x.CourseID });
                    table.ForeignKey(
                        name: "FK_DepartmentCourse_Course_CourseID",
                        column: x => x.CourseID,
                        principalTable: "Course",
                        principalColumn: "CourseID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_DepartmentCourse_Department_DepartmentID",
                        column: x => x.DepartmentID,
                        principalTable: "Department",
                        principalColumn: "DepartmentID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Staff",
                columns: table => new
                {
                    StaffID = table.Column<int>(type: "int", nullable: false),
                    DepartmentID = table.Column<int>(type: "int", nullable: false),
                    StaffType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    AcademicRank = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    Specialization = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Office = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    Status = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Staff", x => x.StaffID);
                    table.ForeignKey(
                        name: "FK_Staff_Department_DepartmentID",
                        column: x => x.DepartmentID,
                        principalTable: "Department",
                        principalColumn: "DepartmentID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Staff_Person_StaffID",
                        column: x => x.StaffID,
                        principalTable: "Person",
                        principalColumn: "PersonID",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Exam",
                columns: table => new
                {
                    ExamID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OfferingID = table.Column<int>(type: "int", nullable: false),
                    RoomCode = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    HeadStaffID = table.Column<int>(type: "int", nullable: false),
                    ExamType = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    ExamDate = table.Column<DateOnly>(type: "date", nullable: false),
                    StartTime = table.Column<TimeOnly>(type: "time", nullable: false),
                    EndTime = table.Column<TimeOnly>(type: "time", nullable: false),
                    CommitteeName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Exam", x => x.ExamID);
                    table.ForeignKey(
                        name: "FK_Exam_CourseOffering_OfferingID",
                        column: x => x.OfferingID,
                        principalTable: "CourseOffering",
                        principalColumn: "OfferingID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Exam_Room_RoomCode",
                        column: x => x.RoomCode,
                        principalTable: "Room",
                        principalColumn: "RoomCode",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Exam_Staff_HeadStaffID",
                        column: x => x.HeadStaffID,
                        principalTable: "Staff",
                        principalColumn: "StaffID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Student",
                columns: table => new
                {
                    StudentID = table.Column<int>(type: "int", nullable: false),
                    CollegeCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    DepartmentID = table.Column<int>(type: "int", nullable: true),
                    AdvisorStaffID = table.Column<int>(type: "int", nullable: true),
                    Level = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    EnrollmentDate = table.Column<DateOnly>(type: "date", nullable: false),
                    AcademicStatus = table.Column<string>(type: "nvarchar(15)", maxLength: 15, nullable: false),
                    GuardianName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    GuardianOccupation = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    GuardianMobile = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    City = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    HomePhone = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    CertificateType = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    SchoolName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    GraduationYear = table.Column<short>(type: "smallint", nullable: false),
                    PreviousScore = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Student", x => x.StudentID);
                    table.ForeignKey(
                        name: "FK_Student_College_CollegeCode",
                        column: x => x.CollegeCode,
                        principalTable: "College",
                        principalColumn: "CollegeCode",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Student_Department_DepartmentID",
                        column: x => x.DepartmentID,
                        principalTable: "Department",
                        principalColumn: "DepartmentID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Student_Person_StudentID",
                        column: x => x.StudentID,
                        principalTable: "Person",
                        principalColumn: "PersonID",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Student_Staff_AdvisorStaffID",
                        column: x => x.AdvisorStaffID,
                        principalTable: "Staff",
                        principalColumn: "StaffID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Enrollment",
                columns: table => new
                {
                    EnrollmentID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    StudentID = table.Column<int>(type: "int", nullable: false),
                    OfferingID = table.Column<int>(type: "int", nullable: false),
                    GroupID = table.Column<int>(type: "int", nullable: true),
                    RegisteredAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    AttendanceMark = table.Column<decimal>(type: "decimal(4,1)", precision: 4, scale: 1, nullable: true),
                    PracticalMark = table.Column<decimal>(type: "decimal(4,1)", precision: 4, scale: 1, nullable: true),
                    MidtermMark = table.Column<decimal>(type: "decimal(4,1)", precision: 4, scale: 1, nullable: true),
                    OralMark = table.Column<decimal>(type: "decimal(4,1)", precision: 4, scale: 1, nullable: true),
                    FinalMark = table.Column<decimal>(type: "decimal(4,1)", precision: 4, scale: 1, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Enrollment", x => x.EnrollmentID);
                    table.ForeignKey(
                        name: "FK_Enrollment_ClassGroup_GroupID",
                        column: x => x.GroupID,
                        principalTable: "ClassGroup",
                        principalColumn: "GroupID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Enrollment_CourseOffering_OfferingID",
                        column: x => x.OfferingID,
                        principalTable: "CourseOffering",
                        principalColumn: "OfferingID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Enrollment_Student_StudentID",
                        column: x => x.StudentID,
                        principalTable: "Student",
                        principalColumn: "StudentID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "RegistrationForm",
                columns: table => new
                {
                    FormID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    StudentID = table.Column<int>(type: "int", nullable: false),
                    TermID = table.Column<int>(type: "int", nullable: false),
                    AdvisorStaffID = table.Column<int>(type: "int", nullable: true),
                    SavedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Decision = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    AdvisorNote = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    DecidedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RegistrationForm", x => x.FormID);
                    table.CheckConstraint("CK_RegistrationForm_AdvisorNote", "[Decision] <> N'ChangesRequested' OR ([AdvisorNote] IS NOT NULL AND LEN([AdvisorNote]) > 0)");
                    table.ForeignKey(
                        name: "FK_RegistrationForm_AcademicTerm_TermID",
                        column: x => x.TermID,
                        principalTable: "AcademicTerm",
                        principalColumn: "TermID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_RegistrationForm_Staff_AdvisorStaffID",
                        column: x => x.AdvisorStaffID,
                        principalTable: "Staff",
                        principalColumn: "StaffID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_RegistrationForm_Student_StudentID",
                        column: x => x.StudentID,
                        principalTable: "Student",
                        principalColumn: "StudentID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ExamSeat",
                columns: table => new
                {
                    ExamID = table.Column<int>(type: "int", nullable: false),
                    EnrollmentID = table.Column<int>(type: "int", nullable: false),
                    SeatNumber = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ExamSeat", x => new { x.ExamID, x.EnrollmentID });
                    table.ForeignKey(
                        name: "FK_ExamSeat_Enrollment_EnrollmentID",
                        column: x => x.EnrollmentID,
                        principalTable: "Enrollment",
                        principalColumn: "EnrollmentID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ExamSeat_Exam_ExamID",
                        column: x => x.ExamID,
                        principalTable: "Exam",
                        principalColumn: "ExamID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "GradeCorrection",
                columns: table => new
                {
                    CorrectionID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EnrollmentID = table.Column<int>(type: "int", nullable: false),
                    CorrectedByAdminID = table.Column<int>(type: "int", nullable: false),
                    Component = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    OldMark = table.Column<decimal>(type: "decimal(4,1)", precision: 4, scale: 1, nullable: true),
                    NewMark = table.Column<decimal>(type: "decimal(4,1)", precision: 4, scale: 1, nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    CorrectedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GradeCorrection", x => x.CorrectionID);
                    table.ForeignKey(
                        name: "FK_GradeCorrection_CollegeAdmin_CorrectedByAdminID",
                        column: x => x.CorrectedByAdminID,
                        principalTable: "CollegeAdmin",
                        principalColumn: "AdminID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_GradeCorrection_Enrollment_EnrollmentID",
                        column: x => x.EnrollmentID,
                        principalTable: "Enrollment",
                        principalColumn: "EnrollmentID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.InsertData(
                table: "College",
                columns: new[] { "CollegeCode", "AttendanceWarningPct", "DeanStaffID", "EstablishedYear", "ExamDeprivationPct", "GraduationCredits", "JuniorCredits", "LogoUrl", "NameAr", "NameEn", "PhotoUrl", "SeniorCredits", "SophomoreCredits", "Status" },
                values: new object[,]
                {
                    { "ALS", (byte)75, null, (short)2021, (byte)65, (byte)132, (byte)72, "img/logo-als.png", "كلية الألسن", "Faculty of Al-Alsun (Languages)", "img/als.jpg", (byte)108, (byte)30, "Active" },
                    { "EDU", (byte)75, null, (short)1995, (byte)65, (byte)132, (byte)72, "img/logo-edu.png", "كلية التربية", "Faculty of Education", "img/edu.jpg", (byte)108, (byte)30, "Active" },
                    { "FCAI", (byte)75, null, (short)2020, (byte)65, (byte)132, (byte)72, "img/logo-fcai.png", "كلية الحاسبات والذكاء الاصطناعي", "Faculty of Computers & Artificial Intelligence", "img/fcai.jpg", (byte)108, (byte)30, "Active" },
                    { "SCI", (byte)75, null, (short)2026, (byte)65, (byte)132, (byte)72, "img/logo-sci.png", "كلية العلوم", "Faculty of Science", "img/sci.jpg", (byte)108, (byte)30, "Active" },
                    { "TH", (byte)75, null, (short)2024, (byte)65, (byte)132, (byte)72, "img/logo-th.png", "كلية السياحة والفنادق", "Faculty of Tourism & Hotels", "img/th.jpg", (byte)108, (byte)30, "Active" }
                });

            migrationBuilder.InsertData(
                table: "GradeScale",
                columns: new[] { "Letter", "GradePoints", "MinTotal" },
                values: new object[,]
                {
                    { "A", 4.00m, (byte)90 },
                    { "A−", 3.70m, (byte)85 },
                    { "B", 3.00m, (byte)75 },
                    { "B+", 3.30m, (byte)80 },
                    { "C", 2.00m, (byte)60 },
                    { "C+", 2.30m, (byte)70 },
                    { "F", 0.00m, (byte)0 }
                });

            migrationBuilder.InsertData(
                table: "Permission",
                columns: new[] { "PermissionKey", "DefaultOn", "Description", "GroupName", "IsEnabled", "IsLocked", "Label", "Role", "UpdatedAt", "UpdatedByAdminID" },
                values: new object[,]
                {
                    { "college.approveResults", true, "Approve submitted course results or return them to the instructor.", "Results", true, false, "Approve results", "CollegeAdmin", null, null },
                    { "college.assignAdvisors", true, "Choose the academic advisor for each student.", "People", true, false, "Assign academic advisors", "CollegeAdmin", null, null },
                    { "college.correctGrades", true, "Change a student grade after submission. Every correction is logged.", "Results", true, false, "Correct grades (with reason)", "CollegeAdmin", null, null },
                    { "college.editRules", true, "Change level progression, credit load and attendance thresholds.", "Structure", true, false, "Edit academic rules", "CollegeAdmin", null, null },
                    { "college.exams", true, "Create exam timetables, rooms, committees and seat numbers.", "Scheduling", true, false, "Schedule and publish exams", "CollegeAdmin", null, null },
                    { "college.lectureSchedule", true, "Assign instructors, rooms and times, then publish to students.", "Scheduling", true, false, "Build and publish lecture schedule", "CollegeAdmin", null, null },
                    { "college.manageCourses", true, "Edit the course catalogue, credits and prerequisites.", "Structure", true, false, "Manage courses", "CollegeAdmin", null, null },
                    { "college.manageDepartments", true, "Add, edit and deactivate departments.", "Structure", true, false, "Manage departments", "CollegeAdmin", null, null },
                    { "college.manageInstructors", true, "Add, edit, activate and deactivate instructor records.", "People", true, false, "Manage instructors", "CollegeAdmin", null, null },
                    { "college.manageStudents", true, "Add, edit, activate and deactivate student records.", "People", true, false, "Manage students", "CollegeAdmin", null, null },
                    { "college.overrideRegistration", true, "Close or reopen registration immediately, outside the saved dates.", "Scheduling", true, false, "Override registration manually", "CollegeAdmin", null, null },
                    { "college.publishResults", true, "Make approved results visible to students.", "Results", true, false, "Publish results", "CollegeAdmin", null, null },
                    { "college.registrationPeriod", true, "Set registration dates.", "Scheduling", true, false, "Control registration period", "CollegeAdmin", null, null },
                    { "college.viewStatistics", true, "See success rates and enrollment statistics for the college.", "Reports", true, true, "View statistics", "CollegeAdmin", null, null },
                    { "instructor.editCompletedAttendance", false, "Change attendance after a lecture has ended. Off by default to protect records.", "Attendance", false, false, "Edit attendance of completed lectures", "Instructor", null, null },
                    { "instructor.editContact", true, "Change mobile number, office and emergency contact.", "Profile", true, false, "Edit contact details", "Instructor", null, null },
                    { "instructor.enterGrades", true, "Fill grade components in the gradebook and save drafts.", "Grades", true, false, "Enter grades", "Instructor", null, null },
                    { "instructor.exportRoster", true, "Download the list of students enrolled in a course.", "Courses", true, false, "Export course roster", "Instructor", null, null },
                    { "instructor.recordAttendance", true, "Mark students present, late or absent for current lectures, sections and labs.", "Attendance", true, false, "Record attendance", "Instructor", null, null },
                    { "instructor.submitGrades", true, "Send a completed gradebook to the College Admin for approval.", "Grades", true, false, "Submit grades to college", "Instructor", null, null },
                    { "instructor.viewAdvisees", true, "Open academic records of students assigned for advising.", "Advising", true, false, "View advisee records", "Instructor", null, null },
                    { "student.downloadTranscript", true, "Print or download the academic transcript.", "Academic records", true, false, "Download transcript", "Student", null, null },
                    { "student.editContact", true, "Change mobile number, address and emergency contact.", "Profile", true, false, "Edit contact details", "Student", null, null },
                    { "student.printRegistration", true, "Print or download the official registration form.", "Registration", true, false, "Print registration form", "Student", null, null },
                    { "student.registerCourses", true, "Add and remove courses while the registration period is open.", "Registration", true, false, "Register courses", "Student", null, null },
                    { "student.viewAttendance", true, "See attendance percentage and lecture details.", "Academic records", true, false, "View attendance", "Student", null, null },
                    { "student.viewExams", true, "See midterm and final exam dates, rooms and seat numbers.", "Academic records", true, false, "View exam schedule", "Student", null, null },
                    { "student.viewGrades", true, "See course results after the college publishes them.", "Academic records", true, false, "View published grades", "Student", null, null },
                    { "student.viewProfile", true, "See personal and academic information on file.", "Profile", true, true, "View profile", "Student", null, null },
                    { "student.viewSchedule", true, "See the weekly timetable of registered courses.", "Academic records", true, true, "View schedule", "Student", null, null }
                });

            migrationBuilder.InsertData(
                table: "CreditLoadRule",
                columns: new[] { "RuleID", "CollegeCode", "MaxCreditHours", "MaxGPA", "MinGPA" },
                values: new object[,]
                {
                    { 1, "FCAI", (byte)12, 1.99m, 0.00m },
                    { 2, "FCAI", (byte)18, 2.99m, 2.00m },
                    { 3, "FCAI", (byte)21, 4.00m, 3.00m },
                    { 4, "EDU", (byte)12, 1.99m, 0.00m },
                    { 5, "EDU", (byte)18, 2.99m, 2.00m },
                    { 6, "EDU", (byte)21, 4.00m, 3.00m },
                    { 7, "ALS", (byte)12, 1.99m, 0.00m },
                    { 8, "ALS", (byte)18, 2.99m, 2.00m },
                    { 9, "ALS", (byte)21, 4.00m, 3.00m },
                    { 10, "SCI", (byte)12, 1.99m, 0.00m },
                    { 11, "SCI", (byte)18, 2.99m, 2.00m },
                    { 12, "SCI", (byte)21, 4.00m, 3.00m },
                    { 13, "TH", (byte)12, 1.99m, 0.00m },
                    { 14, "TH", (byte)18, 2.99m, 2.00m },
                    { 15, "TH", (byte)21, 4.00m, 3.00m }
                });

            migrationBuilder.CreateIndex(
                name: "IX_AcademicTerm_AcademicYear_TermName",
                table: "AcademicTerm",
                columns: new[] { "AcademicYear", "TermName" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AcademicTerm_IsCurrent",
                table: "AcademicTerm",
                column: "IsCurrent",
                unique: true,
                filter: "[IsCurrent] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_Attendance_EnrollmentID",
                table: "Attendance",
                column: "EnrollmentID");

            migrationBuilder.CreateIndex(
                name: "IX_Attendance_RecordedByStaffID",
                table: "Attendance",
                column: "RecordedByStaffID");

            migrationBuilder.CreateIndex(
                name: "IX_ClassGroup_OfferingID_GroupNumber",
                table: "ClassGroup",
                columns: new[] { "OfferingID", "GroupNumber" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ClassGroup_RoomCode",
                table: "ClassGroup",
                column: "RoomCode");

            migrationBuilder.CreateIndex(
                name: "IX_ClassGroup_TAStaffID",
                table: "ClassGroup",
                column: "TAStaffID");

            migrationBuilder.CreateIndex(
                name: "IX_ClassSession_GroupID",
                table: "ClassSession",
                column: "GroupID");

            migrationBuilder.CreateIndex(
                name: "IX_ClassSession_OfferingID_GroupID_SessionNumber",
                table: "ClassSession",
                columns: new[] { "OfferingID", "GroupID", "SessionNumber" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_College_DeanStaffID",
                table: "College",
                column: "DeanStaffID",
                unique: true,
                filter: "[DeanStaffID] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_CollegeAdmin_CollegeCode",
                table: "CollegeAdmin",
                column: "CollegeCode",
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_Course_CollegeCode_Code",
                table: "Course",
                columns: new[] { "CollegeCode", "Code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CourseOffering_ApprovedByAdminID",
                table: "CourseOffering",
                column: "ApprovedByAdminID");

            migrationBuilder.CreateIndex(
                name: "IX_CourseOffering_CourseID_TermID",
                table: "CourseOffering",
                columns: new[] { "CourseID", "TermID" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CourseOffering_InstructorStaffID",
                table: "CourseOffering",
                column: "InstructorStaffID");

            migrationBuilder.CreateIndex(
                name: "IX_CourseOffering_LectureRoomCode",
                table: "CourseOffering",
                column: "LectureRoomCode");

            migrationBuilder.CreateIndex(
                name: "IX_CourseOffering_PublishedByAdminID",
                table: "CourseOffering",
                column: "PublishedByAdminID");

            migrationBuilder.CreateIndex(
                name: "IX_CourseOffering_TermID",
                table: "CourseOffering",
                column: "TermID");

            migrationBuilder.CreateIndex(
                name: "IX_CoursePrerequisite_PrerequisiteCourseID",
                table: "CoursePrerequisite",
                column: "PrerequisiteCourseID");

            migrationBuilder.CreateIndex(
                name: "IX_CreditLoadRule_CollegeCode",
                table: "CreditLoadRule",
                column: "CollegeCode");

            migrationBuilder.CreateIndex(
                name: "IX_Department_CollegeCode_Code",
                table: "Department",
                columns: new[] { "CollegeCode", "Code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Department_HeadStaffID",
                table: "Department",
                column: "HeadStaffID",
                unique: true,
                filter: "[HeadStaffID] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_DepartmentCourse_CourseID",
                table: "DepartmentCourse",
                column: "CourseID");

            migrationBuilder.CreateIndex(
                name: "IX_Enrollment_GroupID",
                table: "Enrollment",
                column: "GroupID");

            migrationBuilder.CreateIndex(
                name: "IX_Enrollment_OfferingID",
                table: "Enrollment",
                column: "OfferingID");

            migrationBuilder.CreateIndex(
                name: "IX_Enrollment_StudentID_OfferingID",
                table: "Enrollment",
                columns: new[] { "StudentID", "OfferingID" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Exam_HeadStaffID",
                table: "Exam",
                column: "HeadStaffID");

            migrationBuilder.CreateIndex(
                name: "IX_Exam_OfferingID_ExamType",
                table: "Exam",
                columns: new[] { "OfferingID", "ExamType" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Exam_RoomCode",
                table: "Exam",
                column: "RoomCode");

            migrationBuilder.CreateIndex(
                name: "IX_ExamPublication_TermID",
                table: "ExamPublication",
                column: "TermID");

            migrationBuilder.CreateIndex(
                name: "IX_ExamSeat_EnrollmentID",
                table: "ExamSeat",
                column: "EnrollmentID");

            migrationBuilder.CreateIndex(
                name: "IX_ExamSeat_ExamID_SeatNumber",
                table: "ExamSeat",
                columns: new[] { "ExamID", "SeatNumber" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GradeCorrection_CorrectedByAdminID",
                table: "GradeCorrection",
                column: "CorrectedByAdminID");

            migrationBuilder.CreateIndex(
                name: "IX_GradeCorrection_EnrollmentID",
                table: "GradeCorrection",
                column: "EnrollmentID");

            migrationBuilder.CreateIndex(
                name: "IX_Notification_LoginID",
                table: "Notification",
                column: "LoginID");

            migrationBuilder.CreateIndex(
                name: "IX_Permission_UpdatedByAdminID",
                table: "Permission",
                column: "UpdatedByAdminID");

            migrationBuilder.CreateIndex(
                name: "IX_PermissionChangeLog_ChangedByAdminID",
                table: "PermissionChangeLog",
                column: "ChangedByAdminID");

            migrationBuilder.CreateIndex(
                name: "IX_PermissionChangeLog_PermissionKey",
                table: "PermissionChangeLog",
                column: "PermissionKey");

            migrationBuilder.CreateIndex(
                name: "IX_Person_NationalID",
                table: "Person",
                column: "NationalID",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RegistrationForm_AdvisorStaffID",
                table: "RegistrationForm",
                column: "AdvisorStaffID");

            migrationBuilder.CreateIndex(
                name: "IX_RegistrationForm_StudentID_TermID",
                table: "RegistrationForm",
                columns: new[] { "StudentID", "TermID" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RegistrationForm_TermID",
                table: "RegistrationForm",
                column: "TermID");

            migrationBuilder.CreateIndex(
                name: "IX_RegistrationPeriod_TermID",
                table: "RegistrationPeriod",
                column: "TermID");

            migrationBuilder.CreateIndex(
                name: "IX_Room_CollegeCode",
                table: "Room",
                column: "CollegeCode");

            migrationBuilder.CreateIndex(
                name: "IX_SchedulePublication_TermID",
                table: "SchedulePublication",
                column: "TermID");

            migrationBuilder.CreateIndex(
                name: "IX_Staff_DepartmentID",
                table: "Staff",
                column: "DepartmentID");

            migrationBuilder.CreateIndex(
                name: "IX_Student_AdvisorStaffID",
                table: "Student",
                column: "AdvisorStaffID");

            migrationBuilder.CreateIndex(
                name: "IX_Student_CollegeCode",
                table: "Student",
                column: "CollegeCode");

            migrationBuilder.CreateIndex(
                name: "IX_Student_DepartmentID",
                table: "Student",
                column: "DepartmentID");

            migrationBuilder.CreateIndex(
                name: "IX_UserAccount_Email",
                table: "UserAccount",
                column: "Email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserAccount_PersonID",
                table: "UserAccount",
                column: "PersonID",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Attendance_ClassSession_SessionID",
                table: "Attendance",
                column: "SessionID",
                principalTable: "ClassSession",
                principalColumn: "SessionID",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Attendance_Enrollment_EnrollmentID",
                table: "Attendance",
                column: "EnrollmentID",
                principalTable: "Enrollment",
                principalColumn: "EnrollmentID",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Attendance_Staff_RecordedByStaffID",
                table: "Attendance",
                column: "RecordedByStaffID",
                principalTable: "Staff",
                principalColumn: "StaffID",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ClassGroup_CourseOffering_OfferingID",
                table: "ClassGroup",
                column: "OfferingID",
                principalTable: "CourseOffering",
                principalColumn: "OfferingID",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ClassGroup_Room_RoomCode",
                table: "ClassGroup",
                column: "RoomCode",
                principalTable: "Room",
                principalColumn: "RoomCode",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ClassGroup_Staff_TAStaffID",
                table: "ClassGroup",
                column: "TAStaffID",
                principalTable: "Staff",
                principalColumn: "StaffID",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ClassSession_CourseOffering_OfferingID",
                table: "ClassSession",
                column: "OfferingID",
                principalTable: "CourseOffering",
                principalColumn: "OfferingID",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_College_Staff_DeanStaffID",
                table: "College",
                column: "DeanStaffID",
                principalTable: "Staff",
                principalColumn: "StaffID",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_CourseOffering_Staff_InstructorStaffID",
                table: "CourseOffering",
                column: "InstructorStaffID",
                principalTable: "Staff",
                principalColumn: "StaffID",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Department_Staff_HeadStaffID",
                table: "Department",
                column: "HeadStaffID",
                principalTable: "Staff",
                principalColumn: "StaffID",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Staff_Person_StaffID",
                table: "Staff");

            migrationBuilder.DropForeignKey(
                name: "FK_College_Staff_DeanStaffID",
                table: "College");

            migrationBuilder.DropForeignKey(
                name: "FK_Department_Staff_HeadStaffID",
                table: "Department");

            migrationBuilder.DropTable(
                name: "Attendance");

            migrationBuilder.DropTable(
                name: "CoursePrerequisite");

            migrationBuilder.DropTable(
                name: "CreditLoadRule");

            migrationBuilder.DropTable(
                name: "DepartmentCourse");

            migrationBuilder.DropTable(
                name: "ExamPublication");

            migrationBuilder.DropTable(
                name: "ExamSeat");

            migrationBuilder.DropTable(
                name: "GradeCorrection");

            migrationBuilder.DropTable(
                name: "GradeScale");

            migrationBuilder.DropTable(
                name: "Notification");

            migrationBuilder.DropTable(
                name: "PermissionChangeLog");

            migrationBuilder.DropTable(
                name: "RegistrationForm");

            migrationBuilder.DropTable(
                name: "RegistrationPeriod");

            migrationBuilder.DropTable(
                name: "SchedulePublication");

            migrationBuilder.DropTable(
                name: "ClassSession");

            migrationBuilder.DropTable(
                name: "Exam");

            migrationBuilder.DropTable(
                name: "Enrollment");

            migrationBuilder.DropTable(
                name: "UserAccount");

            migrationBuilder.DropTable(
                name: "Permission");

            migrationBuilder.DropTable(
                name: "ClassGroup");

            migrationBuilder.DropTable(
                name: "Student");

            migrationBuilder.DropTable(
                name: "UniversityAdmin");

            migrationBuilder.DropTable(
                name: "CourseOffering");

            migrationBuilder.DropTable(
                name: "AcademicTerm");

            migrationBuilder.DropTable(
                name: "CollegeAdmin");

            migrationBuilder.DropTable(
                name: "Course");

            migrationBuilder.DropTable(
                name: "Room");

            migrationBuilder.DropTable(
                name: "Admin");

            migrationBuilder.DropTable(
                name: "Person");

            migrationBuilder.DropTable(
                name: "Staff");

            migrationBuilder.DropTable(
                name: "Department");

            migrationBuilder.DropTable(
                name: "College");
        }
    }
}
