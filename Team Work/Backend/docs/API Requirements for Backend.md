# USMS: API Requirements from the Frontend

> **Status:** AGREED IN PRINCIPLE, 25 Nov 2026. The frontend proposed it; the backend team answered the same day (general rules accepted, four questions answered, every endpoint can be built from the existing tables, plus one new endpoint). Open points are in section 9 (both confirmed by the backend team, waiting for delivery). Swagger: the API runs on the backend team's own machines (LocalDB), so there is no link; when the Foundation (sign-in and shared endpoints) is pushed they send the steps: pull, run `USMS.API`, open `/swagger`.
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
| Authentication | `POST /api/auth/login` returns one JWT valid for **8 hours, with no refresh**. The frontend sends `Authorization: Bearer <token>`. When the token ends (401), the frontend clears it and returns to the Login page. A 401 from the login call itself is not a session end (section 9k) |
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
| POST | `/api/auth/login` | Sign in | Body: `loginID`, `password`, `portal` (`student` / `instructor` / `admin`). Response: `token`, `expiresAt`, `user { loginID, role, personID, nameEn, email, collegeCode }`. The admin portal accepts both College Admin and University Admin (`user.role` tells them apart). Errors: section 9k |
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
| GET | `/api/student/schedule` | Timetable and list | Shape in section 9f |
| GET | `/api/student/attendance` | Attendance page | Totals (Present / Late / Absent, percentage) and per course sessions. Shape in section 9f |
| GET | `/api/student/results` | Academic Results | By term, **published results only**. Shape in section 9g |
| GET | `/api/student/exams` | Exam Schedule | Midterm and Final, seat numbers, completed flag. Only published exam schedules. Shape in section 9g |
| GET | `/api/student/transcript` | Transcript | By term with semester and cumulative GPA, letters from `GradeScale`. Shape in section 9h |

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
8. **Session end** (Yara, 25 Nov 2026): when the token ends (401) the frontend returns to the Login page, with no new screen. Exception: a 401 from `POST /api/auth/login` is a wrong password and stays on the Login page (section 9k).
9. The backend team's list of UI changes (remove `student.dropCourses`, remove the two Add/Drop date fields, three statuses only, "Set registration dates", remove drop courses from the API file) matches decisions 1 to 3 above.

## 9. Open points

1. **Permission parent.** `GET /api/university/permissions` should return the parent of each permission (`requires`, null when none) so the frontend does not keep its own copy of the list. **Confirmed by the backend team on 25 Nov 2026 (evening); to be delivered with the permissions endpoint.**
2. **Backend clean-up for the removed permission.** **DONE (backend team, 26 Nov 2026):** `student.dropCourses` removed from the seed, 30 permissions, and `EF Core - Conventions and Working Rules.md` updated.

Point 1 (`requires`) is delivered with the permissions endpoint (University Admin part). Swagger: no link, local steps after the Foundation is pushed (see the status line). The backend builds in one ordered sequence (Foundation, Student, Instructor, College Admin, University Admin) and tells the frontend after each part is pushed.

## 9b. Frontend proposals from the mock layer (26 Nov 2026, CONFIRMED by the backend team on 26 Nov 2026)

These values were chosen by the frontend while building the mock. The backend team confirmed all six points below. They also added the error codes `validation_error` (400 with `fieldErrors`), `forbidden` (403) and `conflict` (409) to the list in point 5.

1. **`collegeCode` in `user`** (login and `/api/auth/me`): the college of the person for Student, Instructor and College Admin; `null` for University Admin only.
2. **Notification id** is `notificationID` (the ERD name `NotificationID`, a number). The other fields are `title`, `body`, `isRead`, `createdAt`.
3. **`POST /api/notifications/{id}/read` and `POST /api/notifications/read-all`** answer `204 No Content`.
4. **`GET /api/me/permissions`** for a University Admin returns an empty list, because permissions are defined for Student, Instructor and College Admin only.
5. **Error codes** the frontend expects in the `code` field: `invalid_login_id` (400, the ID does not belong to the chosen portal), `login_id_required` (400), `password_required` (400), `unauthorized` (401), `not_found` (404). The frontend adds `network_error` (no connection) and `unexpected_response` on its own side. Added by the backend on 1 Dec 2026: `invalid_credentials` (401) and `account_inactive` (403), see 9k.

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

