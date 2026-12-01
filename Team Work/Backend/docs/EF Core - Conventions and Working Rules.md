# USMS — EF Core: Conventions and Working Rules

> **Who this is for.** The 5 Backend & Database members, and Claude in any chat inside this project.
> **Claude:** read this file before helping anyone with EF Core, the database, or the `USMS.Data` project. Follow these rules exactly so every group writes code the same way. If a request conflicts with this file or with the ERD, point it out instead of guessing.
> **Claude:** when a member says which part (group) they own, follow section 13: tell them their folders and files, what is already done in them, and the points they must review, then help them review.
>
> **Source of truth for the database:** "USMS - Database Design Documentation" (13 October 2026), section 5 "Tables". Table names, column names, types, NULL and keys come from there.
>
> **Current ERD files (24 November 2026):** `Database/USMS Database ERD.md` and the ERD HTML (`Database/USMS Database ERD.html`; a copy also sits at the top level of the project). They have 27 entities, 44 relationships and 31 tables, the same relationship numbers as this file, and the six team decisions of section 5 (24 November 2026). The old version (25 entities, 38 relationships, 28 tables) was deleted from the project. The Database Design Documentation PDFs are also older than the 24 November changes; where they differ, this file and the current ERD files win.
>
> **Status (1 December 2026, evening):** the final `InitialCreate` migration is created and committed (section 7); from now on migrations are in the repo. The API is built by one person (Arwa Ayman) with Claude Code, in one ordered sequence, and pushed after each step (section 10.1).
> **Status (1 December 2026):** final review of `USMS.Data` before the `InitialCreate` migration: the schema matches the ERD tables and the build succeeds; no code change. The ERD files are final and are not changed again; the review notes are in section 9.3. The test data script was corrected so it follows every API rule (8.2). In the repo, the team documents are in `Team Work/Backend/docs/`.
> **Status (25 November 2026):** Add / Drop is removed from the system; the permission `student.dropCourses` is deleted from the seed data (30 permissions, 8.3). The API agreements with the frontend are in section 14.
> **Status (24 November 2026):** seed data (8.3) and the full FCAI test data script (8.2) are written. Two log tables were added (`GradeCorrection`, `PermissionChangeLog`, section 9.2): the database now has **31 tables**.
> **Status (22 November 2026):** the full EF implementation of all 5 groups (29 tables) is written and pushed to `main` by the Team Leader: every column, length, precision, enum conversion, unique index and default from the ERD. No `TODO` is left. **Each member now only reviews their own group's files** (section 13) and fixes what the review finds.
> **Design change (November 2026):** students have no department in years 1–2 (General Division), and courses are offered to departments through an M:N table (`DepartmentCourse`). See section 9.1. The Database Design Documentation must be updated to match (31 tables, 44 relationships, including section 9.2).

---

## 1. Stack and versions

| Item | Value |
|---|---|
| Framework | .NET 10 (`net10.0`) — not .NET 8 |
| ORM | EF Core 10 (pinned to `10.0.13` in the csproj): `Microsoft.EntityFrameworkCore.SqlServer`, `.Design`, `.Tools` |
| Extra package | `System.Security.Cryptography.Pkcs` `10.0.13` — added to remove the NU1902 / NU1903 vulnerability warning that SqlClient brings in. Keep it. |
| Database | Microsoft SQL Server, **LocalDB** for development: `(localdb)\MSSQLLocalDB`, database `USMS` |
| IDE | Visual Studio 2026 (the solution file is `.slnx`) |
| Nullable reference types | Enabled (`<Nullable>enable</Nullable>`) |

---

## 2. Repository layout

Repo: `Yara-Yasser00/University-Student-Management-System-Project` (GitHub).

```
Team Work/Backend/
├── .gitignore            bin/ obj/ .vs/ *.user *.suo (Migrations/ is committed since 1 December 2026)
├── README.md             (the repo's own README, keep it)
├── USMS.slnx             solution "USMS"
├── USMS.Data/            class library (this file is about it)
│   ├── Entities/<Group>/            one class per table
│   ├── Configurations/<Group>/      one IEntityTypeConfiguration<T> per table
│   ├── Enums/                       19 shared enums for the fixed-value columns — shared, do not edit
│   ├── UsmsDbContext.cs             31 DbSets + ApplyConfigurationsFromAssembly — shared, do not edit
│   ├── DesignTimeDbContextFactory.cs  lets Add-Migration run on this project (LocalDB connection string)
│   ├── Migrations/                  InitialCreate (1 December 2026) and every later migration — committed
│   └── USMS.Data.csproj
└── USMS.API/             (later) ASP.NET Core Web API with Program.cs, references USMS.Data
```

- `USMS.Data` is a **class library**: no `Program.cs`, no `Main`, and none will be added. It cannot be Run (F5 shows "A project with an Output Type of Class Library cannot be started directly"). Use **Build** only. The future `USMS.API` project will hold `Program.cs` and be the startup project.
- Group folders: `Organisation`, `People`, `Catalogue`, `Registration`, `TeachingExams` (same names under `Entities` and `Configurations`).

---

## 3. Groups (one member per group)

| No. | Group | Member | Folder | Tables |
|---|---|---|---|---|
| 1 | Organisation & Lookups | Moroge Mohamed Mahmoud | `Organisation` | College, CreditLoadRule, Department, Room, GradeScale, Permission, PermissionChangeLog |
| 2 | People | Arwa Ayman Mohamed | `People` | Person, UserAccount, Student, Staff, Admin, UniversityAdmin, CollegeAdmin |
| 3 | Catalogue & Schedule | Mennat Allah Mohamed Attallah | `Catalogue` | AcademicTerm, Course, CoursePrerequisite, CourseOffering, ClassGroup, SchedulePublication, DepartmentCourse |
| 4 | Registration | Yara Nehad Abu El Hassan | `Registration` | RegistrationPeriod, RegistrationForm, Enrollment, Notification, GradeCorrection |
| 5 | Teaching & Exams | Esraa Saad Hamed | `TeachingExams` | ClassSession, Attendance, Exam, ExamSeat, ExamPublication |

Every file starts with a comment `// Owner: Group N (...)`.

---

## 4. What the skeleton already contains (do not redo)

- The 31 entity classes with their primary keys (29 from the skeleton + 2 log tables added on 24 November, section 9.2).
- All **53 foreign-key properties** and **all navigation properties on both sides** (section 9).
- All **relationships** configured in the configuration file of the table that holds the FK (the dependent side), each with its ERD number as a comment (`// R7: Student.DepartmentID → Department`).
- **`DeleteBehavior.Restrict` on every relationship.** Reason: the ERD says records are never deleted (only `Status` changes), and SQL Server rejects multiple cascade paths (e.g. Attendance reaches CourseOffering through ClassSession and through Enrollment). Restrict = the database refuses to delete a row that other rows still point to.
- 1:1 relationships (`College.DeanStaffID`, `Department.HeadStaffID`, `UserAccount.PersonID`) use `HasForeignKey<T>`; EF creates their unique index automatically (filtered for nullable FKs).
- Inheritance mapped as **TPT** (Table Per Type). Exception to Restrict: the TPT links between the inheritance tables are created by EF with `ON DELETE CASCADE` (section 9.3).
- `HasMaxLength` on every string key and string FK.
- The `Enums` folder with one enum for every fixed-value column in the ERD (section 6.4). The two keys that are enums (`SchedulePublication.Level`, `ExamPublication.ExamType`) already use them.

**Rule:** do not change relationships, FK names or navigation names. If a change is needed, say it in the team group first, and one person changes it on `main`.

---

## 5. What was added to every group's files (done, 22 November 2026)

Items 1–5 are done.

