# Hurghada University Portal: UI/UX Reference and Agreed Decisions

> **Status: FINAL (approved 10 Oct 2026).** The prototype is the final UI/UX reference. Any later change should be agreed first and then recorded here.
>
> **Update 5 Dec 2026 (FCAI bylaw, grading and attendance):** the grading and attendance rules in section 3 follow the backend, which follows the FCAI bylaw: mark limits by course type, a grade scale of 11 letters, pass at 50 and not deprived, attendance Good from 85, Warning from 80, and exam deprivation when absences exceed 25 percent of all the term's sessions. A term shows on a student's Results and Transcript only when all of the student's courses in it are Published. The old values (75 and 65 percent, Midterm 30, Final 30, pass at 60, 7-letter scale) are no longer valid. The prototype was not changed; the Angular version follows this section and the API.
>
> **Update 24 Nov 2026:** the maximum credit hours per term now come from the college's GPA-based credit-load bands (see section 3), not from a fixed 18.
>
> **Update 25 Nov 2026:** returning results needs a reason before the confirm button works (section 4, College Admin → Results).
>
> **Update 24 Nov 2026 (General Division):** courses belong to the college and are linked to departments (general / one department / shared), and Freshman and Sophomore students have no department (General Division). See section 3 and the pages in section 4.
>
> **Update 25 Nov 2026 (Add/Drop removed):** the Add/Drop window is removed from the UI. Registration has only an opening date and a closing date, with the statuses Scheduled, Open and Closed. The student permission "Drop courses during Add/Drop" is removed (the backend team removed it from the permission list, which now has 30 permissions: 9 Student, 7 Instructor, 14 College Admin). The Remove button stays and works while registration is Open and the permission "Register courses" is on. The College Admin permission "Control registration period" keeps its name, and its description now reads "Set registration dates". The live prototype and its source were updated to match on 25 Nov 2026 (evening): no Add/Drop dates, statuses or texts, and 30 permissions.
>
> **Update 25 Nov 2026 (Contact fields and session):** the student profile has no P.O. Box field, and the College Admin and University Admin profiles have no Office field. The editable Contact fields are listed in section 1. "Schedule course" and the end of the sign-in are described in sections 1 and 4. The prototype was updated for the Contact fields on 25 Nov 2026 (evening). The prototype already has a "Schedule course" button, but it uses a fixed default room (CS-210) that is not ported; the Angular version follows the description in section 4. The 8-hour session is not in the prototype.

> **What this is:** the agreed UI/UX reference for the University Student Management System (team Zomoroda). It records every page and rule decided while reviewing the prototype role by role (Oct 2026). It is used while building the real system (Angular + .NET + SQL Server) and is the source of truth for the interface during development.
>
> **Live prototype:** the published prototype of the portal (the link is shared by the team). Sign in from the login page. The sign-in options are **Student / Instructor / Admin**, and the admin portal is chosen from the ID: `ADM-UNI-…` opens University Admin and `ADM-FCAI-…` opens the FCAI College Admin. To change role, sign out and sign in again.
> The prototype is a **UI/UX reference only**. Its numbers are sample data, and changes are saved only in the viewer's browser (localStorage).
>
> **Student test accounts** (each keeps its own sample registration):
> - `ST-2021-0842` Mariam · Junior · Information Systems · GPA 3.47 (main demo student)
> - `ST-2021-0721` Salma · Junior · IS · GPA 3.81 (already passed the general course MTH 220)
> - `ST-2022-0356` Karim · GPA 2.45 · `ST-2022-0589` Nada · GPA 1.78 (credit-limit tests)
> - `ST-2021-0966` Ahmed · Junior · Computer Science · GPA 3.05
> - `ST-2025-0207` Yousra · Sophomore · General Division · GPA 2.80
> - `ST-2026-0113` Hassan · Freshman · General Division · no GPA yet

---

## 1. Global conventions

