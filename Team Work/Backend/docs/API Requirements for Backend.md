# USMS: API Requirements from the Frontend

> **Status:** AGREED IN PRINCIPLE, 25 Nov 2026. The frontend proposed it; the backend team answered the same day (general rules accepted, four questions answered, every endpoint can be built from the existing tables, plus one new endpoint). Open points are in section 9 (both confirmed by the backend team, waiting for delivery). The Swagger link will be sent when the first endpoints are ready.
> **Sources:** `UI-UX Reference`, the prototype source, `USMS Database ERD.md`, `EF Core - Conventions and Working Rules.md`.
> **Rule:** field names follow the ERD. Nothing here adds a table or a column.
> **Backend order of work:** sign-in and shared endpoints, then Student, then Instructor, then College Admin, then University Admin. The frontend builds in the same order.

---

## 1. General conventions (accepted by the backend team)

| Topic | Requirement |
|---|---|
| Base path | `/api` |
| Format | JSON, UTF-8 |
| Property names | camelCase (the .NET default), so `StudentID` becomes `studentID`, `NameEn` becomes `nameEn` |
| Enums | Sent and received as **text** (`"Freshman"`, `"Active"`, `"ChangesRequested"`), the same values as the shared enums. Needs `JsonStringEnumConverter` |
| Dates | `DateOnly` as `2026-10-04`; `DateTime` as ISO 8601 UTC (`2026-10-04T09:30:00Z`); `TimeOnly` as `09:30:00` |
| Authentication | `POST /api/auth/login` returns one JWT valid for **8 hours, with no refresh**. The frontend sends `Authorization: Bearer <token>`. When the token ends (401), the frontend clears it and returns to the Login page |
| Role and college | Taken from the token. The frontend never sends the college code for College Admin endpoints |
| Lists | Query `page`, `pageSize`, `search`, filters. Response: `{ items: [], page, pageSize, totalCount }` |
| Errors | One shape: HTTP status plus `{ code, message, fieldErrors?: { field: message } }`. 400 validation, 401 not signed in, 403 no permission or period closed, 404 not found, 409 conflict |
| Conflicts | A schedule, exam or registration conflict returns 409 with `conflicts: [{ type, first, second, day, from, to }]` so the pop-up can show it |
| Computed values | The API computes GPA, earned credits, level progress, attendance percentages, success rates, counts and the credit limit. The frontend does not recompute them |
| General Division | A student with no department returns `departmentID: null`. The frontend shows "General Division" |
| Permissions | Every action behind a permission (section 3) is also checked by the API, not only hidden in the UI |

## 2. Authentication and shared endpoints (all roles)

| Method | Endpoint | Purpose | Notes |
|---|---|---|---|
| POST | `/api/auth/login` | Sign in | Body: `loginID`, `password`, `portal` (`student` / `instructor` / `admin`). Response: `token`, `expiresAt`, `user { loginID, role, personID, nameEn, email, collegeCode }`. Error when the ID does not belong to the chosen portal |
| GET | `/api/auth/me` | Current user | |
| GET | `/api/me/permissions` | The current user's role permissions | List of `{ permissionKey, isEnabled }`. The UI hides or disables actions from this |
| GET | `/api/notifications` | Bell list | `title`, `body`, `isRead`, `createdAt` |
| POST | `/api/notifications/{id}/read` | Mark one as read | |
| POST | `/api/notifications/read-all` | Mark all as read | |
| GET | `/api/me/profile` | Profile page data | Shape depends on the role |
| PUT | `/api/me/contact` | Save the editable Contact section | Editable fields: student `mobile`, `address`, `city`, `homePhone`, `emergencyName`, `emergencyPhone`; instructor `mobile`, `office`, `emergencyName`, `emergencyPhone`; College Admin and University Admin `mobile`, `emergencyName`, `emergencyPhone`. Email and everything else is read only. The UI has no P.O. Box and no admin Office (removed, section 8) |
| GET | `/api/terms/current` | Current term | `termID`, `academicYear`, `termName` (for the label `2026/2027 · First Term`) |

## 3. Student