## 9e. Registration: additions for the backend (two proposals and one question) (frontend proposal, 26 Nov 2026, CONFIRMED by the backend team on 1 Dec 2026 with the answers marked "Backend")

Found while reading the prototype Registration page against section 9d. The frontend builds and mocks these now; the backend confirms or changes them.

**1. Two more fields in `GET /api/student/registration`.** The page shows an info strip (Student Name, Student ID, Level, Department, Academic Advisor, Cumulative GPA). Section 9d has only `level` and `cumulativeGPA`. (The term label "2026/2027 · First Term" for the page and for the Registration form comes from `GET /api/terms/current`, section 2, so it is not requested here.)

```
student: { loginID, nameEn, departmentName | null },
advisor: { name } | null
```

`departmentName` is `null` for a General Division student (the page shows "General Division"). `loginID` (for example `ST-2021-0842`) is the value shown as "Student ID", the same as the Registration form, the profile and the sign-in. `studentID` is a number (the database id) and is never shown.

**2. Change the group of a course the student already registered.** In the prototype the student can pick another Section/Lab group of a registered course from the dropdown, with the conflict and seats check. Section 9d has no endpoint for this (adding the same offering again returns `already_registered`). Delete then add is not safe: if the add fails, the student loses the course. **Backend: confirmed.** The call does not touch the saved registration form (the student presses Save again, as for add and remove) and has no credit check, because the hours do not change.

```
PUT /api/student/registration/enrollments/{enrollmentID}/group
body: { groupID }
200: no body needed (the frontend reloads GET /api/student/registration)
errors: 409 time_conflict (same body as the add), 409 group_full,
        403 registration_closed, 403 permission_disabled,
        400 validation_error (group not in the offering, or the course has no groups)
```

**3. Meeting times of registered courses (question, 1 Dec 2026).** In `GET /api/student/registration` the `registered[]` rows have no lecture or group times, which the weekly timetable needs. The frontend now takes the times from the matching `available[]` row (`isRegistered: true`). Please confirm that every registered course also appears in `available[]` with its times and its registered group. If not, add `lecture` and `group` to `registered[]`. **Backend: confirmed and guaranteed.** Every registered course is always in `available[]` with `isRegistered` true, its lecture times and its registered group, even if the visibility rules would hide it.

## 9f. Student Schedule and Attendance (frontend proposal, 1 Dec 2026, CONFIRMED by the backend team on 1 Dec 2026 with the answers marked "Backend")

Found while reading the prototype `StudentSchedulePage` and `StudentAttendancePage`. Section 3 lists the two endpoints without a body. The frontend builds and mocks these shapes now; the backend confirms or changes them. The term label ("2026/2027 · First Term") comes from `GET /api/terms/current` (section 2). `day` uses the `WeekDay` values (`Sat` to `Thu`), times are `HH:mm:ss`, dates are `yyyy-MM-dd`, and the camelCase and error rules of section 1 apply. Permissions: `student.viewSchedule` (required, always on) and `student.viewAttendance`. When a permission is off the API answers 403 `permission_disabled`.

**`GET /api/student/schedule`**

```
{
  student: { loginID, nameEn, departmentName | null, level },
  advisor: { name, email } | null,
  registrationSavedAt: "2026-12-01T09:30:00Z" | null,
  meetings: [ { offeringID, courseCode, courseName,
                type: "Lecture" | "Section" | "Lab",
                groupNumber | null,
                day, startTime, endTime, roomCode, instructorName } ]
}
```