| Topic | Decision |
|---|---|
| University | **Hurghada University**, logo mark "HU", emails `first.last@hurghada.edu` |
| Language | English UI; the team discusses in Arabic |
| Page titles | Formal, e.g. "College Dashboard", "Course Registration", "University Statistics". No casual slogans |
| Levels | **Freshman / Sophomore / Junior / Senior**, never "Level 1-4" |
| Term label | `2026/2027 · First Term` |
| Dialogs | Always in-app pop-ups. Never browser `alert/prompt/confirm`. Destructive actions (deactivate, close registration, return results) need a confirmation pop-up |
| Read-only data | Shown as plain text, not disabled inputs. University email is always locked |
| Profiles | Same layout for all roles: **side card** (initials, name, ID, status, email, mobile, role note) plus sections (Personal = read only, Contact = editable, Academic/Administrative = read only). Editable Contact fields: **Student** Address, City, Mobile, Home Phone, Emergency Contact, Emergency Phone · **Instructor** Mobile, Office, Emergency Contact, Emergency Phone · **College Admin and University Admin** Mobile, Emergency Contact, Emergency Phone |
| Cards | Every card has internal padding (20 px). No text touching edges |
| Sidebar | "Signed in as <Role>" box with **no dropdown arrow**. Nav scrolls on its own. There is no role switcher inside the portal; only **Sign out** |
| Login | Three account cards: Student (graduation-cap icon, `ST-…`), Instructor (book icon, `INS-…`), Admin (landmark icon, full-width card). Admin type comes silently from the ID: `ADM-UNI-…` = University Admin, `ADM-<college code>-…` = that college's admin; no hint text is shown. The button reads "Sign in as <role>", left-aligned, with a hover lift. A wrong prefix shows an inline error |
| Status pills | Active/Published/Open/Approved = green · Submitted/Scheduled/Draft-changes = amber · Inactive/Closed/Failed/Returned = red |
| Session | The sign-in lasts 8 hours. When it ends, the portal returns to the Login page with no extra screen |
| Print / Export | Only where they are real deliverables: registration form, transcript, schedule. Removed from dashboards and statistics |

## 2. Colleges and departments (real Hurghada structure)

| Code | College | Departments |
|---|---|---|
| FCAI | Faculty of Computers & Artificial Intelligence | Computer Science · Information Systems · Information Technology · Artificial Intelligence |
| EDU | Faculty of Education | Divisions: **General Education** (Arabic, English, Geography & GIS, History, Psychology, Chemistry, Physics, Biology, Mathematics) · **Basic Education (Primary)** (Arabic, English, Science, Social Studies) · Early Childhood (Kindergarten) · Physical Education |
| ALS | Faculty of Al-Alsun (Languages) | English · German · Russian · Italian |
| SCI | Faculty of Science | Mathematics · Physics (incl. Physics & Electronics) · Chemistry · Botany · Zoology & Entomology · Geology |
| TH | Faculty of Tourism & Hotels | Tourism Studies · Hotel Management · Tourist Guidance |

The demo College Admin (Sara Adel, `ADM-FCAI-012`) manages **FCAI**. For Education, the specializations inside each division are listed separately, each with its own student count.

**General Division (FCAI in the prototype):**
- Freshman and Sophomore students have **no department**. Everywhere a student's department is shown, an empty department is shown as **"General Division"**.
- A department is **required from Junior level**, and it must belong to the student's college.
- Counts by department: the **General Division** entry holds the Freshman and Sophomore students; department numbers count **only Junior and Senior** students. General Division + all departments = all students of the college (FCAI sample: 980 + 862 = 1,842). Every percentage uses the same total.

## 3. Academic rules