| Method | Endpoint | Purpose | Notes |
|---|---|---|---|
| GET | `/api/student/dashboard` | Dashboard | Today's classes, numbers, upcoming exam, notices |
| GET | `/api/student/registration` | Everything the Course Registration page needs | Registration status (Scheduled / Open / Closed, from the dates and `ManualOverride`), `creditLimit { max, bandLabel }` from `CreditLoadRule` (no GPA yet = middle band), cumulative GPA, level, registered courses, and the **list of courses the student may see** with lecture, section/lab groups, seats left, times failed. The API applies the General Division rules (level, offered this term, not passed, prerequisite passed, department courses plus general courses) |
| POST | `/api/student/registration/enrollments` | Add a course | Body: `offeringID`, `groupID?`. Fails with 409 on conflict, with a clear code when the credit limit is exceeded, with 403 when registration is closed or the permission is off |
| DELETE | `/api/student/registration/enrollments/{enrollmentID}` | Remove a course | Works while registration is Open and "Register courses" is on |
| POST | `/api/student/registration/save` | Save button | Creates or updates the `RegistrationForm` (`SavedAt`). Rejected while over the limit |
| GET | `/api/student/registration-form` | Registration form page | Student info, advisor and email, department (or null), GPA, allowed hours, groups, registered hours, `decision`, `advisorNote`, date. Head of Department only when the student has a department |
| GET | `/api/student/schedule` | Timetable and list | |
| GET | `/api/student/attendance` | Attendance page | Totals (Present / Late / Absent, percentage) and per course sessions |
| GET | `/api/student/results` | Academic Results | By term, **published results only** |
| GET | `/api/student/exams` | Exam Schedule | Midterm and Final, seat numbers, completed flag. Only published exam schedules |
| GET | `/api/student/transcript` | Transcript | By term with semester and cumulative GPA, letters from `GradeScale` |

Permissions used by the UI (student, 9 in total): View profile, Edit contact details, Register courses, Print registration form, View schedule, View attendance, View published grades, View exam schedule, Download transcript.

## 4. Instructor

| Method | Endpoint | Purpose | Notes |
|---|---|---|---|
| GET | `/api/instructor/dashboard` | Dashboard | Today's lectures, upcoming exams, numbers |
| GET | `/api/instructor/advisees` | Academic Advising list | Grouped or filterable by level |
| GET | `/api/instructor/advisees/{studentID}` | Advisee page | Progress, GPA, current courses, history, registered hours with the student's limit |
| GET | `/api/instructor/advisees/{studentID}/registration-form` | Registration form review pop-up | |
| POST | `/api/instructor/advisees/{studentID}/registration-form/decision` | Approve / Request changes / Undo | Body: `decision` (`Approved`, `ChangesRequested`, `AwaitingSignature`), `note`. The note is required for `ChangesRequested` (database check) |
| GET | `/api/instructor/courses` | My Courses | This term |
| GET | `/api/instructor/courses/{offeringID}` | Course details | |
| GET | `/api/instructor/schedule` | Schedule | Lectures only, with the level |
| GET | `/api/instructor/attendance/courses` | Attendance, course list | |
| GET | `/api/instructor/offerings/{offeringID}/sessions?groupID=` | Session list | Lecture or one section/lab group. Sessions are **created by the system** when the schedule is published (see section 8), so the frontend only lists and opens them |
| GET | `/api/instructor/sessions/{sessionID}/roster` | Roster | Enrolled students only, with saved status |
| PUT | `/api/instructor/sessions/{sessionID}/attendance` | Save attendance | List of `{ enrollmentID, status }`. A completed session is read only unless the permission "edit attendance of completed lectures" is on |
| GET | `/api/instructor/offerings/{offeringID}/gradebook` | Gradebook | Five components per student, status |
| PUT | `/api/instructor/offerings/{offeringID}/gradebook` | Save draft | List of marks. Limits: 10 / 20 / 30 / 10 / 30 |
| POST | `/api/instructor/offerings/{offeringID}/gradebook/submit` | Submit to College | 409 with `missingCount` while marks are missing |

## 5. College Admin (college comes from the token)