1. **Remaining columns** from section 5 of the Database Design Documentation, with the exact names and types.
2. **Lengths and precision** with the Fluent API (`HasMaxLength`, `HasPrecision`).
3. **Unique indexes** from the ERD:
   - Department `(CollegeCode, Code)` · Course `(CollegeCode, Code)` · Person `NationalID` · UserAccount `Email`
   - CourseOffering `(CourseID, TermID)` · ClassGroup `(OfferingID, GroupNumber)` · RegistrationForm `(StudentID, TermID)`
   - Enrollment `(StudentID, OfferingID)` · Exam `(OfferingID, ExamType)` · ExamSeat `(ExamID, SeatNumber)`
   - Filtered: CollegeAdmin `CollegeCode` where `IsActive = 1` (one active admin per college); AcademicTerm `IsCurrent` where `IsCurrent = 1` (one current term)
   - Added by team decision (24 November 2026, section 5 note below): AcademicTerm `(AcademicYear, TermName)` · ClassSession `(OfferingID, GroupID, SessionNumber)`
4. **Default values** from the ERD (College: SophomoreCredits 30, JuniorCredits 72, SeniorCredits 108, GraduationCredits 132, AttendanceWarningPct 75, ExamDeprivationPct 65), with `HasDefaultValue((byte)n)`. No other column has a default in the ERD, so none was added.
5. **Seed data** for the four fixed lookup tables with `HasData` (section 8.1) — done on 24 November 2026 (values in 8.3).

Nothing outside the ERD was added (no extra indexes, no invented defaults), except what the team decided later. All six team decisions of section 13 were accepted on 24 November 2026:
- Three check constraints, written in `ToTable(..., t => t.HasCheckConstraint(...))`: `CK_CourseOffering_ReturnReason` (a `Returned` result must have a `ReturnReason`), `CK_RegistrationForm_AdvisorNote` (a `ChangesRequested` decision must have an `AdvisorNote`), `CK_CoursePrerequisite_NotSelf` (a course is not its own prerequisite).
- Two unique indexes: AcademicTerm `(AcademicYear, TermName)` and ClassSession `(OfferingID, GroupID, SessionNumber)`. The ClassSession index uses `.HasFilter(null)`: `GroupID` is nullable, and without it EF adds the filter `[GroupID] IS NOT NULL`, which would leave lecture sessions unchecked.
- The College defaults stay as they are: 0 is never a valid value for those columns.
The API still checks every one of these first, to return a clear error message instead of a database error.

---

## 6. Coding conventions

### 6.1 Names
- **Class name = table name** in the ERD, singular (`Student`, `CourseOffering`). DbSet names are plural (`Students`, `CourseOfferings`; `People`, `StaffMembers`).
- **Property name = column name** in the ERD, exactly. Keep `ID` in capitals: `StudentID`, `TermID` — never `StudentId`.
- **Navigation name = FK name without the `ID` / `Code` suffix:** `DeanStaffID → DeanStaff`, `LectureRoomCode → LectureRoom`, `CollegeCode → College`, `TermID → Term`, `OfferingID → Offering`, `GroupID → Group`, `SessionID → Session`.
- **Collection navigations are plural** and describe the role: `AdvisedStudents`, `TaughtOfferings`, `RequiredFor`.
- Configuration class: `<Entity>Configuration`, one class per file, file name = class name.
- Namespaces are flat: `USMS.Data.Entities` and `USMS.Data.Configurations` (the group folder is **not** part of the namespace).
- All code, comments and file content in English.

### 6.2 Fluent API only
Put all mapping in the configuration class (`IEntityTypeConfiguration<T>`). Do not use data annotations (`[Key]`, `[MaxLength]`, `[Required]`) in entity classes.

### 6.3 Types (SQL Server → C#)

| ERD type | C# type | Configuration |
|---|---|---|
| `INT` | `int` | — |
| `SMALLINT` | `short` | — |
| `TINYINT` | `byte` | — |
| `BIT` | `bool` | — |
| `DECIMAL(p,s)` | `decimal` | `.HasPrecision(p, s)` |
| `NVARCHAR(n)` | `string` | `.HasMaxLength(n)` (never leave a string without a length) |
| `DATE` | `DateOnly` | — |
| `TIME` | `TimeOnly` | — |
| `DATETIME2` | `DateTime` | — |

### 6.4 Fixed-value columns use the shared enums
Columns whose ERD note lists fixed values (`Status`, `Level`, `Role`, `ExamType`, `Decision`, …) are C# **enums** from `USMS.Data.Enums`, stored as text so the database matches the ERD:

```csharp
// Entity (add: using USMS.Data.Enums;)
public EntityStatus Status { get; set; }

// Configuration
builder.Property(e => e.Status).HasConversion<string>().HasMaxLength(10);
```

- Always `.HasConversion<string>()` plus the ERD length. Without it EF stores numbers (0, 1, …) instead of the text.
- The enums are shared by all groups. Do not add, rename or reorder values without agreeing in the team group first; never create a second enum for the same values.
- `Room.Type`: the ERD writes "Lecture hall" / "Exam hall"; an enum value cannot contain a space, so they are stored as `LectureHall` / `ExamHall`. The UI shows them with the space.
- `Person.Gender` stays `string` (`NVARCHAR(10)`): the ERD does not list its values. `GradeScale.Letter` stays `string` (it is the key and contains symbols such as `A−`).

| Enum | Values | ERD type | Used by |
|---|---|---|---|
| `EntityStatus` | Active, Inactive | NVARCHAR(10) | College.Status, Department.Status, UserAccount.Status, Staff.Status, Course.Status |
| `RoomType` | LectureHall, Classroom, Lab, ExamHall | NVARCHAR(20) | Room.Type |
| `UserRole` | Student, Instructor, CollegeAdmin, UniversityAdmin | NVARCHAR(20) | UserAccount.Role, Permission.Role (Permission uses Student / Instructor / CollegeAdmin only) |
| `AcademicLevel` | Freshman, Sophomore, Junior, Senior | NVARCHAR(10) | Student.Level, Course.Level, SchedulePublication.Level (key) |
| `AcademicStatus` | Continuing, Graduated, Suspended, Withdrawn | NVARCHAR(15) | Student.AcademicStatus |
| `StaffType` | Instructor, TeachingAssistant | NVARCHAR(20) | Staff.StaffType |
| `AcademicRank` | Professor, AssociateProfessor, Lecturer, AssistantLecturer, TeachingAssistant | NVARCHAR(30) | Staff.AcademicRank (values from the ERD Brief, section 7) |
| `AdminType` | University, College | NVARCHAR(10) | Admin.AdminType |
| `TermName` | First, Second, Summer | NVARCHAR(10) | AcademicTerm.TermName |
| `ActivityType` | Section, Lab, None | NVARCHAR(10) | Course.ActivityType |
| `GroupType` | Section, Lab | NVARCHAR(10) | ClassGroup.GroupType |
| `WeekDay` | Sat, Sun, Mon, Tue, Wed, Thu | NVARCHAR(3) | CourseOffering.LectureDay, ClassGroup.Day |
| `ResultStatus` | Draft, Submitted, Approved, Returned, Published | NVARCHAR(10) | CourseOffering.ResultStatus |
| `PublicationStatus` | Draft, Published, UnpublishedChanges | NVARCHAR(20) | SchedulePublication.Status, ExamPublication.Status |
| `ManualOverride` | None, ForcedClosed, ForcedOpen | NVARCHAR(15) | RegistrationPeriod.ManualOverride |
| `AdvisorDecision` | AwaitingSignature, Approved, ChangesRequested | NVARCHAR(20) | RegistrationForm.Decision |
| `AttendanceStatus` | Present, Late, Absent | NVARCHAR(10) | Attendance.Status |
| `ExamType` | Midterm, Final | NVARCHAR(10) | Exam.ExamType, ExamPublication.ExamType (key) |
| `GradeComponent` | Attendance, Practical, Midterm, Oral, Final | NVARCHAR(10) | GradeCorrection.Component (added 24 November 2026) |