1. `meetings` has one `Lecture` row for each course the student is registered in (from `CourseOffering`) and one `Section` or `Lab` row for the registered group (from `ClassGroup`), if the course has one. `groupNumber` is `null` for a `Lecture`. `instructorName` is the instructor for a `Lecture` and the TA for a `Section` or `Lab`. `endTime` is the lecture start plus the credit hours, or the group start plus 2 hours (the same values as in section 9d).
2. The meetings come from the student's current enrollments (the same rows as `registered[]` in section 9d), so a course appears here as soon as it is added, before the registration form is saved.
3. `registrationSavedAt` is `RegistrationForm.SavedAt` of the current term, or `null` when the student never saved. It is shown as "Registration accepted on: 1 Dec 2026, 09:30" on the list view. When it is `null` the line is not shown.
4. `departmentName` is `null` for a General Division student. The page then prints two signature lines (Student and Advisor) instead of three, like the Registration form.
5. The frontend sorts the meetings by day (Sat first) and start time. The API may send them in any order.

**`GET /api/student/attendance`**

```
{
  student: { loginID, nameEn, departmentName | null, level },
  advisor: { name } | null,
  courses: [ { offeringID, courseCode, courseName, creditHours,
               activityType: "Section" | "Lab" | "None",
               percent,
               status: "Good" | "Warning" | "AtRisk" | null,
               present, late, absent, attended, total,
               sessions: [ { sessionType: "Lecture" | "Section" | "Lab",
                             sessionNumber, sessionDate, startTime, endTime,
                             status: "Present" | "Late" | "Absent" } ] } ]
}
```

1. **Question: which sessions are counted.** The system creates the sessions for the whole term (section 8, point 4), but attendance exists only for sessions the instructor already recorded. The frontend proposes that `sessions[]` and `total` contain **only sessions that have a recorded status** (so every row has `Present`, `Late` or `Absent`, and a session in the future is not listed). Please confirm, or tell us how an unrecorded session should be sent.
2. `attended` = `present` + `late` (Late counts as attended). `total` = `present` + `late` + `absent`. `percent` is `attended` divided by `total`, **rounded to a whole number** (0 to 100), calculated by the API (section 1, "Computed values"). A course with no recorded session yet has `total` 0, `percent` 0, `status` **null** and `sessions` empty; the frontend shows "No sessions recorded yet." for it and no status pill (added 1 Dec 2026 after the F2.3 review: a course with no data must not be labelled Good).
3. **Question: the `status` rule.** The prototype colours the ring and the pill by percent: Good from 85, Warning from 75 up to 84, At risk below 75. The UI Reference (section 3) says "Warning below 75%, exam deprivation below 65%", which uses the college values `AttendanceWarningPct` (75) and `ExamDeprivationPct` (65). The frontend does not compute the label. Please send `status` using this rule: `AtRisk` below `College.AttendanceWarningPct`, `Warning` from there up to 84, `Good` from 85. The 85 has no database column (it is a fixed value in the prototype). Please confirm, or give us a column. The prototype does not show the exam-deprivation limit, so the page does not either.
4. `activityType` is `Course.ActivityType` (the same meaning as in section 9d). When it is `None` the course has lectures only, and the page shows only the Lecture tab.
5. `sessionNumber` counts separately for each `sessionType` (Lecture 1, 2, 3 and Section 1, 2, 3). `startTime` and `endTime` are the lecture slot or the group slot of that session.
6. The Dashboard `metrics.attendancePercent` (section 9c) must be the same overall number the backend would compute from these courses, so the two pages never disagree.
7. **Backend: points 1 to 6 confirmed.** Percent is rounded half up (84.5 gives 85). The 85 is a constant in the API code. The overall percent (Dashboard `metrics.attendancePercent`, advisee attendance) is all attended sessions divided by all recorded sessions of the current term, rounded the same way; it is not an average of the course percents. The Dashboard sends 0 when nothing is recorded (its field is a number); the advising pages send `null` (9j).