| Area | Endpoints | Notes |
|---|---|---|
| Dashboard | `GET /api/college/dashboard` | Totals, students by level, students by department with the General Division entry first, success rate, and `needsAttention: [{ type, message }]` computed by the API |
| Students | `GET /api/college/students` (filters: search, level, department or general, status), `GET /{studentID}`, `POST`, `PUT /{studentID}`, `POST /{studentID}/deactivate`, `PUT /{studentID}/advisor` | Department required from Junior, optional before; it must belong to the college. The API returns field errors with the message from the UI Reference |
| Instructors | `GET /api/college/instructors`, `GET /{staffID}`, `POST`, `PUT /{staffID}`, `POST /{staffID}/deactivate` | Courses this term and advisee count in the record |
| Lecture schedule | `GET /api/college/schedule?level=`, **`POST /api/college/schedule/offerings`**, `PUT /api/college/schedule/offerings/{offeringID}`, `PUT /api/college/schedule/groups/{groupID}`, `POST /api/college/schedule/groups`, `POST /api/college/schedule/publish?level=` | Draft is the default save. Conflicts return 409 (room, person, level, capacity). End time is lecture start plus credit hours |
| Registration period | `GET /api/college/registration-period`, `PUT /api/college/registration-period`, `POST .../close-now`, `POST .../reopen` | Dates and `ManualOverride`. Status is computed: Scheduled, Open, Closed |
| Academic rules | `GET /api/college/rules`, `PUT /api/college/rules` | Credit load: only `MaxCreditHours` of the three bands is editable. Other rule values per the College columns |
| Departments | `GET /api/college/departments`, `GET /{departmentID}`, `POST`, `PUT` | Student numbers count Junior and Senior only; course counts include shared courses |
| Courses | `GET /api/college/courses/summary` (General Courses card plus one card per department), `GET /api/college/departments/{departmentID}/courses`, `GET /api/college/courses/{courseID}`, `POST`, `PUT` | Body has `departmentIDs[]`; empty means a general course. A Junior or Senior course needs at least one department. Code is unique in the college |
| Exams | `GET /api/college/exams?type=&level=`, `PUT /api/college/exams/{examID}`, `POST /api/college/exams`, `POST /api/college/exams/publish?type=` | Conflict and capacity checks, seat numbers |
| Results | `GET /api/college/results`, `GET /{offeringID}`, `POST /{offeringID}/approve`, `POST /{offeringID}/return` (body `reason`, required), `POST /{offeringID}/publish`, `POST /{offeringID}/corrections` | A correction needs `enrollmentID`, `component`, `newMark`, `reason`; it updates the mark and writes `GradeCorrection` in one transaction |
| Statistics | `GET /api/college/statistics?termID=` | Success by department (General Division first) and by level, top failure courses |

**New endpoint (added by the backend team):** `POST /api/college/schedule/offerings` puts a course into the current term (the "Schedule course" button). Body: `courseID`, `instructorStaffID`, `lectureDay`, `lectureStart`, `lectureRoomCode`. Term and college come from the server. Returns 409 if the course is already offered in this term or there is a conflict.

## 6. University Admin

| Area | Endpoints | Notes |
|---|---|---|
| Dashboard | `GET /api/university/dashboard` | Totals, 5 college cards, `needsAttention: [{ type, message }]` |
| Colleges | `GET /api/university/colleges`, `GET /{collegeCode}` (college record), `POST`, `PUT /{collegeCode}`, `POST /{collegeCode}/deactivate` | The college record includes dean, admin, metrics, students by department and level, term status |
| College Admins | `GET /api/university/college-admins`, `GET /{adminID}`, `POST`, `PUT /{adminID}`, `POST /{adminID}/deactivate` | Only one active admin per college. The email is generated from the name |
| Statistics | `GET /api/university/statistics?termID=` | |
| Permissions | `GET /api/university/permissions?role=`, `PUT /api/university/permissions` (list of `{ permissionKey, isEnabled }`), `POST /api/university/permissions/reset`, `GET /api/university/permissions/change-log` | **30 permissions** (9 Student, 7 Instructor, 14 College Admin). Locked permissions cannot be switched off; dependent permissions switch off with their parent. The link between permissions is not stored in the database: the API holds the same list as `permissions.ts` (prototype). Every change writes `PermissionChangeLog` |

## 7. Lookups

`GET /api/lookups/colleges`, `GET /api/lookups/departments?collegeCode=`, `GET /api/lookups/rooms`, `GET /api/lookups/grade-scale`. Used by selects and filters.

## 8. Decisions that affect the API