### 6.5 NULL and nullable reference types
- Column **NOT NULL** (no "NULL" in the ERD), type `string` → `public string NameEn { get; set; } = null!;`
- Column **NULL** → add `?` and no initialiser: `public string? PlaceOfBirth { get; set; }`, `public int? AdvisorStaffID { get; set; }`, `public DateTime? DecidedAt { get; set; }`
- Value types (`int`, `decimal`, `DateOnly`, …) never need `= null!`.
- Required reference navigation → `= null!`; optional → `?`; collections → `= new List<T>();`
- `= null!` only silences the compiler warning ("EF fills this value"); it has no effect on the database. EF decides NULL / NOT NULL from `?`.

### 6.6 Keys and inheritance
- String keys always have a max length (SQL Server cannot index `nvarchar(max)`): `CollegeCode` 10, `RoomCode` 30, `LoginID` 20, `Letter` 2, `PermissionKey` 60.
- Composite keys: `builder.HasKey(e => new { e.SessionID, e.EnrollmentID });`
- **TPT:** `Person` and `Admin` are `abstract`. Each class has its own table sharing the same key. `Student`, `Staff`, `Admin`, `UniversityAdmin`, `CollegeAdmin` have **no key property of their own**; they inherit `PersonID`, and the column is renamed to the ERD name:
  `builder.ToTable("Student", t => t.Property(e => e.PersonID).HasColumnName("StudentID"));`
- FKs that point to Student / Staff / CollegeAdmin / UniversityAdmin are `int` and target the inherited key automatically.

### 6.7 Order inside a configuration file
`ToTable` → `HasKey` → string FK lengths → `// Columns` (lengths, precision, enum conversions) → defaults → `// Unique indexes` → `// Relationships`. Entity classes: `// Primary key` → `// Foreign keys` → `// Columns` → `// Navigation properties`.

### 6.8 Example (Department, Group 1 — as it is on `main`)

```csharp
public void Configure(EntityTypeBuilder<Department> builder)
{
    builder.ToTable("Department");
    builder.HasKey(e => e.DepartmentID);
    builder.Property(e => e.CollegeCode).HasMaxLength(10);

    // Columns
    builder.Property(e => e.Code).HasMaxLength(10);
    builder.Property(e => e.Name).HasMaxLength(150);
    builder.Property(e => e.Status).HasConversion<string>().HasMaxLength(10);   // EntityStatus

    // Unique indexes: the department code is unique within its college.
    builder.HasIndex(e => new { e.CollegeCode, e.Code }).IsUnique();

    // Relationships — from the skeleton, do not change
    builder.HasOne(e => e.College)
           .WithMany(p => p.Departments)
           .HasForeignKey(e => e.CollegeCode)
           .OnDelete(DeleteBehavior.Restrict);
}
```

---

## 7. Migrations and the local database

Run from **Tools → NuGet Package Manager → Package Manager Console**, with **Default project = `USMS.Data`**.

| Command | What it does |
|---|---|
| Build (`Ctrl + Shift + B`) | Checks the code. Never Run. |
| `Add-Migration Test` | Checks the configuration and creates a migration. Add `-Verbose` if the console only shows the generic "ErrorActionPreference … RemoteException" message. |
| `Update-Database` | Creates/updates the `USMS` database on LocalDB. Check the tables in SQL Server Object Explorer. |
| `Drop-Database` (answer `Y`) | Deletes the local test database. Alternative: right-click the database in SQL Server Object Explorer → Delete → tick "Close existing connections". |

Rules:
- Migrations are for **local testing only** until all groups are reviewed. `USMS.Data/Migrations/` is in `.gitignore`, so it is never pushed.
- **Keep your local `Migrations` folder** (do not delete it): new test migrations then contain only the differences. If it is deleted while the database still exists, the next migration tries to create every table again and fails ("There is already an object named …") → run `Drop-Database` first.
- After pulling the full implementation (22 November), the old local test database no longer matches. Easiest: delete the local `Migrations` folder, run `Drop-Database`, then `Add-Migration Test -Verbose` and `Update-Database`.
- **Final step (done, 1 December 2026):** the `USMS.Data/Migrations/` line was removed from `.gitignore`, one migration named `InitialCreate` was created by Arwa Ayman and pushed. Before pulling it, everyone deletes their local `Migrations` folder and runs `Drop-Database` once; after the pull: `Update-Database`, then the test data script (8.2). From now on migrations are committed, the rules above about local test migrations no longer apply, and only one person creates a migration at a time (never edit or delete a committed migration; a change to the model is a new migration).

---

## 8. Adding data without `Main`

Three kinds of data, three ways. Everybody uses the same way for the same kind.

| Kind | Tables | How | Who |
|---|---|---|---|
| **Seed data** (fixed lookup data the system needs to work) | College, GradeScale, CreditLoadRule, Permission — only these four | `builder.HasData(...)` in the table's configuration (8.1) | Done (24 November 2026) in the Group 1 configurations; Group 1 reviews it |
| **Test data** (fake rows to try the system) | Everything else: Department, Room, AcademicTerm, Course, people, offerings, enrollments, … | One SQL script (8.2) | Done (24 November 2026) as one complete file, written centrally; members review the part of their tables |
| **Real data** | All tables | Through the API (Swagger while testing) once `USMS.API` exists | — |

The first University Admin account is **not** seed data now: it needs a hashed password, so it is added when the API (and its password hashing) exists.

### 8.1 Seed data standard (`HasData`)

Rules — every seed block follows all of them:
1. Put it **at the end of `Configure`**, after the relationships, under the comment `// Seed data (fixed lookup values, agreed by the team)`.
2. Use the **entity class** with an object initializer: `builder.HasData(new College { ... }, new College { ... });` Never anonymous objects.
3. Write **every column**, including the primary key (even `int` identity keys such as `RuleID`: start at 1, never reuse a number) and the columns that have a default (write the default value explicitly).
4. Set **FK values only** (`CollegeCode = "FCAI"`), never navigation properties (`College = ...`).
5. Fixed-value columns use the **enum** (`Status = EntityStatus.Active`); EF stores the text. Add `using USMS.Data.Enums;` to the configuration file.
6. **No `DateTime.Now` / `DateTime.UtcNow`** or any changing value: every migration would see a change. Use a fixed value or `null` (e.g. `Permission.UpdatedAt = null`, `UpdatedByAdminID = null`).
7. `decimal` values use the `m` suffix (`3.70m`); `byte` / `short` columns take plain numbers.
8. Only values the team agreed on (8.3). Never invent names, years or numbers; leave the seed out until the value is known.
9. To change seed data later: edit the values in `HasData`, then a new migration (it creates `UpdateData` / `InsertData` / `DeleteData`). Do not change a seeded primary key.
10. Check: Build → `Add-Migration Test -Verbose` (the migration must contain `InsertData` for the table) → `Update-Database` → open the table data in SQL Server Object Explorer.

Example (structure only — the values in `< >` come from 8.3):

```csharp
// Seed data (fixed lookup values, agreed by the team)
builder.HasData(
    new College
    {
        CollegeCode = "FCAI",
        NameEn = "<English name>",
        NameAr = "<Arabic name>",
        EstablishedYear = <year>,
        DeanStaffID = null,
        LogoUrl = "img/logo-fcai.png",
        PhotoUrl = "img/fcai.jpg",
        Status = EntityStatus.Active,
        SophomoreCredits = 30,
        JuniorCredits = 72,
        SeniorCredits = 108,
        GraduationCredits = 132,
        AttendanceWarningPct = 75,
        ExamDeprivationPct = 65
    });
```

Order inside Group 1: College first (CreditLoadRule points to it). `DeanStaffID` and `Department.HeadStaffID` stay `null` in seed data; the dean and heads are set later through the system.

