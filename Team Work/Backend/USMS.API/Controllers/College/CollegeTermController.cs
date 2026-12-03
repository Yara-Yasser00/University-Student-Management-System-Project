using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using USMS.API.Dtos.Colleges;
using USMS.API.Infrastructure;
using USMS.API.Services.Colleges;
using USMS.Data.Enums;

namespace USMS.API.Controllers.Colleges;

// College Admin term work (9r, 9s, 9w): lecture schedule, registration period, academic rules,
// exams, results and statistics. The college comes from the token; permissions protect writes (9n).
[ApiController]
[Route("api/college")]
[Authorize(Roles = Roles.CollegeAdmin)]
public class CollegeTermController : ControllerBase
{
    private readonly CollegeScheduleService _schedule;
    private readonly CollegeRulesService _rules;
    private readonly CollegeExamService _exams;
    private readonly CollegeResultsService _results;
    private readonly CollegeStatisticsService _statistics;

    public CollegeTermController(CollegeScheduleService schedule, CollegeRulesService rules, CollegeExamService exams,
        CollegeResultsService results, CollegeStatisticsService statistics)
    {
        _schedule = schedule;
        _rules = rules;
        _exams = exams;
        _results = results;
        _statistics = statistics;
    }

    // ---------- Lecture schedule (college.lectureSchedule) ----------

    [HttpGet("schedule")]
    public async Task<ActionResult<SchedulePageDto>> Schedule([FromQuery] AcademicLevel? level) => Ok(await _schedule.GetAsync(level));

    [HttpPost("schedule/offerings")]
    [RequirePermission("college.lectureSchedule")]
    public async Task<ActionResult<ScheduleOfferingDto>> CreateOffering([FromBody] OfferingSaveRequest body)
        => StatusCode(StatusCodes.Status201Created, await _schedule.CreateOfferingAsync(body));

    [HttpPut("schedule/offerings/{offeringID:int}")]
    [RequirePermission("college.lectureSchedule")]
    public async Task<ActionResult<ScheduleOfferingDto>> UpdateOffering(int offeringID, [FromBody] OfferingSaveRequest body)
        => Ok(await _schedule.UpdateOfferingAsync(offeringID, body));

    [HttpPost("schedule/groups")]
    [RequirePermission("college.lectureSchedule")]
    public async Task<ActionResult<ScheduleGroupDto>> CreateGroup([FromBody] GroupSaveRequest body)
        => StatusCode(StatusCodes.Status201Created, await _schedule.CreateGroupAsync(body));

    [HttpPut("schedule/groups/{groupID:int}")]
    [RequirePermission("college.lectureSchedule")]
    public async Task<ActionResult<ScheduleGroupDto>> UpdateGroup(int groupID, [FromBody] GroupSaveRequest body)
        => Ok(await _schedule.UpdateGroupAsync(groupID, body));

    [HttpDelete("schedule/groups/{groupID:int}")]
    [RequirePermission("college.lectureSchedule")]
    public async Task<IActionResult> DeleteGroup(int groupID)
    {
        await _schedule.DeleteGroupAsync(groupID);
        return NoContent();
    }

    [HttpPost("schedule/publish")]
    [RequirePermission("college.lectureSchedule")]
    public async Task<ActionResult<PublishResponse>> PublishSchedule([FromQuery] AcademicLevel? level)
        => Ok(await _schedule.PublishAsync(level));

    // ---------- Registration period ----------

    [HttpGet("registration-period")]
    public async Task<ActionResult<RegistrationPeriodDto>> RegistrationPeriod() => Ok(await _rules.GetPeriodAsync());

    [HttpPut("registration-period")]
    [RequirePermission("college.registrationPeriod")]
    public async Task<ActionResult<RegistrationPeriodDto>> SaveRegistrationPeriod([FromBody] RegistrationPeriodRequest body)
        => Ok(await _rules.SavePeriodAsync(body));

    [HttpPost("registration-period/close-now")]
    [RequirePermission("college.overrideRegistration")]
    public async Task<IActionResult> CloseNow()
    {
        await _rules.SetOverrideAsync(ManualOverride.ForcedClosed);
        return NoContent();
    }