1. **Add/Drop is removed** (Yara, 25 Nov 2026). The registration period has only an opening date, a closing date and the manual close/reopen. Statuses: Scheduled, Open, Closed. This matches `RegistrationPeriod` as it is.
2. **The permission `student.dropCourses` is removed** (backend decision, 25 Nov 2026; replaces the earlier idea of renaming it). The Remove button works while registration is Open and "Register courses" is on.
3. **`college.registrationPeriod`** description is now "Set registration dates".
4. **Class sessions** (backend answer): the system creates them when the lecture schedule is published, one per week per course and per group, from the start to the end of the term. If the schedule is edited and published again, only the coming sessions are updated; sessions that already have attendance do not change.
5. **Needs attention** (backend answer): the API computes it and returns it as a field of the dashboard response; each item has a type and a message.
6. **Contact fields** (Yara, 25 Nov 2026): P.O. Box (student) and Office (College Admin and University Admin) are removed from the UI because no column exists. City (student) and Office (instructor) are added to the editable list, since `Student.City` and `Staff.Office` exist.
7. **"Schedule course"** (Yara, 25 Nov 2026): the frontend picks the first conflict-free start time and shows the college rooms from `/api/lookups/rooms`; the user changes them before saving. The endpoint receives real values.
8. **Session end** (Yara, 25 Nov 2026): when the token ends (401) the frontend returns to the Login page, with no new screen.
9. The backend team's list of UI changes (remove `student.dropCourses`, remove the two Add/Drop date fields, three statuses only, "Set registration dates", remove drop courses from the API file) matches decisions 1 to 3 above.

## 9. Open points

1. **Permission parent.** `GET /api/university/permissions` should return the parent of each permission (`requires`, null when none) so the frontend does not keep its own copy of the list. **Confirmed by the backend team on 25 Nov 2026 (evening); to be delivered with the permissions endpoint.**
2. **Backend clean-up for the removed permission.** **DONE (backend team, 26 Nov 2026):** `student.dropCourses` removed from the seed, 30 permissions, and `EF Core - Conventions and Working Rules.md` updated.

Point 1 (`requires`) is delivered with the permissions endpoint (University Admin part). The Swagger link comes with the first endpoints.

## 9b. Frontend proposals from the mock layer (26 Nov 2026, CONFIRMED by the backend team on 26 Nov 2026)

These values were chosen by the frontend while building the mock. The backend team confirmed all six points below. They also added the error codes `validation_error` (400 with `fieldErrors`), `forbidden` (403) and `conflict` (409) to the list in point 5.

1. **`collegeCode` in `user`** (login and `/api/auth/me`): the college of the person for Student, Instructor and College Admin; `null` for University Admin only.
2. **Notification id** is `notificationID` (the ERD name `NotificationID`, a number). The other fields are `title`, `body`, `isRead`, `createdAt`.
3. **`POST /api/notifications/{id}/read` and `POST /api/notifications/read-all`** answer `204 No Content`.
4. **`GET /api/me/permissions`** for a University Admin returns an empty list, because permissions are defined for Student, Instructor and College Admin only.
5. **Error codes** the frontend expects in the `code` field: `invalid_login_id` (400, the ID does not belong to the chosen portal), `login_id_required` (400), `password_required` (400), `unauthorized` (401), `not_found` (404). The frontend adds `network_error` (no connection) and `unexpected_response` on its own side.

6. **`GET /api/lookups/colleges`** returns a list of `{ collegeCode, nameEn }` (the shell uses it to show the college name in the top bar). Section 7 does not name the fields, so these two are the frontend's proposal.

## 9c. Student Dashboard and Profile shapes (frontend proposal, 26 Nov 2026, CONFIRMED by the backend team on 26 Nov 2026 with the notes marked "Backend")

Section 3 and section 2 only name these two responses. The frontend builds its mock and models from the shapes below. They use only existing columns; every value is computed by the API.

**`GET /api/student/dashboard`**

```
{
  student:  { nameEn, level, departmentName | null, collegeCode, collegeNameEn },
  term:     { academicYear, termName },
  metrics:  { cumulativeGPA, gpaChange | null, attendancePercent, registeredCourses,
              creditsEarned, graduationCredits,
              nextExam | null },
  today:    [ { startTime, endTime, courseCode, courseName, activityType,
                instructorName, roomCode, isNow } ],
  nextClass: { day, isTomorrow, startTime, endTime, courseCode, courseName,
               activityType, instructorName, roomCode } | null,
  advisor:  { name, note } | null,
  activity: [ { type, title, detail, occurredAt } ]
}
```