## 9g. Student Academic Results and Exam Schedule (frontend proposal, 1 Dec 2026, CONFIRMED by the backend team on 1 Dec 2026 with the answers marked "Backend")

Found while reading the prototype `StudentAcademicResultsPage` and `StudentExamSchedulePage`. Section 3 lists the two endpoints without a body. The frontend builds and mocks these shapes now; the backend confirms or changes them. The term label comes from `GET /api/terms/current` (section 2). Dates are `yyyy-MM-dd`, times are `HH:mm:ss`, and the camelCase, enum and error rules of section 1 apply. Permissions: `student.viewGrades` and `student.viewExams`. When a permission is off the API answers 403 `permission_disabled`.

**`GET /api/student/results`**

```
{
  student: { loginID, nameEn, departmentName | null, level,
             academicStatus: "Continuing" | "Graduated" | "Suspended" | "Withdrawn" },
  terms: [ { termID, academicYear, termName,
             published: true | false,
             courses: [ { offeringID, courseCode, courseName, creditHours,
                          totalScore, letter } ],
             registeredHours | null, earnedHours | null,
             semesterGPA | null, cumulativeGPA | null } ],
  gradeScale: [ { letter, minTotal, gradePoints } ]
}
```

1. `terms` is ordered from the oldest term to the newest (UI Reference). A term is sent only when the student had at least one enrollment in it. A term whose results the College Admin has not published yet (`CourseOffering.ResultStatus` is not `Published`) is sent with `published` false, `courses` empty and the four numbers `null`; the page shows "Results not published yet". A term is `published` true only when all of the student's courses in it are published (please confirm; if a term can be half published, tell us how to send it).
2. `totalScore` is the sum of the five marks of the `Enrollment` (Attendance + Practical + Midterm + Oral + Final), calculated by the API. `letter` comes from `GradeScale`. A course with `creditHours` 0 is Pass / Fail: `letter` is `"P"` when `totalScore` is 60 or more and `"F"` below 60, and it is not counted in the GPA.
3. `registeredHours` is the sum of `creditHours` of the term's courses. `earnedHours` is the sum of `creditHours` of the courses with `creditHours` above 0 and `totalScore` 60 or more. `semesterGPA` and `cumulativeGPA` are weighted by credit hours with the `GradePoints` of the letters, as numbers with two decimals (the page shows them as sent). `cumulativeGPA` is the value after this term. All of this is calculated by the API (section 1, "Computed values").
4. `student.academicStatus` is `Student.AcademicStatus`. The prototype shows a fixed "Continuing" in the "Enrollment Status" box; the page now shows the real value.
5. `gradeScale` is the `GradeScale` table, from A (90) down to F (0). The page builds the "Grading Scale" table from it and adds the fixed last row "P / F, Not calculated, Pass / Fail". It is the same data as `GET /api/lookups/grade-scale` (section 7); sending it here saves one call, or the frontend can call the lookup instead. Please tell us which one you prefer. The "Score Range" column is built by the page from `minTotal` (for example 85 to 89, because the next letter starts at 90).
6. Question: the prototype shows the Junior courses of the current term only after the instructor and the College Admin published them (Reference, "Results workflow"). The API must never send a mark of a course that is not published, even inside an unpublished term.
7. **Backend: points 1 and 6 confirmed.** `gradeScale` stays inside the results response (the lookup stays for other pages).

**`GET /api/student/exams`**

```
{
  student: { loginID, nameEn },
  exams: [ { examID, offeringID, courseCode, courseName,
             examType: "Midterm" | "Final",
             examDate, startTime, endTime,
             committeeName, roomCode,
             seatNumber | null,
             completed: true | false } ]
}
```