- **Credit hours per term:** the maximum comes from the college's **credit-load bands**, chosen by the student's **cumulative GPA**. This matches the database table `CreditLoadRule` (CollegeCode, MinGPA, MaxGPA, MaxCreditHours).
  - Default bands, the same for every college: GPA 0.00–1.99 → **12** hours · GPA 2.00–2.99 → **18** hours · GPA 3.00–4.00 → **21** hours.
  - Allowed hours = the band that contains the student's cumulative GPA.
  - A student with no GPA yet (a new student in the first term) gets **18** hours, the middle band (the API labels it "No GPA yet").
  - The College Admin edits only the **hours** of each band on **Academic Rules → Credit load**. The GPA ranges are read-only.
  - Course Registration, the Registration Form and the advisor's registration review all read the same saved values, so an edit on Academic Rules applies to registration immediately.
  - There are no credit limits by level anywhere.
- **Courses and departments** (database: `Course` + `DepartmentCourse`, many-to-many):
  - A course belongs to the **college**, not to one department.
  - No linked department = a **general course** for the whole college. One department = a course of that department. Several departments = a **shared course**.
  - The course code is **unique inside the college**.
  - A **Junior or Senior** course must be linked to at least one department. Freshman and Sophomore courses may be general.
  - FCAI sample data: general = CS 101, MTH 101, HU 101, MTH 220, STA 201; shared = CS 315 (CS, IS), CS 340 (CS, IT, IS), IS 330 (IS, AI), AI 220 (AI, IS).
- **Which courses a student sees on Course Registration:**
  - Freshman and Sophomore students (no department) see **all courses of their college** at their level and below.
  - Junior and Senior students see the courses **offered to their department** plus the **general courses** they have not passed yet.
  - In every case a course is shown only if: its level is not above the student's level, it is offered in the current term, the student has not passed it, and the student passed its prerequisite.