- `nextExam`: `{ examType, examDate, startTime, courseCode, courseName, roomCode }`, only from a **published** exam schedule.
- `gpaChange`: cumulative GPA now minus the cumulative GPA before the last published term; `null` when there is no earlier term.
- `graduationCredits` comes from `College.GraduationCredits` (132 for FCAI).
- `today` holds only the classes of today that have not finished (the one in progress has `isNow: true`). `nextClass` is the first class on a later day; `isTomorrow` is true for the next calendar day.
- **Backend:** `activityType` (in `today[]` and in `nextClass`) is `"Lecture"`, `"Section"` or `"Lab"`. It is not the `Course.ActivityType` enum, because a lecture is not a value there.
- **Backend:** `nextClass.day` uses the existing `WeekDay` values: `Sat`, `Sun`, `Mon`, `Tue`, `Wed`, `Thu` (no Friday).
- **Backend:** `advisor` is returned whenever the student has an advisor; `advisor.note` (`RegistrationForm.AdvisorNote` of the current term) is `null` when there is no note. `advisor` is `null` only when the student has no advisor.
- **Backend:** `isNow`, `today` and `isTomorrow` are computed on the server in Cairo time.
- `activity.type`: `RegistrationSaved` (from `RegistrationForm.SavedAt`), `ExamsPublished` (from `ExamPublication.PublishedAt`), `ResultsPublished`. `title` and `detail` are the display sentences; `occurredAt` is ISO 8601.
- **Backend:** `ResultsPublished` comes from `CourseOffering.PublishedAt` (results are published per course), so there is **one activity item per published course**.
- "Expected graduation" and "Advising meeting" from the prototype are not supported by any column and are not shown.

**`GET /api/me/profile` (student)**

```
{
  role: "Student",
  loginID, nameEn, nameAr, email,
  gender, nationality, dateOfBirth, placeOfBirth | null,
  nationalIDMasked,
  guardianName, guardianOccupation | null, guardianMobile,
  city, address | null, mobile, homePhone | null,
  emergencyName | null, emergencyPhone | null,
  certificateType, schoolName, graduationYear, previousScore,
  collegeCode, collegeNameEn, departmentName | null,
  level, academicStatus, advisorName | null
}
```

- `nationalIDMasked`: the API masks the National ID (for example nine dots and the last four digits); the real number is never sent.
- The prototype fields "Qualification Session" and "Total Marks" have no column and are not shown. "Percentage" is `previousScore` with a `%` sign. **Backend:** `PreviousScore` is a percentage (for example 95.6).
- The contact save is `PUT /api/me/contact` (section 2). The body is `{ mobile, address, city, homePhone, emergencyName, emergencyPhone }`; blank optional fields (`address`, `homePhone`, `emergencyName`, `emergencyPhone`) are sent as `null`. Success answers `204 No Content` (the frontend keeps what the student typed). A 400 answers `{ code: "validation_error", message, fieldErrors }` keyed by `mobile`, `address`, `city`, `homePhone`, `emergencyName`, `emergencyPhone`; `mobile` and `city` are required. The frontend also checks the two required fields before sending ("Mobile is required.", "City is required."). **Backend confirmed** the 204 answer, the code `validation_error` and the six field keys. The API also checks the column lengths: `mobile` 20, `address` 250, `city` 50, `homePhone` 20, `emergencyName` 150, `emergencyPhone` 20 (the frontend mirrors them with `maxlength`, prompt F2.1c).
- Typing built in the frontend: times are `HH:mm:ss`, dates are `yyyy-MM-dd`, `gender` is free text.

## 9d. Student Registration and Registration form (shapes sent by the backend team, 26 Nov 2026: "Please build from these shapes")

**`GET /api/student/registration`**

```
{
  status: "Scheduled" | "Open" | "Closed",
  opensAt, closesAt,
  creditLimit: { max, bandLabel },
  cumulativeGPA: number | null,
  level,
  totalRegisteredHours,
  registered: [ { enrollmentID, offeringID, courseCode, courseName, creditHours,
                  groupID | null, groupNumber | null, groupType | null } ],
  available: [ { offeringID, courseCode, courseName, creditHours, level,
                 activityType: "Section" | "Lab" | "None",
                 lecture: { day, startTime, endTime, roomCode, instructorName },
                 groups: [ { groupID, groupNumber, groupType, day, startTime, endTime,
                             roomCode, taName, seatsLeft } ],
                 timesFailed, isRegistered, enrollmentID | null } ]
}
```

1. The API sends `totalRegisteredHours`; the frontend does not sum.
2. A course has a lecture plus groups of **one type only** (Section or Lab, from `Course.ActivityType`). When `activityType` is `None`, `groups` is empty. (This `activityType` is a different field from the dashboard `activityType` in section 9c.)
3. The request sends `offeringID` and `groupID` together. `groupID` is required when the course has groups; the API checks that the group belongs to the offering.
4. `seatsLeft` is per group (`SeatCapacity` minus registered students).
5. `timesFailed` counts earlier published results of the same course with a total below 60.
6. `day` uses the `WeekDay` values (`Sat` to `Thu`). Times are `HH:mm:ss`.