### 8.2 Test data (SQL script)

- One file: `Team Work/Backend/TestData/test-data.sql`, in the repo. It was written as **one complete file** (team decision, 24 November 2026), not in blocks per group. Its sections are still ordered by group (1 → 5) so each member can review the part of their own tables.
- Scope: **FCAI only** (the other colleges exist only as seed rows). Names, codes, rooms, times and exams follow the UI-UX prototype where it has them; where the prototype contradicts the agreed rules (e.g. two lectures a week), the rules win.
- Fixed IDs (other sections and later scripts refer to them): Department 1 CS · 2 IS · 3 IT · 4 AI; Person 1–7 instructors, 11–14 TAs, 21 University Admin (`ADM-UNI-001`), 22 College Admin FCAI (`ADM-FCAI-012`), 101–108 students; AcademicTerm 1 = 2025/2026 Second (past, results Published), 2 = 2026/2027 First (current).
- Contents: 4 departments, 13 rooms (`Main Hall 2` is a shared exam hall), 7 instructors, 4 TAs (no account), 2 admins, 8 students (Freshman → Senior; Sophomore and Freshman with `DepartmentID` NULL), 13 courses (general, single-department and shared), prerequisites, 17 offerings (4 in the past term), 17 groups, registration periods and forms (all advisor decisions), 36 enrollments with marks (10 in the past term), attendance, 5 exams with seats, schedule / exam publications, notifications, one grade correction and two permission changes (the `PermissionChangeLog` rows are placed after the admins, in the Group 4 part, because they need them).
- Values taken from the UI wherever it shows them: department heads (CS Rania El-Sayed, IS Amr Nassar, IT Nader Adel, AI Nabil Farouk), instructor departments, ranks and specializations from the college-admin Instructors page, Amr Nassar's office and specialization, Mariam's full profile (birth date and place, address, mobile, guardian, home phone, emergency contact, qualification, enrollment date), and the emergency contacts of Amr Nassar, Sara Adel and Hany Abbas. Other optional columns stay NULL. `LastSignInAt` stays NULL: it is set by the API at sign-in.
- Plain `INSERT` statements with explicit column lists; `SET IDENTITY_INSERT … ON/OFF` around tables with an `INT` identity key; enum columns as the enum text (`'Active'`, `'Freshman'`, `'LectureHall'`). The whole script runs in one transaction (`SET XACT_ABORT ON`), so an error inserts nothing.
- `PasswordHash` holds a placeholder: nobody can sign in with test accounts until the API writes real hashes.
- Run it once on a fresh database after `Update-Database` (SQL Server Object Explorer → right-click `USMS` → New Query → paste → Execute). To run it again: `Drop-Database`, `Update-Database`, run it.
- When a table changes (column added, renamed, constraint added), the same change must be made in this file in the same Pull Request.
- Test data is fake: never real national IDs, phone numbers or emails of real people.
- The test data only fills the database for testing; the API code does not depend on it. It follows every API rule (corrected 1 December 2026, section 9.3 note 4). The team may later replace it with the real courses of the college and its own course-to-department mapping, following the rules in section 9.3, note 4.

### 8.3 Seed values (agreed, 24 November 2026)

All four seed tables are written in `HasData` in the Group 1 configurations. Sources: the UI-UX Reference and the prototype source (`university-portal-source-FINAL.zip`).

| Table | Values |
|---|---|
| College | FCAI Faculty of Computers & Artificial Intelligence / كلية الحاسبات والذكاء الاصطناعي, 2020 · EDU Faculty of Education / كلية التربية, 1995 · ALS Faculty of Al-Alsun (Languages) / كلية الألسن, 2021 · SCI Faculty of Science / كلية العلوم, 2026 · TH Faculty of Tourism & Hotels / كلية السياحة والفنادق, 2024. All Active, defaults 30 / 72 / 108 / 132 / 75 / 65, `DeanStaffID` NULL (the dean is set by the test data / the system). `LogoUrl` = `img/logo-<code>.png` and `PhotoUrl` = `img/<code>.jpg` (code in lower case, e.g. `img/logo-fcai.png`, `img/fcai.jpg`): the image files are in the UI project's `public/img` folder. English names from `src/university-pages.tsx`; Arabic names and years agreed by the team (the years replace the prototype's) |
| GradeScale | A 90 → 4.00 · A− 85 → 3.70 · B+ 80 → 3.30 · B 75 → 3.00 · C+ 70 → 2.30 · C 60 → 2.00 · F 0 → 0.00 (prototype grading scale; replaces "To be confirmed" in the ERD). `A−` uses the minus sign U+2212, as in the ERD |
| CreditLoadRule | Same three bands for every college (team decision), RuleID 1–15: 0.00–1.99 → 12 · 2.00–2.99 → 18 · 3.00–4.00 → 21 |
| Permission | The 30 permissions of `src/permissions.ts` (9 Student, 7 Instructor, 14 College Admin): `key` → `PermissionKey`, `role` → `Role`, `group` → `GroupName`, `label`, `description`, `defaultOn` → `DefaultOn` and `IsEnabled`, `locked` → `IsLocked`. Changed 25 November 2026 (Add / Drop removed): `student.dropCourses` deleted (it was 31 permissions, 10 Student), and the description of `college.registrationPeriod` is now "Set registration dates.". The `requires` link has no column in the ERD; the API keeps the same list as `permissions.ts` in code and returns it as `requires` (section 14) |

---

## 9. All relationships in the skeleton

Configured in the file of the first column's table. All use `DeleteBehavior.Restrict`.