- **Level progression (earned credits):** Freshman 0, Sophomore 30, Junior 72, Senior 108. Graduation needs **132**.
- **Meetings:** each course has **one weekly lecture** whose length = credit hours. Each course has **either a Section or a Lab** (never both), 2 hours, taught by a TA. Students choose their group.
- **Attendance** (FCAI bylaw, 5 Dec 2026): recorded by the **instructor** for lectures, sections and labs. Statuses are Present / **Late (counts as attended, not an absence)** / Absent. The student's attendance status is **Good from 85%** (fixed in the API), **Warning from 80% to 84%**, **At risk below 80%** (the warning limit 80 is a college setting). A student is **deprived of the final exam** in a course when the absences are **above 25% of all the term's sessions** (lectures plus the student's own group; the college setting is 75, and the API computes it, not only the recorded sessions). A deprived student's Final is 0 and locked, and the result is F whatever the total. Completed sessions are read-only, unless the permission allows editing.
- **Grades** (FCAI bylaw, 5 Dec 2026; the API sends the limits per course in `limits`): **Section or Lab course:** Attendance (course work other than the midterm) 10 · Practical 20 · Midterm 10 · Oral 10 · Final 50. **Course without a practical part:** 10 · 0 · 10 · 20 · 60 (the Practical column is hidden). **Graduation Project** (CS 481, IS 451, IT 461, AI 434): Practical 50 · Final 50, nothing else. Marks have one decimal. **Pass = total 50 or more and not deprived.** Letters (the API sends them, the pages never compute them): A 90 (4.00) · A− 85 (3.67) · B+ 80 (3.33) · B 75 (3.00) · B− 70 (2.67) · C+ 65 (2.33) · C 60 (2.00) · C− 56 (1.67) · D+ 53 (1.33) · D 50 (1.00) · F below 50 (0.00).
- **Results workflow:** Instructor **Draft → Submitted** (Submit is blocked while grades are missing and shows how many are missing) → College Admin **Approved** or **Returned to instructor** (with a required reason) → **Published** (visible to students). Corrections after submission need a reason and are logged.
  - A term shows on a student's Results and Transcript only when **all of the student's courses in that term are Published** (not course by course).
  - Statistics group students by their **current** level and department (the level at each term is not stored).
- **Registration period:** status comes from the dates automatically (Scheduled → Open → Closed). The College Admin can **Close now / Reopen** for emergencies. When closed, the student sees a notice and Add/Remove/Save are disabled. There is no Add/Drop window.
- **Conflicts:** schedule and exam conflicts (same room, same person, same level, room capacity) show as a pop-up and the change is not applied. The same-level rule applies only when one student could take both courses (one is a general course, or the two share a department).

## 4. Pages by role

### Student
Dashboard · My profile · **Course Registration**:
- level tabs; the student's own level is marked "Current"; completed levels show only a message; previous levels show only unfinished or failed courses; higher levels are locked
- the courses listed follow the General Division rules in section 3 (department courses + general courses, not passed, prerequisite passed, offered this term)
- columns: course, code, credits, times failed, lecture, section/lab group select, seats left (number), Add/Remove
- counter "N courses · X / limit credit hours" with a progress bar, and under it the line "Allowed: {limit} credit hours · {GPA band}"
- adding past the limit opens the "Credit hour limit reached" pop-up with the real limit and the GPA band, e.g. "Your maximum is 21 credit hours per term (GPA 3.00 and above)"
- conflict pop-up; live weekly timetable; Save (disabled while over the limit)

Registration form (letterhead with two logo spaces):
- fields: student info, advisor and advisor email, department, cumulative GPA, **allowed credit hours (from the GPA band)**, groups, registered hours, date
- numbered student responsibilities; signatures for Student, Academic Advisor and Head of Department
- a student with no department (Freshman, Sophomore) shows **Department: General Division** and has **no Head of Department signature**; only the Student and the Academic Advisor sign. The same applies to the signature line under the printed schedule.

Other pages:
- Schedule (timetable grid + list views)
- Attendance (ring + Present/Late/Absent cards with colored stripes, per course details; a "Deprived of the final exam" tag where it applies)
- Academic Results (by term, oldest → newest; a failed course shows a red letter)
- Exam Schedule (next-exam card, Midterm/Final tabs, completed exams get a green "Completed" badge; the Final row shows the deprived tag on screen, not in print)
- Transcript (by term, two logos, dean signature and stamp, no grading scale)

### Instructor
- **Dashboard:** today's lectures with real lengths, upcoming exams, pulse numbers in black.
- **My profile**
- **Academic Advising:** advisees by level. Each student page shows progress, GPA, current courses and history.
  - The "Registered hours" card shows "This term · max {limit}", using the advisee's GPA band.
  - **Registration form review** pop-up: the full form (Allowed Credit Hours and "Total Registered Hours X / limit" from the advisee's GPA band), then **Approve and sign** / **Request changes** (note required) / Undo.
  - For an advisee with no department: Department = "General Division", and the Head of Department signature box is not shown.
- **My Courses:** course cards, then course details.
- **Schedule:** the instructor's lectures only, showing the level. Sections and labs are taught by TAs.
- **Attendance:** course → Lecture or Section/Lab group → session list, then mark the roster (enrolled students only).
- **Gradebook:** components per student (the columns follow the course's `limits`: Practical hidden when its limit is 0, Graduation Project has two columns), missing-only filter, Save draft, Submit to College, status stepper.
  - Approval and publishing are done by the College Admin.
  - The Final box is locked for a deprived student.

### College Admin (one college)
1. **Dashboard:**
   - cards for Students / Instructors / Courses / Departments
   - students by level (columns) and by department (bars), with a **General Division** bar first (Freshman + Sophomore) and the line "General Division + departments = total students"
   - Needs attention, linked to results awaiting approval, exam conflicts, registration status and unpublished schedules
   - success-rate ring
2. **Profile:** same pattern as the other roles.
3. **Students:** Add/Edit pop-up (personal / contact / academic), View page, assignable Academic Advisor, deactivate confirmation, pagination.
   - Department field: **optional** for Freshman and Sophomore (empty by default, shown as "General Division"); **required** for Junior and Senior. Changing the level to Junior or Senior with no department shows the message "Choose a department. Junior and Senior students must belong to a department." and Save is refused.
   - The list shows "General Division" in the Department column, and the department filter has a "General Division" option.
4. **Instructors:** Add/Edit/View, courses this term, advisee count.
5. **Lecture Schedule:**
   - per-level tabs
   - per course: lecture (instructor, day, start; end is automatic; room) plus Section/Lab groups (TA, day, start, 2 h, room, seats)
   - conflict pop-ups and a live weekly timetable per level
   - a course that is not scheduled this term shows "Not scheduled this term" and a **Schedule course** button; it opens the course with the first conflict-free start time and the college rooms to choose from, and the admin edits them before saving
   - **Save draft / Publish**
6. **Registration Period:** automatic status (Scheduled, Open, Closed), countdown, Close now / Reopen, progress per level. Only an opening date and a closing date; no Add/Drop window.
7. **Academic Rules:** read-only cards, each with its own **Edit** button. Saving asks for confirmation. The **Credit load** card lists the three GPA ranges (read-only) with their maximum hours (the only editable values). The **Attendance** card shows the warning limit (80) and the deprivation limit (75) from the API; Good from 85 is fixed.
8. **Departments:** Add/Edit (name, code, head), View page. Student numbers are Junior and Senior only; course counts include shared courses.
9. **Courses:**
   - a **General Courses** card first (courses, active courses, "Offered to: All departments" instead of a student count), then the department cards
   - a card opens its course table (code, name, level, credits, type, **prerequisite = code · name**, status); a shared course appears under **every** department it is linked to (with a small "Shared · CS · IS" note), and the card counts include it
   - Add/Edit Course pop-up: **Departments multi-select**; no department selected = general course. Opened from General Courses, nothing is selected; opened from a department, that department is selected. Validation: a Junior or Senior course needs at least one department; the code must be unique in the college
   - course record: **Offered to** with the department names, or "All departments (general course)"
   - no instructor column, because instructors are assigned in the Lecture Schedule
10. **Exams:** Midterm/Final tabs, level filter, conflict and capacity checks, seat numbers, Save draft / Publish.
11. **Results:**
    - status cards and a course list (Draft / Submitted / Approved / Published)
    - course detail page: Approve / Return (with reason) / Publish / Correct (with reason, logged); the deprived tag shows on the student rows
    - in the Return pop-up, the **Return results** button stays disabled (dimmed) until a reason is written; a reason made only of spaces does not count. The advisor's **Request changes** works the same way with its note.
12. **Statistics:** term filter, success by department and by level, top failure courses. Success by department starts with a **General Division** card; its students equal the Freshman + Sophomore students in Success by level, so both sections have the same total.

### University Admin (whole university)
- **Dashboard:**
  - totals for Colleges / Students / Instructors / Courses
  - **5 college cards** (students, instructors, departments, success rate, registration status); each opens the **college record**
  - Needs attention: college without an active admin, results awaiting approval, unpublished schedules
- **College record:** read only.
  - dean, admin with contact details, metrics
  - students by department/division with Education specializations, students by level
  - FCAI: a **General Division** row first (Freshman + Sophomore), and the line "General Division + departments = total students"
  - term status (registration, schedule, exams, results), success rate
- **My profile**
- **Colleges:** table (college + code, dean, College Admin, departments, students, status), Add/Edit pop-up including the College Admin choice, View, deactivate with a warning.
- **College Admins:**
  - Add/Edit (the email is generated from the name), college choice
  - **only one active admin per college**
  - View page with scope, permissions summary and recent activity
- **Statistics:** term filter, success by college, students by level and by college, comparison table, highest-failure courses.
- **Permissions:**
  - tabs Student / Instructor / College Admin with a switch per permission, grouped by area
  - **Required** permissions are locked
  - **dependent** permissions switch off with their parent and show a notice
  - unsaved-changes bar (Discard / Save, confirmation with the list of changes), Reset to defaults, **change log**
  - applies university-wide
- The "College overview" page was **removed**, because the college cards on the dashboard replace it.

## 5. Permissions catalogue (defaults)

**Student:** View profile (required) · Edit contact details · Register courses · Print registration form · View schedule (required) · View attendance · View published grades · View exam schedule · Download transcript.

**Instructor:** Edit contact details · Record attendance · Edit attendance of completed lectures (**off** by default, requires Record) · Enter grades · Submit grades to college (requires Enter) · View advisee records · Export course roster.

**College Admin:** Manage students · Manage instructors · Assign academic advisors · Manage departments · Manage courses · Edit academic rules · Build and publish lecture schedule · Control registration period · Override registration manually (requires Control) · Schedule and publish exams · Approve results · Publish results (requires Approve) · Correct grades (with reason) · View statistics (required).

Connected in the prototype:
- Download transcript, Print registration form and Register courses change what the student sees.
- Edit completed attendance changes what the instructor can do.
- Override registration, Approve, Publish and Correct grades change what the College Admin sees.

## 6. Suggested data entities (for SQL Server)

College · Department (with optional parent division for Education) · User / Role · Student (department optional: empty for Freshman and Sophomore) · Instructor · TeachingAssistant · CollegeAdmin (one active per college) · Course (belongs to the college; credits, level, activity type Section|Lab, prerequisite) · DepartmentCourse (Course ↔ Department, many-to-many; none = general course) · Offering per term (lecture slot, instructor, room) · Group (Section/Lab, TA, slot, seats) · Enrollment (student, offering, group) · RegistrationReview (advisor decision, note, date) · Session + AttendanceRecord (Present/Late/Absent) · Gradebook (status, return reason) · GradeEntry (5 components) · GradeCorrection (reason, by, date) · Exam (type, date, room, committee, head) + SeatAssignment · RegistrationPeriod (dates, manual override) · AcademicRules · CreditLoadRule (CollegeCode, MinGPA, MaxGPA, MaxCreditHours) · Permission + RolePermission + PermissionChangeLog.

## 7. Working agreement (team)

- Pages are reviewed **role by role, page by page**. The team approves or edits each suggestion before it is implemented.
- The team discusses in **Arabic**; the UI stays in English.
- Prototype changes are published to the **same prototype link**, and the team reviews them with screenshots.
- Keep layouts balanced: no empty card space, no clipped text, no horizontal scroll inside cards.
- The prototype source (React + TypeScript) is kept in this folder as `university-portal-source-FINAL.zip`.

## 8. Visual theme (approved Oct 2026)

A mix of an academic, premium look and the Red Sea, built with glass cards, real campus photos and calm motion.

- **Colours** come from the HU seal:
  - Navy `#10233B` (sidebar, headings)
  - Red Sea blue `#1B6F99` (primary)
  - Lagoon `#2BB0C4`
  - Sun gold `#F2B72C` (active nav, highlights)
  - Light mist background with soft turquoise and gold glows
- **Type:** **Marcellus** for headings (like the carved signage on campus buildings), **Albert Sans** for UI and numbers (tabular figures).
- **Glass cards:** translucent white, 16 px blur, white edge, soft navy shadow, radius 16 px. Modals use 18 px, pills are fully rounded.
- **Photos and logos:**
  - Login page: campus aerial.
  - Dashboards: a hero banner with a building photo and the college logo:
    - FCAI building for the student, instructor and college admin
    - campus aerial for the university admin
  - College cards and college records: each college's own building and seal.
  - Profile side card: cover photo.
  - Registration form and transcript: the real HU and college seals.
- **Motion** happens once per page load:
  - hero photo settles, text rises, numbers count up, bars and rings fill
  - login photo drifts slowly and the sea waves move
  - the "now" dot pulses
  - `prefers-reduced-motion` is respected
- **Image assets** are in `public/img/` of the prototype source:
  - `logo-hu`, `logo-fcai`, `logo-edu`, `logo-als`, `logo-sci`, `logo-th`
  - `campus`, `main-building`, `gate`, `fcai`, `edu`, `als`, `sci`, `th`
