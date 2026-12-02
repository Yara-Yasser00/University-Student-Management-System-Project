using USMS.Data.Enums;

namespace USMS.API.Dtos.Shared;

// GET /api/notifications (9b point 2).
public class NotificationDto
{
    public int NotificationID { get; set; }
    public string Title { get; set; } = null!;
    public string Body { get; set; } = null!;
    public bool IsRead { get; set; }
    public DateTime CreatedAt { get; set; }
}

// GET /api/terms/current (section 2).
public class CurrentTermDto
{
    public int TermID { get; set; }
    public string AcademicYear { get; set; } = null!;
    public TermName TermName { get; set; }
}

// GET /api/lookups/terms (9s).
public class TermLookupDto
{
    public int TermID { get; set; }
    public string AcademicYear { get; set; } = null!;
    public TermName TermName { get; set; }
    public bool IsCurrent { get; set; }
}

// GET /api/lookups/colleges (9b point 6).
public class CollegeLookupDto
{
    public string CollegeCode { get; set; } = null!;
    public string NameEn { get; set; } = null!;
}

// GET /api/lookups/departments?collegeCode= (section 7; fields not fixed by the API file).
public class DepartmentLookupDto
{
    public int DepartmentID { get; set; }
    public string CollegeCode { get; set; } = null!;
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
}

// GET /api/lookups/rooms (section 7; fields not fixed by the API file, ERD column names).
public class RoomLookupDto
{
    public string RoomCode { get; set; } = null!;
    public string Building { get; set; } = null!;
    public RoomType Type { get; set; }
    public short Capacity { get; set; }
    public string? CollegeCode { get; set; }
}

// GET /api/lookups/grade-scale (same shape as gradeScale in 9g).
public class GradeScaleDto
{
    public string Letter { get; set; } = null!;
    public byte MinTotal { get; set; }
    public decimal GradePoints { get; set; }
}