    [HttpPost("registration-period/reopen")]
    [RequirePermission("college.overrideRegistration")]
    public async Task<IActionResult> Reopen()
    {
        await _rules.SetOverrideAsync(ManualOverride.ForcedOpen);
        return NoContent();
    }

    [HttpPost("registration-period/use-dates")]
    [RequirePermission("college.overrideRegistration")]
    public async Task<IActionResult> UseDates()
    {
        await _rules.SetOverrideAsync(ManualOverride.None);
        return NoContent();
    }

    // ---------- Academic rules ----------

    [HttpGet("rules")]
    public async Task<ActionResult<RulesDto>> Rules() => Ok(await _rules.GetRulesAsync());

    [HttpPut("rules")]
    [RequirePermission("college.editRules")]
    public async Task<ActionResult<RulesDto>> SaveRules([FromBody] RulesUpdateRequest body) => Ok(await _rules.SaveRulesAsync(body));

    // ---------- Exams (college.exams) ----------

    [HttpGet("exams")]
    public async Task<ActionResult<ExamsAdminPageDto>> Exams([FromQuery] ExamType? type, [FromQuery] AcademicLevel? level)
        => Ok(await _exams.GetAsync(type, level));

    [HttpPost("exams")]
    [RequirePermission("college.exams")]
    public async Task<ActionResult<AdminExamDto>> CreateExam([FromBody] ExamSaveRequest body)
        => StatusCode(StatusCodes.Status201Created, await _exams.CreateAsync(body));

    [HttpPut("exams/{examID:int}")]
    [RequirePermission("college.exams")]
    public async Task<ActionResult<AdminExamDto>> UpdateExam(int examID, [FromBody] ExamSaveRequest body)
        => Ok(await _exams.UpdateAsync(examID, body));

    [HttpPost("exams/seats")]
    [RequirePermission("college.exams")]
    public async Task<ActionResult<SeatsResponse>> AssignSeats([FromQuery] ExamType? type, [FromBody] SeatsRequest body)
        => Ok(await _exams.AssignSeatsAsync(type, body));

    [HttpPost("exams/publish")]
    [RequirePermission("college.exams")]
    public async Task<ActionResult<PublishResponse>> PublishExams([FromQuery] ExamType? type)
        => Ok(await _exams.PublishAsync(type));

    // ---------- Results ----------

    [HttpGet("results")]
    public async Task<ActionResult<ResultsListDto>> Results([FromQuery] AcademicLevel? level, [FromQuery] ResultStatus? status)
        => Ok(await _results.ListAsync(level, status));

    [HttpGet("results/{offeringID:int}")]
    public async Task<ActionResult<ResultDetailDto>> Result(int offeringID) => Ok(await _results.GetAsync(offeringID));

    [HttpPost("results/{offeringID:int}/approve")]
    [RequirePermission("college.approveResults")]
    public async Task<ActionResult<ResultDetailDto>> Approve(int offeringID) => Ok(await _results.ApproveAsync(offeringID));

    [HttpPost("results/{offeringID:int}/return")]
    [RequirePermission("college.approveResults")]
    public async Task<ActionResult<ResultDetailDto>> Return(int offeringID, [FromBody] ReturnRequest body)
        => Ok(await _results.ReturnAsync(offeringID, body));

    [HttpPost("results/{offeringID:int}/publish")]
    [RequirePermission("college.publishResults")]
    public async Task<ActionResult<ResultDetailDto>> PublishResults(int offeringID) => Ok(await _results.PublishAsync(offeringID));

    [HttpPost("results/{offeringID:int}/corrections")]
    [RequirePermission("college.correctGrades")]
    public async Task<ActionResult<ResultDetailDto>> Correct(int offeringID, [FromBody] CorrectionRequest body)
        => Ok(await _results.CorrectAsync(offeringID, body));

    // ---------- Statistics (college.viewStatistics is locked, always on) ----------

    [HttpGet("statistics")]
    public async Task<ActionResult<StatisticsDto>> Statistics([FromQuery] int? termID) => Ok(await _statistics.GetAsync(termID));
}