**Errors for `POST /api/student/registration/enrollments`** (body `{ offeringID, groupID? }`)

| Case | Status and code | Extra body |
|---|---|---|
| Credit limit exceeded | 409 `credit_limit_exceeded` | `{ currentHours, courseHours, maxHours }` |
| Time conflict | 409 `time_conflict` | `conflicts: [{ type, first, second, day, from, to }]`. `first` is the new course code, `second` is the registered course code. `type` is always `"time"` for student registration. The other types (`room`, `instructor`, `ta`, `level`, `capacity`) are only for the College Admin schedule and exam pages. `from` and `to` are the overlapping times |
| Registration closed | 403 `registration_closed` | |
| "Register courses" off | 403 `permission_disabled` | |
| Group full | 409 `group_full` | |
| Already registered | 409 `already_registered` | |
| Group missing or not in the offering | 400 `validation_error` | |

The same two 403 codes apply to `DELETE` and `save`.

**Save and remove**

- `POST /api/student/registration/save` returns **200** with `{ savedAt, decision }`. Saving sets `decision` back to `AwaitingSignature`. Over the limit returns 409 `credit_limit_exceeded`.
- `DELETE /api/student/registration/enrollments/{enrollmentID}` returns **204**.

**`GET /api/student/registration-form`**

```
{
  student: { studentID, loginID, nameEn, level, collegeNameEn,
             departmentName | null, headOfDepartmentName | null },
  advisor: { name, email } | null,
  cumulativeGPA: number | null,
  allowedHours, registeredHours,
  courses: [ { courseCode, courseName, creditHours,
               lecture: { day, startTime, endTime },
               group: { groupNumber, groupType, day, startTime, endTime } | null } ],
  decision: "AwaitingSignature" | "Approved" | "ChangesRequested" | null,
  advisorNote: string | null,
  savedAt: string | null,
  decidedAt: string | null
}
```

- `departmentName` and `headOfDepartmentName` are `null` for a General Division student, so the Head of Department signature is not shown. The advisor email is the advisor's university email.
- If the student never saved: **200** with the same shape, `decision`, `advisorNote`, `savedAt` and `decidedAt` null, and the current registered courses. No 404.

## 9e. Registration: additions for the backend (two proposals and one question) (frontend proposal, 26 Nov 2026, WAITING for the backend team)

Found while reading the prototype Registration page against section 9d. The frontend builds and mocks these now; the backend confirms or changes them.

**1. Two more fields in `GET /api/student/registration`.** The page shows an info strip (Student Name, Student ID, Level, Department, Academic Advisor, Cumulative GPA). Section 9d has only `level` and `cumulativeGPA`. (The term label "2026/2027 · First Term" for the page and for the Registration form comes from `GET /api/terms/current`, section 2, so it is not requested here.)

```
student: { loginID, nameEn, departmentName | null },
advisor: { name } | null
```

`departmentName` is `null` for a General Division student (the page shows "General Division"). `loginID` (for example `ST-2021-0842`) is the value shown as "Student ID", the same as the Registration form, the profile and the sign-in. `studentID` is a number (the database id) and is never shown.

**2. Change the group of a course the student already registered.** In the prototype the student can pick another Section/Lab group of a registered course from the dropdown, with the conflict and seats check. Section 9d has no endpoint for this (adding the same offering again returns `already_registered`). Delete then add is not safe: if the add fails, the student loses the course.

```
PUT /api/student/registration/enrollments/{enrollmentID}/group
body: { groupID }
200: no body needed (the frontend reloads GET /api/student/registration)
errors: 409 time_conflict (same body as the add), 409 group_full,
        403 registration_closed, 403 permission_disabled,
        400 validation_error (group not in the offering, or the course has no groups)
```

**3. Meeting times of registered courses (question, 1 Dec 2026).** In `GET /api/student/registration` the `registered[]` rows have no lecture or group times, which the weekly timetable needs. The frontend now takes the times from the matching `available[]` row (`isRegistered: true`). Please confirm that every registered course also appears in `available[]` with its times and its registered group. If not, add `lecture` and `group` to `registered[]`.

## 10. Temporary mock layer (frontend only)

Until the real API exists, the Angular services call an HTTP interceptor that answers with data shaped as in this file, taken from the approved prototype sample data. It is switched by one environment flag, contains no business logic beyond the rules in the UI Reference, and is deleted at integration (phase F6). The page code never knows the difference.