| No. | Foreign key | → Table | Navigation (dependent) | Inverse navigation (principal) | Type |
|---|---|---|---|---|---|
| R3 | `College.DeanStaffID` (NULL) | Staff | `DeanStaff` | `DeanOfCollege` | 1 : 1 |
| R5 | `CreditLoadRule.CollegeCode` | College | `College` | `CreditLoadRules` | 1 : N |
| R1 | `Department.CollegeCode` | College | `College` | `Departments` | 1 : N |
| R2 | `Department.HeadStaffID` (NULL) | Staff | `HeadStaff` | `HeadOfDepartment` | 1 : 1 |
| R4 | `Room.CollegeCode` (NULL) | College | `College` | `Rooms` | 1 : N |
| R6 | `UserAccount.PersonID` | Person | `Person` | `UserAccount` | 1 : 1 |
| R7 | `Student.DepartmentID` (NULL) | Department | `Department` | `Students` | 1 : N (Partial on the Student side) |
| R39 (new) | `Student.CollegeCode` | College | `College` | `Students` | 1 : N |
| R9 | `Student.AdvisorStaffID` (NULL) | Staff | `AdvisorStaff` | `AdvisedStudents` | 1 : N |
| R8 | `Staff.DepartmentID` | Department | `Department` | `StaffMembers` | 1 : N |
| R10 | `CollegeAdmin.CollegeCode` | College | `College` | `CollegeAdmins` | 1 : N |
| R40 (new) | `Course.CollegeCode` | College | `College` | `Courses` | 1 : N |
| R13 | `DepartmentCourse.DepartmentID` | Department | `Department` | `DepartmentCourses` | M : N, part 1 |
| R13 | `DepartmentCourse.CourseID` | Course | `Course` | `DepartmentCourses` | M : N, part 2 |
| R14 | `CoursePrerequisite.CourseID` | Course | `Course` | `Prerequisites` | 1 : N |
| R14 | `CoursePrerequisite.PrerequisiteCourseID` | Course | `PrerequisiteCourse` | `RequiredFor` | 1 : N |
| R15 | `CourseOffering.CourseID` | Course | `Course` | `Offerings` | 1 : N |
| R16 | `CourseOffering.TermID` | AcademicTerm | `Term` | `CourseOfferings` | 1 : N |
| R17 | `CourseOffering.InstructorStaffID` | Staff | `InstructorStaff` | `TaughtOfferings` | 1 : N |
| R18 | `CourseOffering.LectureRoomCode` | Room | `LectureRoom` | `LectureOfferings` | 1 : N |
| R29 | `CourseOffering.ApprovedByAdminID` (NULL) | CollegeAdmin | `ApprovedByAdmin` | `ApprovedOfferings` | 1 : N |
| R29 | `CourseOffering.PublishedByAdminID` (NULL) | CollegeAdmin | `PublishedByAdmin` | `PublishedOfferings` | 1 : N |
| R19 | `ClassGroup.OfferingID` | CourseOffering | `Offering` | `ClassGroups` | 1 : N |
| R20 | `ClassGroup.TAStaffID` | Staff | `TAStaff` | `AssistedGroups` | 1 : N |
| R21 | `ClassGroup.RoomCode` | Room | `Room` | `ClassGroups` | 1 : N |
| R22 | `SchedulePublication.CollegeCode` | College | `College` | `SchedulePublications` | 1 : N |
| R22 | `SchedulePublication.TermID` | AcademicTerm | `Term` | `SchedulePublications` | 1 : N |
| R23 | `RegistrationPeriod.CollegeCode` | College | `College` | `RegistrationPeriods` | 1 : N |
| R23 | `RegistrationPeriod.TermID` | AcademicTerm | `Term` | `RegistrationPeriods` | 1 : N |
| R25 | `RegistrationForm.StudentID` | Student | `Student` | `RegistrationForms` | 1 : N |
| R25 | `RegistrationForm.TermID` | AcademicTerm | `Term` | `RegistrationForms` | 1 : N |
| R26 | `RegistrationForm.AdvisorStaffID` (NULL) | Staff | `AdvisorStaff` | `ReviewedRegistrationForms` | 1 : N |
| R30 | `Enrollment.StudentID` | Student | `Student` | `Enrollments` | 1 : N |
| R30 | `Enrollment.OfferingID` | CourseOffering | `Offering` | `Enrollments` | 1 : N |
| R24 | `Enrollment.GroupID` (NULL) | ClassGroup | `Group` | `Enrollments` | 1 : N |
| R38 | `Notification.LoginID` | UserAccount | `UserAccount` | `Notifications` | 1 : N |
| R31 | `ClassSession.OfferingID` | CourseOffering | `Offering` | `ClassSessions` | 1 : N |
| R32 | `ClassSession.GroupID` (NULL) | ClassGroup | `Group` | `ClassSessions` | 1 : N |
| R27 | `Attendance.SessionID` | ClassSession | `Session` | `Attendances` | 1 : N |
| R27 | `Attendance.EnrollmentID` | Enrollment | `Enrollment` | `Attendances` | 1 : N |
| R27 | `Attendance.RecordedByStaffID` | Staff | `RecordedByStaff` | `RecordedAttendances` | 1 : N |
| R33 | `Exam.OfferingID` | CourseOffering | `Offering` | `Exams` | 1 : N |
| R34 | `Exam.RoomCode` | Room | `Room` | `Exams` | 1 : N |
| R35 | `Exam.HeadStaffID` | Staff | `HeadStaff` | `HeadedExams` | 1 : N |
| R28 | `ExamSeat.ExamID` | Exam | `Exam` | `ExamSeats` | 1 : N |
| R28 | `ExamSeat.EnrollmentID` | Enrollment | `Enrollment` | `ExamSeats` | 1 : N |
| R36 | `ExamPublication.CollegeCode` | College | `College` | `ExamPublications` | 1 : N |
| R36 | `ExamPublication.TermID` | AcademicTerm | `Term` | `ExamPublications` | 1 : N |
| R37 | `Permission.UpdatedByAdminID` (NULL) | UniversityAdmin | `UpdatedByAdmin` | `UpdatedPermissions` | 1 : N |
| R41 (new) | `GradeCorrection.EnrollmentID` | Enrollment | `Enrollment` | `GradeCorrections` | 1 : N |
| R42 (new) | `GradeCorrection.CorrectedByAdminID` | CollegeAdmin | `CorrectedByAdmin` | `GradeCorrections` | 1 : N |
| R43 (new) | `PermissionChangeLog.PermissionKey` | Permission | `Permission` | `ChangeLogs` | 1 : N |
| R44 (new) | `PermissionChangeLog.ChangedByAdminID` | UniversityAdmin | `ChangedByAdmin` | `PermissionChanges` | 1 : N |

### 9.1 General Division and courses offered to departments

The ERD was changed for two real cases: students in years 1–2 (Freshman, Sophomore) belong to the General Division and have no department yet, and some courses are general (Math, English, Database I) or shared between departments (Software for CS and IS).

| Change | Meaning |
|---|---|
| `Student.DepartmentID` NULL | NULL in years 1–2 (shown as "General Division" in the UI); required from Junior. R7 is Partial on the Student side. |
| `Student.CollegeCode` (R39 "College enrolls Student") | The student's college, needed because a student without a department has no other link to a college. |
| `Course.DepartmentID` removed, `Course.CollegeCode` added (R40 "College offers Course") | A course belongs to its college. Course code is unique within the college: `(CollegeCode, Code)`. |
| R13 renamed **"Course offered to Department"**, now M:N → table `DepartmentCourse (DepartmentID, CourseID)` | The course is offered to the students of that department; the department does not own it. No rows = general course for the whole college; one row = one department; several rows = shared course. Partial on both sides. |

The course is still linked to departments — through `DepartmentCourse`, not through a column in `Course`. If an older file (ERD PDF / md / html) still shows `Course.DepartmentID` and R13 as 1:N, that file is outdated; this section wins.

Rules enforced in the API (the database cannot enforce them):
- `Student.DepartmentID` stays NULL in Freshman and Sophomore and is required from Junior; when set, the department must be in the student's college.
- Every `DepartmentCourse` row links a department and a course of the same college. Every Junior or Senior course needs at least one row.
- **Courses shown to a student in registration:** years 1–2 see all courses of their college at Freshman/Sophomore level; years 3–4 see the courses offered to their department plus the general courses they have not passed. In every case: course level ≤ student level, offered in the current term, not passed yet, prerequisites passed. Compare levels with `allowedLevels.Contains(...)`, never `<=` inside the query (the level is stored as text).
- The instructor of an offering comes from one of the course's departments; for a general course, any instructor of the college.
- Registration form: when the student has no department, show "General Division" and leave out the Head of Department signature.

UI changes agreed with this design: multi-select departments in the Add/Edit Course pop-up (none = general course); a "General Courses" card on the College Admin Courses page; department optional for Freshman/Sophomore in the Add/Edit Student pop-up; a "General Division" group wherever students are counted by department (College Dashboard, College record, Statistics).

### 9.2 Log tables (added 24 November 2026)

The agreed UI logs two kinds of change, and the 29 tables had nowhere to keep them: a grade corrected after the results were published (with a required reason) and every permission switched on or off by the University Admin (the "change log" on the Permissions page). Two tables were added. Rows are only inserted, never updated or deleted.

| Table | Group | Columns |
|---|---|---|
| `GradeCorrection` | 4 Registration | `CorrectionID` INT PK · `EnrollmentID` INT FK → Enrollment · `Component` NVARCHAR(10) (`GradeComponent`: Attendance / Practical / Midterm / Oral / Final) · `OldMark` DECIMAL(4,1) NULL · `NewMark` DECIMAL(4,1) · `Reason` NVARCHAR(300) · `CorrectedByAdminID` INT FK → CollegeAdmin · `CorrectedAt` DATETIME2 |
| `PermissionChangeLog` | 1 Organisation | `ChangeID` INT PK · `PermissionKey` NVARCHAR(60) FK → Permission · `OldIsEnabled` BIT · `NewIsEnabled` BIT · `ChangedByAdminID` INT FK → UniversityAdmin · `ChangedAt` DATETIME2 |