1. Only exams of the current term whose `ExamPublication.Status` for the student's college, the term and the exam type is `Published` are sent (section 3). Exams of the term for a type that is not published are not in the list; the page then shows its empty state for that tab.
2. `examDate`, `startTime`, `endTime`, `committeeName` and `roomCode` come from `Exam`. `seatNumber` is `ExamSeat.SeatNumber` of the student's enrollment, or `null` when no seat was assigned yet.
3. `completed` is calculated by the API: true when the exam end time has passed (Cairo time). The page shows a green "Completed" badge for it and never decides by the browser clock. The frontend sorts the exams by date and start time (earliest first); the API may send them in any order.
4. **Closed (Yara, 1 Dec 2026): no `notes`.** The prototype's Notes column is removed from the page because `Exam` has no notes column and no column will be added. The API sends no `notes` field. The page shows the green "Completed" badge from `completed` in a column headed "Status" (empty cell for an exam that is not completed).
5. The page title area shows "Term" and "Academic Year" from `GET /api/terms/current`.
6. **Backend: confirmed.** `completed` is computed by the API from the exam date and end time in Cairo time, and it is returned for every exam. No `notes` field.

## 9h. Student Transcript (frontend proposal, 1 Dec 2026, CONFIRMED by the backend team on 1 Dec 2026 with the answers marked "Backend")

Found while reading the prototype `StudentTranscriptPage`. Section 3 lists the endpoint without a body. The frontend builds and mocks this shape now; the backend confirms or changes it. Dates are `yyyy-MM-dd`, and the camelCase, enum and error rules of section 1 apply. Permission for the Print and Download buttons: `student.downloadTranscript`.

**`GET /api/student/transcript`**

```
{
  student: { loginID, nameEn, nationalIDMasked, collegeName,
             departmentName | null, level, enrollmentDate },
  issuedOn,
  terms: [ { termID, academicYear, termName,
             courses: [ { courseCode, courseName, creditHours, letter } ],
             semesterGPA, cumulativeGPA } ],
  cumulativeGPA | null,
  totalEarnedHours
}
```