Relationships (all 1 : N, Partial on the "one" side, Total on the log side): R41 Enrollment has GradeCorrection · R42 CollegeAdmin makes GradeCorrection · R43 Permission has PermissionChangeLog · R44 UniversityAdmin makes PermissionChangeLog.

Rules for the API:
- A correction updates the mark in `Enrollment` **and** inserts one `GradeCorrection` row in the same transaction; `Reason` is required.
- A permission change updates `Permission.IsEnabled`, `UpdatedByAdminID`, `UpdatedAt` **and** inserts one `PermissionChangeLog` row. "Reset to defaults" inserts one row for every permission it changes.
- The College Admin's "Recent activity" (University Admin → College Admins → View) has no table: it is built from `UserAccount.LastSignInAt`, the offerings the admin approved or published (`ApprovedByAdminID`, `PublishedByAdminID` with their dates) and the admin's `GradeCorrection` rows.

The inverse collections were added to `Enrollment` (Group 4), `CollegeAdmin` and `UniversityAdmin` (Group 2) and `Permission` (Group 1); the two new DbSets were added to `UsmsDbContext.cs`.

### 9.3 Notes from the final review (1 December 2026)

The ERD files are final and are not changed again. The code follows the ERD tables (section "Tables" of the ERD and section 5 of the Database Design Documentation).

1. **Surrogate keys of weak entities.** In the ERD diagram a weak entity shows its partial key (`CreditLoadRule` → `RuleID`, `ClassSession` → `SessionNumber`, `Exam` → `ExamType`). In the tables each one has a number key (`RuleID`, `SessionID`, `ExamID`), and the owner key plus the partial key is a unique index. This comes from the Database Design Documentation (13 October 2026); the code follows it. For `ClassSession` the number key is required: `GroupID` is NULL for a lecture, and a primary key column cannot be NULL.
2. **ClassSession numbering (follows the UI).** `SessionNumber` starts at 1 for the lectures of an offering and again at 1 for every group (the student Attendance page shows the Lecture tab and the Section / Lab tab, each from "01", from `sessionNumber` as the API sends it). So the unique index is `(OfferingID, GroupID, SessionNumber)`, as in the ERD tables. The "Key" cell of `ClassSession` in the ERD entity list says `OfferingID + SessionNumber`; read it as `OfferingID + GroupID + SessionNumber`.
3. **When a grade correction is allowed (follows the ERD).** A College Admin corrects a mark, and a `GradeCorrection` row is inserted (section 9.2), only after the results are published (`ResultStatus = Published`). Before that, the admin returns the results to the instructor (`Returned` with a `ReturnReason`), and the instructor edits the marks.
4. **Test data rules.** The test data script (8.2) follows every API rule; no API code depends on its rows. Corrected on 1 December 2026: `DepartmentCourse` rows added so IS 301 is also offered to CS, CS 315 and AI 220 also to IS; past-term offerings, groups, forms and passed enrollments added so every current enrollment has its prerequisites passed; the grade correction is dated after the results were published. When the team replaces the data with the real courses, it must keep these rules: every `DepartmentCourse` row links a department and a course of the same college; every Junior / Senior course has at least one row; the instructor of an offering is from one of the course's departments (any college instructor for a general course); a student is enrolled only in courses visible to them (section 9.1) whose prerequisites they passed in an earlier term; keep the column format and the fixed IDs of 8.2, or update every row that refers to them.
5. **TPT cascade links (accepted exception).** EF creates the inheritance links with `ON DELETE CASCADE`: `Student`, `Staff`, `Admin` → `Person`, and `UniversityAdmin`, `CollegeAdmin` → `Admin`. They only remove the child row together with its parent row. The ERD says nothing about delete behaviour and people are never deleted (only `Status` changes), so this is accepted and not changed. Every other relationship stays `Restrict`.
6. **Document locations in the repo.** `Team Work/Backend/docs/` holds this file, `API Requirements for Backend.md`, `USMS Database ERD.md` and `Permission parents.md`. The project copies are the master; the repo copies are updated from them.

---

## 10. Git workflow

- `main` is the shared version and must always build. Two direct pushes to `main` were made by the Team Leader: the skeleton, and the full implementation (22 November 2026). Nobody else works on `main` directly.
- **Review fixes:** pull `main` → branch `feature/db-<group>` (e.g. `feature/db-people`) → change only your group's files → Pull Request → merge.
- Before committing, check **Git Changes** / `git status`: no files from `bin/`, `obj/` or `Migrations/`.
- Never edit `UsmsDbContext.cs` or the `Enums` folder. Never edit another group's files. Any change to a relationship, FK or navigation name is agreed in the team group first.
- Anyone who had **local, unpushed work** on their group files before 22 November: do not push it. Discard it, pull `main`, and compare against `main` instead (otherwise it conflicts).

### 10.1 API work (from 1 December 2026)

- The API (`USMS.API`) is not split between members. It is built in **one ordered sequence**, in one Claude Code session, by Arwa Ayman: foundation (project, settings, sign-in, shared endpoints) → Student → Instructor → College Admin → University Admin (the build order of section 14).
- Claude Code never runs a git command (no commit, push, pull, branch or checkout) and never changes `USMS.Data`. Arwa reviews each finished step and pushes it by hand.
- A local progress file (`docs/API Progress.md`, with Claude Code's `CLAUDE.md`; both kept on Arwa's machine and not pushed) records the finished steps, the decisions taken while building and the next step; Claude Code reads it at the start of every session and updates it at the end. Every agreement that matters to the team still goes into section 14 of this file.

---

## 11. Known issues and answers

| Symptom | Cause / fix |
|---|---|
| "A project with an Output Type of Class Library cannot be started directly" | Normal: `USMS.Data` is a library. Use Build, not Run. |
| Warning icon on `Microsoft.EntityFrameworkCore.SqlServer`, NU1902 / NU1903 for `System.Security.Cryptography.Pkcs` 9.0.x | SqlClient brings an old Pkcs version. Fixed by referencing `System.Security.Cryptography.Pkcs` 10.0.* directly (already in the csproj). |
| Many CS0234 errors ("EntityFrameworkCore does not exist") after deleting `obj` | Right-click the solution → Restore NuGet Packages, then Build. Do not delete `bin` / `obj`; `.gitignore` already keeps them out of Git. |
| `Add-Migration` shows only "…ErrorActionPreference… RemoteException" | Run it again with `-Verbose` to see the real error. |
| "There is already an object named …" on `Update-Database` | The local `Migrations` folder was deleted while the database still exists → `Drop-Database`, then migrate again. |
| `git add` prints "LF will be replaced by CRLF" | Harmless line-ending warning (files were generated on Linux). |
| A column named like `DepartmentID1` appears in a migration | A navigation was added without updating the matching `WithMany` / `WithOne`. Do not add or rename navigations; they are all in the skeleton. |
| Merge conflict in a group file after pulling | Local work made before 22 November. Keep the `main` version, then apply only the review fixes. |

---

## 12. How Claude should help in this project

- Reply in Egyptian Arabic, simply and step by step; all code, comments and files in English. In Arabic replies, keep each line in one language: English terms (file names, class names, commands) go on their own lines. Do not put English sentences in code blocks; use code blocks only for real code.
- Follow this file and the ERD. Do not invent columns, names or rules; if something is missing or conflicts, say so and ask.
- When a member names their group, follow section 13.
- When a member is **practising EF Core**, let them write the code first, then review it against this file (names, types, enums, NULL, lengths, indexes, Fluent API only).
- Keep the stack consistent: .NET 10, EF Core 10, SQL Server, Visual Studio 2026.
- When this file becomes outdated (a rule changes, a review point is decided, the `InitialCreate` migration is done, `USMS.API` is added), update it in the project.

---

## 13. Review per group (from 22 November 2026)

### 13.1 What Claude does when a member names their group

1. Name the group and list its two folders and every file in them (from the tables below).
2. Say in one short line what is already done in those files (section 5 items 1–4, plus the group's relationships from the skeleton).
3. List **everything in 13.3 for the group — every item, nothing left out** — under the same headings used there, in this order: **Data needed** (seed data or values the team must supply), **Team decisions** (not in the ERD; the team accepts or rejects), **Review** (check in the files against the ERD), **API rules** (not enforced by the database; for when the API is written), **Notes** (differences from older documents, anything else to know). For every item say what it is, which file, and what the member must do (supply data, raise it in the team group, check, or just know it). If a heading has no items for the group, say "nothing" under it.
4. Data: for Group 1, explain that the seed data is already written (8.3) and what to check (values, every column, standard 8.1). For every group, explain that the test data for their tables is already in their section of the test data script (8.2): what it contains, and that any change to their tables must also be made there. No group adds `HasData` outside the four seed tables.
5. Give the general checklist (13.2) and walk the member through it one table at a time if they ask.
6. If the member finds a mismatch with the ERD, show the corrected code for that file only. If the fix touches another group's file, a relationship, a navigation name, an enum or `UsmsDbContext.cs`, say it must be agreed in the team group first.
7. Do not rewrite or "improve" files that already match the ERD.

### 13.2 General checklist (every group)

For every table in the group, compare the entity and configuration with section 5 of the Database Design Documentation:
- Every column exists, with the exact name and C# type (section 6.3).
- NULL columns have `?`; NOT NULL strings have `= null!`.
- Every string has `HasMaxLength` with the ERD length; every decimal has `HasPrecision`.
- Fixed-value columns use the shared enum with `HasConversion<string>().HasMaxLength(n)`.
- The unique indexes listed in section 5 item 3 for this group are present.
- Then: Build → `Add-Migration Test -Verbose` → `Update-Database` → open the tables in SQL Server Object Explorer and check the column types.

### 13.3 Folders, files and open items

Folders for every group: `USMS.Data/Entities/<Folder>/` and `USMS.Data/Configurations/<Folder>/`. Each table has `<Table>.cs` and `<Table>Configuration.cs`. In every group, **Review** also includes the general checklist (13.2).

**Group 1 — Organisation & Lookups** — Moroge Mohamed Mahmoud — folder `Organisation`
Files: College, CreditLoadRule, Department, Room, GradeScale, Permission, PermissionChangeLog (new, section 9.2).
- Data needed:
  1. Seed data is written (8.3) in College, GradeScale, CreditLoadRule and Permission configurations. Review it: values as in 8.3, every column set, College first. Any change to a seed value goes back into 8.3.
  2. Test data for Department and Room is in the Group 1 section of the test data script (8.2). Review it; do not use `HasData` for them.
  3. Changed 25 November 2026 in `PermissionConfiguration.cs`: `student.dropCourses` removed (30 permissions) and the `college.registrationPeriod` description changed (8.3). The next migration contains one `DeleteData` and one `UpdateData` for `Permission`. The test data does not use `student.dropCourses`.
- Team decisions:
  1. Decided (24 November 2026): the College defaults (30 / 72 / 108 / 132 / 75 / 65) keep `HasDefaultValue`; 0 is never a valid value for these columns. (Reason it was asked: if the API saves 0, EF sends nothing and the database puts the default instead.) No code change.
- Review:
  1. Department unique index `(CollegeCode, Code)`; the 1:1 relationships R3 and R2 create their own unique indexes.
  2. `Room.CollegeCode` is NULL (shared rooms).
  3. New table `PermissionChangeLog` (section 9.2): columns, `PermissionKey` length 60, relationships R43 / R44; new collection `Permission.ChangeLogs`.
- API rules:
  1. `Permission.Role` uses `UserRole`, but a permission is only for Student / Instructor / CollegeAdmin, never `UniversityAdmin`.
  2. `Permission.IsLocked = true` means the permission is always on (cannot be disabled).
  3. Every permission change also inserts a `PermissionChangeLog` row; "Reset to defaults" inserts one row per changed permission (section 9.2).
- Notes:
  1. `Room.Type` stores `LectureHall` / `ExamHall` without a space (section 6.4).

**Group 2 — People** — Arwa Ayman Mohamed — folder `People`
Files: Person, UserAccount, Student, Staff, Admin, UniversityAdmin, CollegeAdmin.
- Data needed: no seed data (`HasData` is not used in this group). Test data for these tables is already in the Group 2 section of the test data script (8.2); review it.
- Team decisions: nothing.
- Review:
  1. Already reviewed with the Team Leader (EF guide PDF for Group 2); only re-check against the checklist.
  2. Unique indexes: `Person.NationalID`, `UserAccount.Email`, CollegeAdmin `CollegeCode` filtered on `[IsActive] = 1`.
  3. New collections from the log tables (section 9.2): `CollegeAdmin.GradeCorrections`, `UniversityAdmin.PermissionChanges`.
- API rules:
  1. `Student.DepartmentID` stays NULL in Freshman / Sophomore and is required from Junior; the department must be in the student's college (section 9.1).
  2. `PasswordHash` stores a hash only, never the password.
- Notes:
  1. `Person.Gender` stays `string` (10); the ERD does not list its values.
  2. `Student.CollegeCode` is new and `Student.DepartmentID` is NULL (section 9.1); the ERD PDF still shows the old shape.

**Group 3 — Catalogue & Schedule** — Mennat Allah Mohamed Attallah — folder `Catalogue`
Files: AcademicTerm, Course, CoursePrerequisite, CourseOffering, ClassGroup, SchedulePublication, DepartmentCourse.
- Data needed: no seed data (`HasData` is not used in this group). Test data (terms, courses, prerequisites, offerings, groups, `DepartmentCourse` rows) is already in the Group 3 section of the test data script (8.2); review it.
- Team decisions:
  1. Decided (24 November 2026): unique index `(AcademicYear, TermName)` added in `AcademicTermConfiguration.cs`: the same term is not added twice in one year.
  2. Decided (24 November 2026): check constraint `CK_CoursePrerequisite_NotSelf` (`[CourseID] <> [PrerequisiteCourseID]`) added in `CoursePrerequisiteConfiguration.cs`: a course is not its own prerequisite.
  3. Decided (24 November 2026): check constraint `CK_CourseOffering_ReturnReason` added in `CourseOfferingConfiguration.cs`: when `ResultStatus = Returned`, `ReturnReason` must not be NULL or empty.
- Review:
  1. `Course` has `CollegeCode` (not `DepartmentID`) and the unique index `(CollegeCode, Code)`.
  2. AcademicTerm filtered unique index on `IsCurrent` where `[IsCurrent] = 1`.
  3. Unique indexes CourseOffering `(CourseID, TermID)` and ClassGroup `(OfferingID, GroupNumber)`.
- API rules:
  1. Lecture end time = `LectureStart` + credit hours; group duration is 2 hours (ERD notes, not stored).
  2. `ReturnReason` required when Returned: the database rejects it (decision 3); the API still checks it first to return a clear error message.
  3. Every `DepartmentCourse` row links a department and a course of the same college; every Junior / Senior course needs at least one row; course visibility in registration and the instructor rule (section 9.1).
- Notes:
  1. The ERD PDF still shows `Course.DepartmentID` and R13 as 1:N; section 9.1 is the current design.

**Group 4 — Registration** — Yara Nehad Abu El Hassan — folder `Registration`
Files: RegistrationPeriod, RegistrationForm, Enrollment, Notification, GradeCorrection (new, section 9.2).
- Data needed: no seed data (`HasData` is not used in this group). Test data is already in this group's section of the test data script (8.2); review it.
- Team decisions:
  1. Decided (24 November 2026): check constraint `CK_RegistrationForm_AdvisorNote` added in `RegistrationFormConfiguration.cs`: when `Decision = ChangesRequested`, `AdvisorNote` must not be NULL or empty.
- Review:
  1. Unique indexes RegistrationForm `(StudentID, TermID)` and Enrollment `(StudentID, OfferingID)`.
  2. `RegistrationPeriod` key is composite `(CollegeCode, TermID)`, with no separate `PeriodID`, as in the ERD tables.
  3. Marks are `DECIMAL(4,1)` NULL.
  4. New table `GradeCorrection` (section 9.2): columns, `GradeComponent` enum, `DECIMAL(4,1)` marks, relationships R41 / R42; new collection `Enrollment.GradeCorrections`.
- API rules:
  1. `AdvisorNote` required when ChangesRequested: the database rejects it (decision 1); the API still checks it first to return a clear error message.
  2. Mark limits: attendance 10, practical 20, midterm 30, oral 10, final 30.
  3. `Notification.IsRead`, `Notification.CreatedAt`, `RegistrationForm.SavedAt`, `Enrollment.RegisteredAt` have no database default in the ERD; the API sets them.
  4. A grade correction updates the mark in `Enrollment` and inserts a `GradeCorrection` row in the same transaction; `Reason` is required (section 9.2).
- Notes:
  1. `Notification.LoginID NVARCHAR(20)` is correct. Some older copies of the Database Design Documentation show `Notification.UserID INT`: in that older version `UserAccount` had a number key `UserID` (and College / Room had `CollegeID` / `RoomID`). The current version removed those number keys and uses `LoginID`, `CollegeCode` and `RoomCode` as the keys, so the foreign key follows them. It is the same link, not an extra column.

**Group 5 — Teaching & Exams** — Esraa Saad Hamed — folder `TeachingExams`
Files: ClassSession, Attendance, Exam, ExamSeat, ExamPublication.
- Data needed: no seed data (`HasData` is not used in this group). Test data is already in this group's section of the test data script (8.2); review it.
- Team decisions:
  1. Decided (24 November 2026): unique index `(OfferingID, GroupID, SessionNumber)` added in `ClassSessionConfiguration.cs`, with `.HasFilter(null)` so lecture sessions (`GroupID` NULL) are checked too: a session number is not repeated for the same offering and group.
- Review:
  1. Unique indexes Exam `(OfferingID, ExamType)` and ExamSeat `(ExamID, SeatNumber)`.
  2. `ClassSession.GroupID` is NULL (NULL = lecture session).
- API rules:
  1. `Exam.EndTime` after `StartTime`; the exam room capacity.
  2. Attendance warning and exam deprivation use the college percentages (`AttendanceWarningPct`, `ExamDeprivationPct`).
- Notes:
  1. `ExamPublication` has no "published by" admin column in the ERD, so none was added.

---

## 14. API agreements with the frontend (25 November 2026)

The full list of endpoints is in `Frontend/API Requirements for Backend.md` (written by the frontend, agreed by the backend on 25 November 2026). That file is the contract; this section keeps the backend decisions in one place.

| Topic | Agreement |
|---|---|
| JSON names | camelCase (the .NET default): `StudentID` → `studentID` |
| Enums | Sent and received as text (`JsonStringEnumConverter`), the same values as the shared enums |
| Errors | HTTP status plus `{ code, message, fieldErrors? }`; 409 for conflicts |
| Add / Drop | Removed. `RegistrationPeriod` stays as it is (opens, closes, `ManualOverride`); status Scheduled / Open / Closed is computed. A student removes a course only while registration is Open and `student.registerCourses` is on |
| Class sessions | Generated by the API when the lecture schedule is published: one `ClassSession` per week for every offering (lecture, `GroupID` NULL) and every group, from the term start to the term end. `SessionNumber` starts at 1 for the lectures and for every group (section 9.3 note 2). Re-publishing updates only future sessions; sessions with attendance are never changed |
| Sign-in | One JWT per sign-in, valid 8 hours, no refresh token |
| Needs attention | Computed by the API and returned as a field of the dashboard response |
| Contact fields | Only the Contact fields listed in the frontend file are editable through `PUT /api/me/contact`; everything else is read only |
| New endpoint | `POST /api/college/schedule/offerings` creates a `CourseOffering` in the current term (body: `courseID`, `instructorStaffID`, `lectureDay`, `lectureStart`, `lectureRoomCode`; term and college from the server). 409 if the course is already offered in the term or on a conflict |
| Permission parents | The permissions endpoint returns `requires` (the parent `permissionKey`, or null) for every permission, from a list in the API code that matches `permissions.ts`. Not stored in the database |
| Transcript (1 December 2026) | `GET /api/student/transcript` answers 200 even when `student.downloadTranscript` is off: the permission only locks Print / Download in the UI (the download is the browser's print, no server action). A term is sent only when all of the student's courses in it are `Published`; the same rule decides `published` on the Results page (section 9g of the frontend file) |
| Retaken courses (1 December 2026) | A student may register again only a course they failed (a passed course is never shown again). Results and transcript list every attempt, one row per `Enrollment`, in its own term. Semester and cumulative GPA count every attempt (a failed attempt stays in the GPA; no replacement). Earned hours count passed courses only, so a course is earned once |
| Sign-in errors (1 December 2026) | Portal checked first from the login ID prefix (`ST-` student, `INS-` instructor, `ADM-` admin, both admin roles): 400 `invalid_login_id`. Unknown ID or wrong password: 401 `invalid_credentials` (same message). `UserAccount.Status` Inactive or College Admin `IsActive` false: 403 `account_inactive`. Passwords use `PasswordHasher<UserAccount>`. In Development, test accounts with the placeholder hash get the password from `DevSeed:TestPassword` (`Test@2026`) at startup |
| Student pages (1 December 2026, frontend sections 9e–9g) | Registration: `student { loginID, nameEn, departmentName }` and `advisor { name }` added; `PUT /api/student/registration/enrollments/{enrollmentID}/group` changes the group (same checks as the add, no credit check, does not change the saved form; the student saves again); every registered course is always in `available[]` with `isRegistered` true. Attendance: only sessions with a recorded status; course `percent` = attended ÷ total rounded half up to a whole number; no recorded session → total 0, percent 0, status null; status `AtRisk` below `College.AttendanceWarningPct`, `Warning` up to 84, `Good` from 85 (85 is a constant in the API code); the overall percent (dashboard, advising) = all attended ÷ all recorded sessions of the term, rounded the same way. Schedule meetings come from current enrollments. Results: `gradeScale` stays inside the response; no mark of an unpublished course is ever sent. Exams: `completed` for every exam, from exam date + end time against Cairo time; no notes field |
| Instructor pages (1 December 2026, frontend sections 9i–9j) | Dashboard and instructor profile shapes accepted. Pulse limits are constants in the API code: attendance below 80, cumulative GPA below 2.50 (students with no published result not counted); `followUpCount` counts each advisee once. `pendingGradeEntries` counts empty Attendance / Practical / Midterm / Oral marks of `Draft` offerings only. Lecture end = `LectureStart` + credit hours. Advisee record: `currentCourses` always has the current enrollments (the page shows them only when `registered`); `registered` = a saved `RegistrationForm` for the current term. Decision: `Approved` clears `AdvisorNote` and sets `DecidedAt`; `ChangesRequested` needs a non-blank note of at most 500 characters (400 `validation_error`, `fieldErrors.note`) and sets `DecidedAt`; `AwaitingSignature` (Undo) clears both. `instructor.viewAdvisees` off → 403 `permission_disabled` on the four advising endpoints |
| Build order | Authentication and shared endpoints → Student → Instructor → College Admin → University Admin. Send the Swagger link to the frontend when the first endpoints are ready |