1. `terms` has **published terms only**, ordered from the oldest to the newest. A term is included only when all of the student's courses in it are published (the same rule as section 9g). **Backend: confirmed.** Cumulative GPA and total earned hours use published terms only. A term that is not published yet is not sent at all (the Results page of section 9g is where pending terms show). A new student, or a student with no published term, gets `terms: []`, `cumulativeGPA: null` and `totalEarnedHours: 0`.
2. Each course shows its `letter` only: the transcript never shows marks. `letter` comes from `GradeScale`; a course with `creditHours` 0 gets `"P"` or `"F"` exactly as in section 9g. `semesterGPA` and `cumulativeGPA` of a term, the top-level `cumulativeGPA` (the value after the last published term, so it equals the last term's `cumulativeGPA`) and `totalEarnedHours` are calculated by the API (section 1, "Computed values"). `totalEarnedHours` is the sum of `earnedHours` over all published terms (zero-credit and failed courses are not counted, same as section 9g).
3. `student.nationalIDMasked` is the same masked value as the profile (section 9c). `student.collegeName` is `College.NameEn`. `student.departmentName` is null for a General Division student (the page shows "General Division"). `student.enrollmentDate` is `Student.EnrollmentDate`.
4. `issuedOn` is today's date in Cairo time, so the page does not depend on the browser clock.
5. **Backend: the endpoint answers 200 even when `student.downloadTranscript` is off.** The permission only locks the Print and Download buttons (locked tag), as in the prototype. Download is the browser print, so there is no server action to block. No 403 for this endpoint.
6. **Backend: retakes.** A student can register again only a course they failed (a passed course is never shown again in registration). The transcript lists every attempt, one row per enrollment, in its own term. The failed attempt stays in its term with F. Semester and cumulative GPA count every attempt (no replacement). Earned hours count passed courses only, so a course is earned once. The Results page (section 9g) follows the same rule. The page lists what the API sends, one row per enrollment.
7. Note: "Download PDF" in the prototype only calls `window.print()`. The frontend does the same for now (the browser can save as PDF). A server-made PDF file would need a separate endpoint; it is not needed for this step.

## 9i. Instructor Dashboard and Profile (frontend proposal, 1 Dec 2026, CONFIRMED by the backend team on 1 Dec 2026 with the answers marked "Backend")

Section 4 and section 2 only name these responses. The frontend builds its mock and models from the shapes below. They use only existing columns; every value is computed by the API in Cairo time.

**`GET /api/instructor/dashboard`**

```
{
  instructor: { nameEn, academicRank, departmentName, collegeCode, collegeNameEn },
  term:       { academicYear, termName },
  today:      [ { startTime, endTime, courseCode, courseName, level, roomCode,
                  studentCount, isNow } ],
  metrics:    { activeCourses: [ { courseCode } ],
                adviseeCount, followUpCount,
                pendingGradeEntries, pendingGradeCourses,
                nextLecture | null },
  pulse:      { lowAttendanceCount, lowGpaCount, notRegisteredCount },
  upcomingExams: [ { examType, examDate, startTime, endTime, roomCode,
                     courseCode, courseName, level } ]
}
```

- `today` holds only the lectures of today that have not finished (the one in progress has `isNow: true`), sorted by `startTime`. The instructor teaches lectures only; sections and labs are taught by teaching assistants. `endTime` is `LectureStart` plus the course credit hours (one hour per credit hour, as the schedule shows). `studentCount` is the number of enrolled students of the offering.
- `metrics.activeCourses`: the offerings of the current term taught by this instructor (the card shows the count and the codes).
- `metrics.followUpCount`: the advisees counted in `pulse.lowAttendanceCount` plus `pulse.notRegisteredCount` (as in the prototype: attendance below 80 and not registered, with no double counting if one student is in both lists; question 2 below).
- `metrics.pendingGradeEntries`: the number of empty grade components (the four before the final exam: attendance, practical, midterm, oral) for all students of the offerings whose `ResultStatus` is `Draft`. `pendingGradeCourses`: the number of those offerings with at least one empty component. The prototype ignores `final` in this count; question 3 below.
- `metrics.nextLecture`: `{ startTime, courseName, roomCode }` of the first lecture of today that has not started yet; `null` when there is none.
- `pulse`: counts over the advisees of this instructor. `lowAttendanceCount`: attendance below 80 percent over the current term. `lowGpaCount`: cumulative GPA below 2.50 (students with no published result are not counted). `notRegisteredCount`: no saved registration form for the current term. The three limits (80, 2.50, saved form) are fixed rules of the prototype; question 2 below.
- `upcomingExams`: exams of this instructor's offerings that are not completed yet, from **published** exam schedules only, sorted by date and start time. `examType` is `Midterm` or `Final`.

**`GET /api/me/profile` (instructor)**

```
{
  role: "Instructor",
  loginID, nameEn, nameAr, email,
  gender, nationality, dateOfBirth,
  nationalIDMasked,
  mobile, office | null, emergencyName | null, emergencyPhone | null,
  collegeCode, collegeNameEn, departmentName,
  academicRank, specialization | null, status,
  adviseeCount
}
```

- `nationalIDMasked`: masked by the API (same rule as the student).
- `status` is `Active` or `Inactive` (`Staff.Status`). `adviseeCount` is the number of students whose `AdvisorStaffID` is this instructor (the prototype line "N students · all levels").
- The contact save is `PUT /api/me/contact` (section 2). The body is `{ mobile, office, emergencyName, emergencyPhone }`; blank optional fields (`office`, `emergencyName`, `emergencyPhone`) are sent as `null`. Success answers `204 No Content`. A 400 answers `{ code: "validation_error", message, fieldErrors }` keyed by `mobile`, `office`, `emergencyName`, `emergencyPhone`; `mobile` is required. Column lengths: `mobile` 20, `office` 50, `emergencyName` 150, `emergencyPhone` 20.
- The prototype has no required check on the instructor contact fields; the frontend adds "Mobile is required." because `Person.Mobile` is not null.

**Backend answers (1 Dec 2026): all four confirmed.** The dashboard and instructor profile shapes are confirmed. The limits 80 percent and 2.50 are constants in the API code. `followUpCount` counts each advisee once. An advisee with no recorded session is not counted as low attendance, and an advisee with no published result is not counted as low GPA. `pendingGradeEntries` ignores the final mark and counts only `Draft` offerings. A lecture ends at `LectureStart` plus the credit hours.

## 9j. Instructor Academic Advising and Advisee record (frontend proposal, 1 Dec 2026, CONFIRMED by the backend team on 1 Dec 2026 with the answers marked "Backend")

Section 4 names the endpoints; the shapes below are what the frontend builds and mocks. They use only existing columns (`Student.AdvisorStaffID`, `RegistrationForm.Decision`, `AdvisorNote` (500), `DecidedAt`). Every number is computed by the API in Cairo time. An advisee is a student whose `AdvisorStaffID` is the signed-in instructor.

**`GET /api/instructor/advisees`**

```
{
  term: { academicYear, termName },
  requiredHours,
  levelCounts: { Freshman, Sophomore, Junior, Senior },
  advisees: [ { studentID, loginID, nameEn, level, departmentName | null,
                cumulativeGPA | null, earnedHours,
                attendancePercent | null, attendanceStatus | null,
                registered } ]
}
```

- `advisees` holds every advisee of the instructor (all levels), sorted by level then `nameEn`. The frontend filters by level tab and search text in the browser; it does not count (`levelCounts` is for the tab badges).
- `requiredHours` is the college `GraduationCredits` (132), shown as "{earnedHours} / {requiredHours}".
- `cumulativeGPA` is `null` when the student has no published result (the prototype shows a dash).
- `attendancePercent` is a whole number over all current-term courses of the student; `attendanceStatus` is `Good` / `Warning` / `AtRisk` with the same rule as section 9f. Both are `null` when no session is recorded yet.
- `registered` is true when the student has a saved registration form for the current term (same rule as `pulse.notRegisteredCount` in 9i).
- `departmentName` is `null` for a General Division student.
- `loginID` is the shown "Student ID" (`ST-2021-0842`); `studentID` is the database number used only in the URL.

**`GET /api/instructor/advisees/{studentID}`**

```
{
  term: { academicYear, termName },
  student: { studentID, loginID, nameEn, level, departmentName | null,
             collegeNameEn, academicStatus },
  progress: { earnedHours, requiredHours, percent },
  cumulativeGPA | null,
  registration: { registered, totalRegisteredHours, allowedHours },
  attendance: { percent | null, status | null },
  currentCourses: [ { courseCode, courseName, creditHours,
                      groupType | null, groupNumber | null,
                      attendancePercent | null, attendanceStatus | null } ],
  previousTerms: [ { academicYear, termName,
                     courses: [ { courseCode, courseName, creditHours, letter } ],
                     semesterGPA } ]
}
```

- `progress.percent` is a whole number. `registration.allowedHours` is the credit limit of the student's GPA band (the same value as `creditLimit.max` in 9d). `totalRegisteredHours` counts the current enrollments.
- **Backend (1 Dec 2026, changed):** `currentCourses` always has the student's current enrollments. The page still shows the table only when `registration.registered` is true; otherwise it shows "Not registered this term".
- `groupType` is `Section` or `Lab`; both `groupType` and `groupNumber` are `null` for a course with no groups. The page shows "Section 2", "Lab 1" or a dash.
- `previousTerms` has published terms only (a term only when all its courses are published, as in 9g and 9h), oldest to newest. `letter` comes from the grade scale. A first-term student gets an empty list.
- 404 `not_found` when the student is not an advisee of the signed-in instructor.

**`GET /api/instructor/advisees/{studentID}/registration-form`** returns the same shape as `GET /api/student/registration-form` (section 9d) for that student, with these notes: `advisor` is the signed-in instructor; `decision`, `advisorNote`, `decidedAt` come from `RegistrationForm`; the endpoint answers 200 with `decision` null when the student never saved (the page does not open the form in that case). 404 `not_found` for a student who is not an advisee.

**`POST /api/instructor/advisees/{studentID}/registration-form/decision`**

```
body:     { decision: "Approved" | "ChangesRequested" | "AwaitingSignature", note | null }
response: 200 { decision, advisorNote | null, decidedAt | null }
```

- `Approved`: `note` is ignored, `advisorNote` is cleared, `decidedAt` is set.
- `ChangesRequested`: `note` is required and at most 500 characters; a blank note is 400 `validation_error` with `fieldErrors.note`. `decidedAt` is set.
- `AwaitingSignature` (Undo): `advisorNote` and `decidedAt` are cleared.
- 404 `not_found` when the student never saved a form or is not an advisee. A student who saves again sets the decision back to `AwaitingSignature` (9d).

**Permissions:** `instructor.viewAdvisees` off answers 403 `permission_disabled` on all four endpoints. No other instructor permission applies to these pages.

**Backend answers (1 Dec 2026):** (1) changed, see the `currentCourses` note above. (2) Confirmed: `attendancePercent` and `attendanceStatus` follow the same rule and thresholds as 9f. (3) Confirmed: `registered` means a saved registration form for the current term. (4) Confirmed: `Approved` clears `advisorNote` and sets `decidedAt`; `ChangesRequested` needs a non-blank note of at most 500 characters (blank or longer gives 400 `validation_error` with `fieldErrors.note`) and sets `decidedAt`; Undo clears both. `instructor.viewAdvisees` off gives 403 `permission_disabled` on all four endpoints (confirmed).

## 9k. Sign-in errors and profiles (information sent by the backend team on its own, 1 Dec 2026; not an answer to the open questions; frontend builds it in F1c)

1. **`POST /api/auth/login` errors**, checked in this order:
   - `400 invalid_login_id`: the prefix does not match the chosen portal (`ST-` student, `INS-` instructor, `ADM-` admin). Checked first, from the prefix only (as in 9b).
   - `400 login_id_required` and `400 password_required` (as in 9b).
   - `401 invalid_credentials`: unknown login ID or wrong password. One message for both, so the page never says which one was wrong.
   - `403 account_inactive`: `UserAccount.Status` is Inactive, or the College Admin is no longer active.
2. **A 401 from the login call is not a session end.** `invalid_credentials` shows its `message` on the Login page. Only a 401 on another call clears the session and returns to Login (D8).
3. **Admin portal:** it accepts both College Admin and University Admin. `user.role` in the response tells them apart (the frontend already uses the role for the home page).
4. **Profiles:** `GET /api/me/profile` has one shape per role. Only the Student shape is agreed (9c); the backend builds it now and does not guess the others. The Instructor shape is in 9i (confirmed 1 Dec 2026). The College Admin and University Admin shapes will be sent when those pages are built (F5, F4), in the same way as 9c. `PUT /api/me/contact` already has the editable fields of every role (section 2).
5. **Development only:** every test account has the password `Test@2026`. The mock keeps accepting any non-empty password until the mock is removed (F6.3).

## 10. Temporary mock layer (frontend only)

Until the real API exists, the Angular services call an HTTP interceptor that answers with data shaped as in this file, taken from the approved prototype sample data. It is switched by one environment flag, contains no business logic beyond the rules in the UI Reference, and is deleted at integration (phase F6). The page code never knows the difference.
