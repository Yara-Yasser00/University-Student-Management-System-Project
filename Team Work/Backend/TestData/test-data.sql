-- =========================================================================
-- USMS - Test data (FCAI only)
-- Fake rows to try the system locally. Never run this on a real database.
-- The courses are the FCAI study plan (100 courses). Names, rooms and times
-- of the people follow the UI-UX prototype where it has them.
--
-- How to run:
--   1. Update-Database (the seed data - colleges, grade scale, credit rules,
--      permissions - is inserted by the migration).
--   2. SQL Server Object Explorer -> right-click the USMS database -> New Query
--      -> paste this file -> Execute.
--   Run it once on a fresh database. To run it again: Drop-Database,
--   Update-Database, then run it again. (In Development the API does this
--   by itself on an empty database.)
--
-- Fixed IDs used below:
--   Department  1 CS, 2 IS, 3 IT, 4 AI
--   Person      1-7 instructors, 11-14 teaching assistants,
--               21 University Admin, 22 College Admin (FCAI), 101-108 students
--   AcademicTerm in date order: 1 = 2024/2025 First, 2 = 2024/2025 Second,
--               3 = 2025/2026 First, 4 = 2025/2026 Second,
--               5 = 2026/2027 First (current)
--   Course      1-100 in the order of the study plan
--   Offerings   1-13 current term (Draft; 6 Submitted, 7 Approved, 8 Returned),
--               14-17 term 4, 18-20 term 3, 21-22 term 2, 23-24 term 1 (Published)
--   PasswordHash values are placeholders: sign-in works only after the API
--   sets real hashes.
-- =========================================================================

SET XACT_ABORT ON;
BEGIN TRANSACTION;


-- ======================================================================
-- Group 1 - Organisation: departments and rooms
-- ======================================================================
SET IDENTITY_INSERT [Department] ON;
INSERT INTO [Department] ([DepartmentID], [CollegeCode], [Code], [Name], [HeadStaffID], [Status]) VALUES
    (1, N'FCAI', N'CS', N'Computer Science', NULL, N'Active'),
    (2, N'FCAI', N'IS', N'Information Systems', NULL, N'Active'),
    (3, N'FCAI', N'IT', N'Information Technology', NULL, N'Active'),
    (4, N'FCAI', N'AI', N'Artificial Intelligence', NULL, N'Active');
SET IDENTITY_INSERT [Department] OFF;

INSERT INTO [Room] ([RoomCode], [Building], [Type], [Capacity], [CollegeCode]) VALUES
    (N'CS-106', N'FCAI Building', N'LectureHall', 120, N'FCAI'),
    (N'CS-112', N'FCAI Building', N'LectureHall', 120, N'FCAI'),
    (N'CS-118', N'FCAI Building', N'LectureHall', 150, N'FCAI'),
    (N'CS-204', N'FCAI Building', N'LectureHall', 150, N'FCAI'),
    (N'CS-206', N'FCAI Building', N'LectureHall', 100, N'FCAI'),
    (N'CS-211', N'FCAI Building', N'LectureHall', 100, N'FCAI'),
    (N'CS-220', N'FCAI Building', N'Classroom', 40, N'FCAI'),
    (N'CS-221', N'FCAI Building', N'Classroom', 40, N'FCAI'),
    (N'CS-Lab 1', N'FCAI Building', N'Lab', 30, N'FCAI'),
    (N'CS-Lab 2', N'FCAI Building', N'Lab', 30, N'FCAI'),
    (N'CS-Lab 3', N'FCAI Building', N'Lab', 30, N'FCAI'),
    (N'HU-031', N'FCAI Building', N'Classroom', 60, N'FCAI'),
    (N'Main Hall 2', N'Main Building', N'ExamHall', 300, NULL);


-- ======================================================================
-- Group 2 - People
-- ======================================================================
SET IDENTITY_INSERT [Person] ON;
INSERT INTO [Person] ([PersonID], [NameEn], [NameAr], [Gender], [Nationality], [NationalID], [DateOfBirth], [PlaceOfBirth], [Mobile], [Address], [EmergencyName], [EmergencyPhone]) VALUES
    (1, N'Khaled Mahmoud', N'خالد محمود', N'Male', N'Egyptian', N'29900000000001', N'1968-03-14', N'Hurghada', N'01000000001', N'Hurghada, Red Sea', NULL, NULL),
    (2, N'Amr Nassar', N'عمرو نصار', N'Male', N'Egyptian', N'29900000000002', N'1979-06-02', N'Hurghada', N'01003384472', N'Hurghada, Red Sea', N'Heba Nassar', N'01114829930'),
    (3, N'Rania El-Sayed', N'رانيا السيد', N'Female', N'Egyptian', N'29900000000003', N'1984-11-20', N'Hurghada', N'01000000003', N'Hurghada, Red Sea', NULL, NULL),
    (4, N'Hala Sami', N'هالة سامي', N'Female', N'Egyptian', N'29900000000004', N'1982-01-09', N'Hurghada', N'01000000004', N'Hurghada, Red Sea', NULL, NULL),
    (5, N'Nabil Farouk', N'نبيل فاروق', N'Male', N'Egyptian', N'29900000000005', N'1971-08-17', N'Hurghada', N'01002284361', N'Hurghada, Red Sea', NULL, NULL),
    (6, N'Laila Mostafa', N'ليلى مصطفى', N'Female', N'Egyptian', N'29900000000006', N'1987-04-25', N'Hurghada', N'01015081924', N'Hurghada, Red Sea', NULL, NULL),
    (7, N'Nader Adel', N'نادر عادل', N'Male', N'Egyptian', N'29900000000007', N'1976-12-03', N'Hurghada', N'01003388814', N'Hurghada, Red Sea', NULL, NULL),
    (11, N'Nour Ashraf', N'نور أشرف', N'Female', N'Egyptian', N'29900000000011', N'1998-05-11', N'Hurghada', N'01000000011', N'Hurghada, Red Sea', NULL, NULL),
    (12, N'Karim Fathy', N'كريم فتحي', N'Male', N'Egyptian', N'29900000000012', N'1997-09-30', N'Hurghada', N'01000000012', N'Hurghada, Red Sea', NULL, NULL),
    (13, N'Mai Samir', N'مي سمير', N'Female', N'Egyptian', N'29900000000013', N'1998-02-14', N'Hurghada', N'01000000013', N'Hurghada, Red Sea', NULL, NULL),
    (14, N'Omar Reda', N'عمر رضا', N'Male', N'Egyptian', N'29900000000014', N'1999-07-07', N'Hurghada', N'01000000014', N'Hurghada, Red Sea', NULL, NULL),
    (21, N'Hany Abbas', N'هاني عباس', N'Male', N'Egyptian', N'29900000000021', N'1975-10-10', N'Hurghada', N'01005551840', N'Hurghada, Red Sea', N'Laila Abbas', N'01226401187'),
    (22, N'Sara Adel', N'سارة عادل', N'Female', N'Egyptian', N'29900000000022', N'1988-03-03', N'Hurghada', N'01028846031', N'Hurghada, Red Sea', N'Mohamed Adel', N'01009124410'),
    (101, N'Mariam Khaled Hassan', N'مريم خالد حسن', N'Female', N'Egyptian', N'29900000000101', N'2004-05-18', N'Alexandria, Egypt', N'01064429081', N'14 El-Horreya Avenue', N'Khaled Hassan', N'01022217803'),
    (102, N'Salma Younis Maged', N'سلمى يونس ماجد', N'Female', N'Egyptian', N'29900000000102', N'2003-07-09', N'Hurghada', N'01100000102', N'Hurghada, Red Sea', NULL, NULL),
    (103, N'Ahmed Tarek Mansour', N'أحمد طارق منصور', N'Male', N'Egyptian', N'29900000000103', N'2003-01-27', N'Hurghada', N'01100000103', N'Hurghada, Red Sea', NULL, NULL),
    (104, N'Nada Mohamed Fawzy', N'ندى محمد فوزي', N'Female', N'Egyptian', N'29900000000104', N'2003-09-15', N'Hurghada', N'01100000104', N'Hurghada, Red Sea', NULL, NULL),
    (105, N'Omar Adel Fouad', N'عمر عادل فؤاد', N'Male', N'Egyptian', N'29900000000105', N'2004-04-02', N'Hurghada', N'01100000105', N'Hurghada, Red Sea', NULL, NULL),
    (106, N'Malak Osama Helmy', N'ملك أسامة حلمي', N'Female', N'Egyptian', N'29900000000106', N'2004-12-21', N'Hurghada', N'01100000106', N'Hurghada, Red Sea', NULL, NULL),
    (107, N'Hussein Ali Mahmoud', N'حسين علي محمود', N'Male', N'Egyptian', N'29900000000107', N'2008-06-30', N'Hurghada', N'01100000107', N'Hurghada, Red Sea', NULL, NULL),
    (108, N'Dina Samy Morsy', N'دينا سامي مرسي', N'Female', N'Egyptian', N'29900000000108', N'2002-03-12', N'Hurghada', N'01100000108', N'Hurghada, Red Sea', NULL, NULL);
SET IDENTITY_INSERT [Person] OFF;

INSERT INTO [Staff] ([StaffID], [DepartmentID], [StaffType], [AcademicRank], [Specialization], [Office], [Status]) VALUES
    (1, 1, N'Instructor', N'Professor', N'Software Engineering', N'Dean Office', N'Active'),
    (2, 2, N'Instructor', N'AssociateProfessor', N'Database Systems & Data Engineering', N'Faculty Building B · Room 214', N'Active'),
    (3, 1, N'Instructor', N'Professor', N'Operating Systems', N'CS-305', N'Active'),
    (4, 1, N'Instructor', N'Lecturer', N'Mathematics', N'IT-102', N'Active'),
    (5, 4, N'Instructor', N'Professor', N'Machine Learning', N'AI-101', N'Active'),
    (6, 2, N'Instructor', N'Lecturer', N'Business Intelligence', N'IS-214', N'Active'),
    (7, 3, N'Instructor', N'AssociateProfessor', N'Network Security', N'CS-301', N'Active'),
    (11, 2, N'TeachingAssistant', N'TeachingAssistant', NULL, N'TA Room 1', N'Active'),
    (12, 1, N'TeachingAssistant', N'AssistantLecturer', NULL, N'TA Room 1', N'Active'),
    (13, 2, N'TeachingAssistant', N'TeachingAssistant', NULL, N'TA Room 2', N'Active'),
    (14, 2, N'TeachingAssistant', N'TeachingAssistant', NULL, N'TA Room 2', N'Active');

-- Dean and heads of department (set after the staff exist)
UPDATE [College] SET [DeanStaffID] = 1 WHERE [CollegeCode] = N'FCAI';
UPDATE [Department] SET [HeadStaffID] = 3 WHERE [DepartmentID] = 1;
UPDATE [Department] SET [HeadStaffID] = 2 WHERE [DepartmentID] = 2;
UPDATE [Department] SET [HeadStaffID] = 7 WHERE [DepartmentID] = 3;
UPDATE [Department] SET [HeadStaffID] = 5 WHERE [DepartmentID] = 4;

INSERT INTO [Admin] ([AdminID], [AdminType]) VALUES
    (21, N'University'),
    (22, N'College');

INSERT INTO [UniversityAdmin] ([AdminID]) VALUES
    (21);

INSERT INTO [CollegeAdmin] ([AdminID], [CollegeCode], [IsActive], [AssignedAt]) VALUES
    (22, N'FCAI', 1, N'2023-09-01');

INSERT INTO [Student] ([StudentID], [CollegeCode], [DepartmentID], [AdvisorStaffID], [Level], [EnrollmentDate], [AcademicStatus], [GuardianName], [GuardianOccupation], [GuardianMobile], [City], [HomePhone], [CertificateType], [SchoolName], [GraduationYear], [PreviousScore]) VALUES
    (101, N'FCAI', 2, 2, N'Junior', N'2021-09-19', N'Continuing', N'Khaled Hassan', N'Civil Engineer', N'01022217803', N'Alexandria', N'035550148', N'General Secondary - Mathematics', N'Al Safwa Language School', 2021, 95.6),
    (102, N'FCAI', 2, 2, N'Junior', N'2021-09-25', N'Continuing', N'Younis Maged', NULL, N'01200000102', N'Hurghada', NULL, N'Thanaweya Amma', N'Al Nasr Secondary School', 2021, 96.25),
    (103, N'FCAI', 1, 3, N'Junior', N'2021-09-25', N'Continuing', N'Tarek Mansour', NULL, N'01200000103', N'Hurghada', NULL, N'Thanaweya Amma', N'Hurghada Secondary School', 2021, 91.0),
    (104, N'FCAI', 2, 2, N'Junior', N'2021-09-25', N'Continuing', N'Mohamed Fawzy', NULL, N'01200000104', N'Hurghada', NULL, N'Thanaweya Amma', N'Al Ahram Secondary School', 2021, 89.75),
    (105, N'FCAI', NULL, 3, N'Sophomore', N'2022-09-24', N'Continuing', N'Adel Fouad', NULL, N'01200000105', N'Hurghada', NULL, N'Thanaweya Amma', N'Hurghada Secondary School', 2022, 92.0),
    (106, N'FCAI', NULL, 3, N'Sophomore', N'2022-09-24', N'Continuing', N'Osama Helmy', NULL, N'01200000106', N'Hurghada', NULL, N'Thanaweya Amma', N'Hurghada Language School', 2022, 90.5),
    (107, N'FCAI', NULL, 3, N'Freshman', N'2026-09-26', N'Continuing', N'Ali Mahmoud', NULL, N'01200000107', N'Hurghada', NULL, N'Thanaweya Amma', N'Safaga Secondary School', 2026, 93.0),
    (108, N'FCAI', 2, 2, N'Senior', N'2020-09-26', N'Continuing', N'Samy Morsy', NULL, N'01200000108', N'Hurghada', NULL, N'Thanaweya Amma', N'Al Nasr Secondary School', 2020, 95.0);

-- Teaching assistants (11-14) have no account: they have no portal in the agreed UI.
INSERT INTO [UserAccount] ([LoginID], [PersonID], [Email], [PasswordHash], [Role], [Status], [LastSignInAt], [CreatedAt]) VALUES
    (N'INS-0012', 1, N'khaled.mahmoud@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Instructor', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'INS-0048', 2, N'amr.nassar@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Instructor', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'INS-0055', 3, N'rania.elsayed@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Instructor', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'INS-0060', 4, N'hala.sami@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Instructor', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'INS-0052', 5, N'nabil.farouk@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Instructor', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'INS-0064', 6, N'laila.mostafa@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Instructor', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'INS-0071', 7, N'nader.adel@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Instructor', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'ADM-UNI-001', 21, N'hany.abbas@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'UniversityAdmin', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'ADM-FCAI-012', 22, N'sara.adel@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'CollegeAdmin', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'ST-2021-0842', 101, N'mariam.hassan@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Student', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'ST-2021-0721', 102, N'salma.maged@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Student', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'ST-2021-0655', 103, N'ahmed.mansour@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Student', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'ST-2021-0913', 104, N'nada.fawzy@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Student', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'ST-2022-1027', 105, N'omar.fouad@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Student', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'ST-2022-1141', 106, N'malak.helmy@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Student', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'ST-2026-0154', 107, N'hussein.mahmoud@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Student', N'Active', NULL, N'2026-09-01T09:00:00'),
    (N'ST-2020-0452', 108, N'dina.morsy@hurghada.edu', N'TEST-ONLY-NOT-A-REAL-HASH', N'Student', N'Active', NULL, N'2026-09-01T09:00:00');

-- ======================================================================
-- Group 3 - Catalogue and schedule
-- ======================================================================
-- Terms in date order: the oldest is TermID 1, the current term has the highest ID.
SET IDENTITY_INSERT [AcademicTerm] ON;
INSERT INTO [AcademicTerm] ([TermID], [AcademicYear], [TermName], [StartDate], [EndDate], [IsCurrent]) VALUES
    (1, N'2024/2025', N'First', N'2024-09-28', N'2025-01-23', 0),
    (2, N'2024/2025', N'Second', N'2025-02-15', N'2025-06-26', 0),
    (3, N'2025/2026', N'First', N'2025-09-27', N'2026-01-22', 0),
    (4, N'2025/2026', N'Second', N'2026-02-14', N'2026-06-25', 0),
    (5, N'2026/2027', N'First', N'2026-09-26', N'2027-01-21', 1);
SET IDENTITY_INSERT [AcademicTerm] OFF;

-- The FCAI study plan: 100 courses (CourseID in the order of the plan). Course type and
-- semester have no column. Freshman and Sophomore courses are general (no department).
SET IDENTITY_INSERT [Course] ON;
INSERT INTO [Course] ([CourseID], [CollegeCode], [Code], [Name], [Level], [CreditHours], [ActivityType], [Status]) VALUES
    (1, N'FCAI', N'CS 101', N'Discrete Structures', N'Freshman', 3, N'Section', N'Active'),
    (2, N'FCAI', N'CS 121', N'Computer Science Fundamentals', N'Freshman', 3, N'Lab', N'Active'),
    (3, N'FCAI', N'CS 141', N'Programming Fundamentals', N'Freshman', 3, N'Lab', N'Active'),
    (4, N'FCAI', N'EE 101', N'Electronics', N'Freshman', 3, N'Lab', N'Active'),
    (5, N'FCAI', N'HU 000', N'Societal Issues', N'Freshman', 2, N'None', N'Active'),
    (6, N'FCAI', N'HU 111', N'English Language I', N'Freshman', 2, N'None', N'Active'),
    (7, N'FCAI', N'HU 113', N'Creative Thinking and Communication Skills', N'Freshman', 1, N'None', N'Active'),
    (8, N'FCAI', N'HU 132', N'Technical Writing', N'Freshman', 2, N'None', N'Active'),
    (9, N'FCAI', N'HU 141', N'Computers and Ethics', N'Freshman', 2, N'None', N'Active'),
    (10, N'FCAI', N'HU 142', N'Computer Law', N'Freshman', 2, N'None', N'Active'),
    (11, N'FCAI', N'HU 151', N'History of Computing', N'Freshman', 3, N'None', N'Active'),
    (12, N'FCAI', N'MA 111', N'Math I', N'Freshman', 3, N'Section', N'Active'),
    (13, N'FCAI', N'MA 113', N'Math II', N'Freshman', 3, N'Section', N'Active'),
    (14, N'FCAI', N'MA 121', N'Probability and Statistics I', N'Freshman', 3, N'Section', N'Active'),
    (15, N'FCAI', N'PH 201', N'Physics', N'Freshman', 3, N'Lab', N'Active'),
    (16, N'FCAI', N'CS 211', N'Data Structures I', N'Sophomore', 3, N'Lab', N'Active'),
    (17, N'FCAI', N'CS 241', N'Object Oriented Programming', N'Sophomore', 3, N'Lab', N'Active'),
    (18, N'FCAI', N'CS 242', N'Parallel Programming', N'Sophomore', 3, N'Lab', N'Active'),
    (19, N'FCAI', N'CS 291', N'Modeling and Simulation', N'Sophomore', 3, N'Lab', N'Active'),
    (20, N'FCAI', N'EE 201', N'Logic Design', N'Sophomore', 3, N'Lab', N'Active'),
    (21, N'FCAI', N'HU 112', N'English Language II', N'Sophomore', 2, N'None', N'Active'),
    (22, N'FCAI', N'HU 231', N'Business Administration', N'Sophomore', 1, N'None', N'Active'),
    (23, N'FCAI', N'IS 211', N'Database', N'Sophomore', 3, N'Lab', N'Active'),
    (24, N'FCAI', N'IS 212', N'Web Technology', N'Sophomore', 3, N'Lab', N'Active'),
    (25, N'FCAI', N'IS 221', N'Project Management', N'Sophomore', 3, N'None', N'Active'),
    (26, N'FCAI', N'IT 231', N'Computer Networks I', N'Sophomore', 3, N'Lab', N'Active'),
    (27, N'FCAI', N'MA 222', N'Probability and Statistics II', N'Sophomore', 3, N'Section', N'Active'),
    (28, N'FCAI', N'MA 231', N'Operations Research', N'Sophomore', 3, N'Section', N'Active'),
    (29, N'FCAI', N'AI 301', N'Artificial Intelligence', N'Junior', 3, N'Lab', N'Active'),
    (30, N'FCAI', N'AI 311', N'Data Analytics', N'Junior', 3, N'Lab', N'Active'),
    (31, N'FCAI', N'AI 312', N'Data Science', N'Junior', 3, N'Lab', N'Active'),
    (32, N'FCAI', N'AI 313', N'Neural Networks', N'Junior', 3, N'Lab', N'Active'),
    (33, N'FCAI', N'AI 321', N'Computational Intelligence', N'Junior', 3, N'Lab', N'Active'),
    (34, N'FCAI', N'CS 311', N'Algorithms Analysis and Design', N'Junior', 3, N'Section', N'Active'),
    (35, N'FCAI', N'CS 312', N'Data Structures II', N'Junior', 3, N'None', N'Active'),
    (36, N'FCAI', N'CS 321', N'Operating Systems I', N'Junior', 3, N'Lab', N'Active'),
    (37, N'FCAI', N'CS 322', N'Computer Architecture and Organization', N'Junior', 3, N'Section', N'Active'),
    (38, N'FCAI', N'CS 331', N'Visual Programming', N'Junior', 3, N'Lab', N'Active'),
    (39, N'FCAI', N'CS 341', N'Concepts of Programming Languages', N'Junior', 3, N'None', N'Active'),
    (40, N'FCAI', N'CS 351', N'Computer Graphics I', N'Junior', 3, N'Lab', N'Active'),
    (41, N'FCAI', N'CS 352', N'Image Processing', N'Junior', 3, N'Lab', N'Active'),
    (42, N'FCAI', N'CS 362', N'Pattern Recognition I', N'Junior', 3, N'Lab', N'Active'),
    (43, N'FCAI', N'CS 391', N'Software Engineering', N'Junior', 3, N'None', N'Active'),
    (44, N'FCAI', N'IS 311', N'Database Management Systems', N'Junior', 3, N'Lab', N'Active'),
    (45, N'FCAI', N'IS 312', N'Data Warehousing', N'Junior', 3, N'Lab', N'Active'),
    (46, N'FCAI', N'IS 313', N'File Management and Processing', N'Junior', 3, N'Lab', N'Active'),
    (47, N'FCAI', N'IS 314', N'Web-based Information Systems Development', N'Junior', 3, N'Lab', N'Active'),
    (48, N'FCAI', N'IS 331', N'Analysis and Design of Information Systems', N'Junior', 3, N'None', N'Active'),
    (49, N'FCAI', N'IS 341', N'Information Retrieval', N'Junior', 3, N'Lab', N'Active'),
    (50, N'FCAI', N'IS 342', N'Business Process Management', N'Junior', 3, N'None', N'Active'),
    (51, N'FCAI', N'IT 301', N'Micro Controllers', N'Junior', 3, N'Lab', N'Active'),
    (52, N'FCAI', N'IT 302', N'Cryptography', N'Junior', 3, N'Section', N'Active'),
    (53, N'FCAI', N'IT 331', N'Computer Networks II', N'Junior', 3, N'Lab', N'Active'),
    (54, N'FCAI', N'IT 332', N'Data Communication', N'Junior', 3, N'Lab', N'Active'),
    (55, N'FCAI', N'IT 341', N'Signals and Systems', N'Junior', 3, N'Section', N'Active'),
    (56, N'FCAI', N'IT 342', N'Digital Signal Processing', N'Junior', 3, N'Lab', N'Active'),
    (57, N'FCAI', N'MA 301', N'Probabilistic Reasoning', N'Junior', 3, N'Section', N'Active'),
    (58, N'FCAI', N'MA 302', N'Linear and Integer Programming', N'Junior', 3, N'Section', N'Active'),
    (59, N'FCAI', N'TR 301', N'Field Training', N'Junior', 3, N'None', N'Active'),
    (60, N'FCAI', N'AI 401', N'Natural Language Processing', N'Senior', 3, N'Lab', N'Active'),
    (61, N'FCAI', N'AI 411', N'Deep Learning', N'Senior', 3, N'Lab', N'Active'),
    (62, N'FCAI', N'AI 412', N'Data Visualization', N'Senior', 3, N'Lab', N'Active'),
    (63, N'FCAI', N'AI 413', N'Machine Learning', N'Senior', 3, N'Lab', N'Active'),
    (64, N'FCAI', N'AI 421', N'Semantic Web and Ontology', N'Senior', 3, N'Lab', N'Active'),
    (65, N'FCAI', N'AI 422', N'Decision Making Systems', N'Senior', 3, N'Lab', N'Active'),
    (66, N'FCAI', N'AI 424', N'Agent-Based Modeling and Complex Systems', N'Senior', 3, N'Lab', N'Active'),
    (67, N'FCAI', N'AI 425', N'Expert Systems', N'Senior', 3, N'Lab', N'Active'),
    (68, N'FCAI', N'AI 432', N'Internet of Things', N'Senior', 3, N'Lab', N'Active'),
    (69, N'FCAI', N'AI 434', N'Graduation Project', N'Senior', 3, N'None', N'Active'),
    (70, N'FCAI', N'AI 435', N'Fuzzy Computing', N'Senior', 3, N'Lab', N'Active'),
    (71, N'FCAI', N'CS 401', N'Computation Theory', N'Senior', 3, N'None', N'Active'),
    (72, N'FCAI', N'CS 421', N'Operating Systems II', N'Senior', 3, N'Lab', N'Active'),
    (73, N'FCAI', N'CS 431', N'Big Data Analysis', N'Senior', 3, N'Lab', N'Active'),
    (74, N'FCAI', N'CS 441', N'Compiler Construction', N'Senior', 3, N'Lab', N'Active'),
    (75, N'FCAI', N'CS 453', N'Computer Vision', N'Senior', 3, N'Lab', N'Active'),
    (76, N'FCAI', N'CS 464', N'Knowledge Discovery', N'Senior', 3, N'Lab', N'Active'),
    (77, N'FCAI', N'CS 471', N'Software Security', N'Senior', 3, N'None', N'Active'),
    (78, N'FCAI', N'CS 481', N'Graduation Project', N'Senior', 3, N'None', N'Active'),
    (79, N'FCAI', N'CS 491', N'Cloud Computing', N'Senior', 3, N'Lab', N'Active'),
    (80, N'FCAI', N'IS 411', N'Data Mining', N'Senior', 3, N'Lab', N'Active'),
    (81, N'FCAI', N'IS 412', N'Service-Oriented Architecture', N'Senior', 3, N'Lab', N'Active'),
    (82, N'FCAI', N'IS 413', N'Cloud Databases', N'Senior', 3, N'Lab', N'Active'),
    (83, N'FCAI', N'IS 414', N'Distributed Database', N'Senior', 3, N'None', N'Active'),
    (84, N'FCAI', N'IS 421', N'IS Development Methodologies', N'Senior', 3, N'None', N'Active'),
    (85, N'FCAI', N'IS 422', N'Information System Applications', N'Senior', 3, N'None', N'Active'),
    (86, N'FCAI', N'IS 431', N'Managing and Modeling Big Data', N'Senior', 3, N'Lab', N'Active'),
    (87, N'FCAI', N'IS 443', N'IS Security and Risk Management', N'Senior', 3, N'None', N'Active'),
    (88, N'FCAI', N'IS 447', N'E-Business', N'Senior', 3, N'None', N'Active'),
    (89, N'FCAI', N'IS 451', N'Graduation Project', N'Senior', 3, N'None', N'Active'),
    (90, N'FCAI', N'IT 411', N'Information and Computer Networks Security', N'Senior', 3, N'Lab', N'Active'),
    (91, N'FCAI', N'IT 412', N'Cyber Security', N'Senior', 3, N'Lab', N'Active'),
    (92, N'FCAI', N'IT 421', N'Internet Programming and Protocols', N'Senior', 3, N'Lab', N'Active'),
    (93, N'FCAI', N'IT 431', N'Communication Technology', N'Senior', 3, N'Lab', N'Active'),
    (94, N'FCAI', N'IT 432', N'Wireless and Mobile Networks', N'Senior', 3, N'Lab', N'Active'),
    (95, N'FCAI', N'IT 433', N'Cloud Computing Networks', N'Senior', 3, N'Lab', N'Active'),
    (96, N'FCAI', N'IT 441', N'Multimedia Mining', N'Senior', 3, N'Lab', N'Active'),
    (97, N'FCAI', N'IT 442', N'Robotics', N'Senior', 3, N'Lab', N'Active'),
    (98, N'FCAI', N'IT 443', N'Embedded Systems', N'Senior', 3, N'Lab', N'Active'),
    (99, N'FCAI', N'IT 445', N'Speech Processing', N'Senior', 3, N'Lab', N'Active'),
    (100, N'FCAI', N'IT 461', N'Graduation Project', N'Senior', 3, N'None', N'Active');
SET IDENTITY_INSERT [Course] OFF;

-- Junior and Senior courses: one row per department in the plan (1 CS, 2 IS, 3 IT, 4 AI).
INSERT INTO [DepartmentCourse] ([DepartmentID], [CourseID]) VALUES
    (4, 29),
    (1, 29),
    (2, 29),
    (4, 30),
    (4, 31),
    (4, 32),
    (4, 33),
    (4, 34),
    (1, 34),
    (2, 34),
    (3, 34),
    (1, 35),
    (4, 36),
    (1, 36),
    (2, 36),
    (3, 36),
    (1, 37),
    (3, 37),
    (1, 38),
    (1, 39),
    (1, 40),
    (3, 40),
    (1, 41),
    (3, 42),
    (1, 43),
    (2, 43),
    (2, 44),
    (4, 45),
    (2, 45),
    (2, 46),
    (2, 47),
    (2, 48),
    (4, 49),
    (2, 49),
    (2, 50),
    (3, 51),
    (1, 52),
    (3, 52),
    (3, 53),
    (3, 54),
    (3, 55),
    (3, 56),
    (4, 57),
    (4, 58),
    (4, 59),
    (1, 59),
    (3, 59),
    (4, 60),
    (1, 60),
    (4, 61),
    (4, 62),
    (4, 63),
    (1, 63),
    (2, 63),
    (4, 64),
    (4, 65),
    (4, 66),
    (4, 67),
    (4, 68),
    (4, 69),
    (4, 70),
    (1, 71),
    (1, 72),
    (1, 73),
    (1, 74),
    (1, 75),
    (1, 76),
    (1, 77),
    (1, 78),
    (1, 79),
    (2, 80),
    (2, 81),
    (2, 82),
    (2, 83),
    (2, 84),
    (2, 85),
    (2, 86),
    (2, 87),
    (2, 88),
    (2, 89),
    (3, 90),
    (3, 91),
    (3, 92),
    (3, 93),
    (3, 94),
    (3, 95),
    (3, 96),
    (3, 97),
    (3, 98),
    (3, 99),
    (3, 100);

-- One row per prerequisite of the plan. TR 301 (72 passed hours) and the graduation
-- projects (108 passed hours) have no row: there is no column for hours.
INSERT INTO [CoursePrerequisite] ([CourseID], [PrerequisiteCourseID]) VALUES
    (13, 12),
    (14, 12),
    (16, 17),
    (17, 3),
    (18, 17),
    (19, 3),
    (20, 4),
    (21, 6),
    (24, 17),
    (25, 2),
    (26, 2),
    (27, 14),
    (28, 13),
    (29, 16),
    (30, 27),
    (31, 27),
    (32, 31),
    (33, 13),
    (33, 27),
    (34, 16),
    (35, 16),
    (36, 2),
    (37, 20),
    (38, 16),
    (39, 35),
    (40, 13),
    (41, 17),
    (42, 55),
    (42, 27),
    (44, 23),
    (44, 17),
    (45, 23),
    (46, 16),
    (47, 24),
    (48, 23),
    (49, 23),
    (49, 27),
    (50, 48),
    (51, 20),
    (52, 13),
    (53, 26),
    (54, 13),
    (56, 55),
    (57, 27),
    (58, 13),
    (60, 34),
    (61, 31),
    (61, 29),
    (62, 27),
    (62, 1),
    (63, 13),
    (63, 27),
    (64, 24),
    (64, 29),
    (65, 58),
    (66, 33),
    (67, 29),
    (68, 17),
    (70, 14),
    (70, 13),
    (71, 1),
    (72, 36),
    (73, 23),
    (74, 37),
    (75, 40),
    (75, 41),
    (76, 23),
    (76, 29),
    (77, 34),
    (77, 43),
    (79, 36),
    (80, 49),
    (81, 47),
    (82, 44),
    (83, 44),
    (84, 48),
    (85, 48),
    (86, 44),
    (87, 48),
    (88, 48),
    (90, 53),
    (91, 90),
    (92, 53),
    (93, 26),
    (94, 53),
    (95, 53),
    (96, 42),
    (97, 51),
    (98, 51),
    (99, 56);

-- Offerings. Current term (5): Draft, except 6 Submitted, 7 Approved, 8 Returned.
-- Terms 1-4: published results that hold the prerequisites the students passed.
SET IDENTITY_INSERT [CourseOffering] ON;
INSERT INTO [CourseOffering] ([OfferingID], [CourseID], [TermID], [InstructorStaffID], [LectureDay], [LectureStart], [LectureRoomCode], [ResultStatus], [SubmittedAt], [ReturnReason], [ApprovedByAdminID], [ApprovedAt], [PublishedByAdminID], [PublishedAt]) VALUES
    (1, 34, 5, 2, N'Sun', N'09:00', N'CS-204', N'Draft', NULL, NULL, NULL, NULL, NULL, NULL),
    (2, 36, 5, 2, N'Mon', N'09:00', N'CS-118', N'Draft', NULL, NULL, NULL, NULL, NULL, NULL),
    (3, 44, 5, 2, N'Tue', N'09:00', N'CS-106', N'Draft', NULL, NULL, NULL, NULL, NULL, NULL),
    (4, 23, 5, 2, N'Mon', N'12:00', N'CS-112', N'Draft', NULL, NULL, NULL, NULL, NULL, NULL),
    (5, 80, 5, 2, N'Wed', N'13:00', N'CS-204', N'Draft', NULL, NULL, NULL, NULL, NULL, NULL),
    (6, 29, 5, 5, N'Wed', N'09:00', N'CS-211', N'Submitted', N'2026-11-28T12:00:00', NULL, NULL, NULL, NULL, NULL),
    (7, 49, 5, 6, N'Thu', N'09:00', N'CS-206', N'Approved', N'2026-11-24T12:00:00', NULL, 22, N'2026-11-27T10:00:00', NULL, NULL),
    (8, 40, 5, 7, N'Sat', N'09:00', N'CS-112', N'Returned', N'2026-11-25T12:00:00', N'Please enter the oral and final marks before submitting again.', NULL, NULL, NULL, NULL),
    (9, 43, 5, 4, N'Thu', N'15:00', N'HU-031', N'Draft', NULL, NULL, NULL, NULL, NULL, NULL),
    (10, 2, 5, 3, N'Sat', N'12:00', N'CS-118', N'Draft', NULL, NULL, NULL, NULL, NULL, NULL),
    (11, 11, 5, 3, N'Sun', N'13:00', N'CS-118', N'Draft', NULL, NULL, NULL, NULL, NULL, NULL),
    (12, 17, 5, 3, N'Tue', N'13:00', N'CS-118', N'Draft', NULL, NULL, NULL, NULL, NULL, NULL),
    (13, 22, 5, 4, N'Wed', N'11:00', N'HU-031', N'Draft', NULL, NULL, NULL, NULL, NULL, NULL),
    (14, 16, 4, 3, N'Tue', N'13:00', N'CS-118', N'Published', N'2026-06-10T12:00:00', NULL, 22, N'2026-06-14T10:00:00', 22, N'2026-06-20T10:00:00'),
    (15, 13, 4, 4, N'Wed', N'11:00', N'HU-031', N'Published', N'2026-06-11T12:00:00', NULL, 22, N'2026-06-14T10:30:00', 22, N'2026-06-20T10:00:00'),
    (16, 49, 4, 2, N'Sun', N'09:00', N'CS-204', N'Published', N'2026-06-10T13:00:00', NULL, 22, N'2026-06-14T11:00:00', 22, N'2026-06-20T10:00:00'),
    (17, 3, 4, 3, N'Sat', N'12:00', N'CS-118', N'Published', N'2026-06-09T12:00:00', NULL, 22, N'2026-06-14T09:30:00', 22, N'2026-06-20T10:00:00'),
    (18, 17, 3, 3, N'Tue', N'13:00', N'CS-118', N'Published', N'2026-01-14T12:00:00', NULL, 22, N'2026-01-17T10:00:00', 22, N'2026-01-21T10:00:00'),
    (19, 23, 3, 2, N'Mon', N'12:00', N'CS-112', N'Published', N'2026-01-14T12:00:00', NULL, 22, N'2026-01-17T10:00:00', 22, N'2026-01-21T10:00:00'),
    (20, 27, 3, 4, N'Wed', N'11:00', N'HU-031', N'Published', N'2026-01-14T12:00:00', NULL, 22, N'2026-01-17T10:00:00', 22, N'2026-01-21T10:00:00'),
    (21, 3, 2, 3, N'Sat', N'12:00', N'CS-118', N'Published', N'2025-06-15T12:00:00', NULL, 22, N'2025-06-18T10:00:00', 22, N'2025-06-22T10:00:00'),
    (22, 14, 2, 4, N'Wed', N'11:00', N'HU-031', N'Published', N'2025-06-15T12:00:00', NULL, 22, N'2025-06-18T10:00:00', 22, N'2025-06-22T10:00:00'),
    (23, 12, 1, 4, N'Sun', N'09:00', N'HU-031', N'Published', N'2025-01-15T12:00:00', NULL, 22, N'2025-01-18T10:00:00', 22, N'2025-01-22T10:00:00'),
    (24, 2, 1, 3, N'Sat', N'12:00', N'CS-118', N'Published', N'2025-01-15T12:00:00', NULL, 22, N'2025-01-18T10:00:00', 22, N'2025-01-22T10:00:00');
SET IDENTITY_INSERT [CourseOffering] OFF;

-- Groups: the type follows the course (Section or Lab); lecture-only courses have none.
SET IDENTITY_INSERT [ClassGroup] ON;
INSERT INTO [ClassGroup] ([GroupID], [OfferingID], [GroupNumber], [GroupType], [TAStaffID], [Day], [StartTime], [RoomCode], [SeatCapacity]) VALUES
    (1, 1, 1, N'Section', 11, N'Tue', N'13:00', N'CS-220', 40),
    (2, 1, 2, N'Section', 11, N'Thu', N'13:00', N'CS-221', 40),
    (3, 2, 1, N'Lab', 12, N'Tue', N'13:00', N'CS-Lab 2', 30),
    (4, 2, 2, N'Lab', 12, N'Wed', N'15:00', N'CS-Lab 1', 30),
    (5, 3, 1, N'Lab', 13, N'Sat', N'13:00', N'CS-Lab 3', 30),
    (6, 3, 2, N'Lab', 13, N'Mon', N'15:00', N'CS-Lab 1', 30),
    (7, 4, 1, N'Lab', 14, N'Wed', N'09:00', N'CS-Lab 3', 30),
    (8, 4, 2, N'Lab', 14, N'Wed', N'11:00', N'CS-Lab 3', 30),
    (9, 5, 1, N'Lab', 11, N'Thu', N'10:00', N'CS-Lab 3', 30),
    (10, 6, 1, N'Lab', 12, N'Sun', N'13:00', N'CS-Lab 1', 30),
    (11, 7, 1, N'Lab', 13, N'Sun', N'13:00', N'CS-Lab 2', 30),
    (12, 8, 1, N'Lab', 12, N'Mon', N'13:00', N'CS-Lab 2', 30),
    (13, 10, 1, N'Lab', 14, N'Sun', N'09:00', N'CS-Lab 1', 30),
    (14, 12, 1, N'Lab', 14, N'Thu', N'09:00', N'CS-Lab 2', 30),
    (15, 14, 1, N'Lab', 14, N'Thu', N'09:00', N'CS-Lab 2', 30),
    (16, 16, 1, N'Lab', 11, N'Mon', N'13:00', N'CS-Lab 3', 30),
    (17, 17, 1, N'Lab', 12, N'Sun', N'13:00', N'CS-Lab 1', 30),
    (18, 15, 1, N'Section', 13, N'Thu', N'11:00', N'CS-220', 40),
    (19, 18, 1, N'Lab', 12, N'Thu', N'09:00', N'CS-Lab 2', 30),
    (20, 19, 1, N'Lab', 14, N'Wed', N'09:00', N'CS-Lab 3', 30),
    (21, 20, 1, N'Section', 13, N'Sun', N'11:00', N'CS-220', 40),
    (22, 21, 1, N'Lab', 12, N'Sun', N'13:00', N'CS-Lab 1', 30),
    (23, 22, 1, N'Section', 13, N'Sun', N'11:00', N'CS-220', 40),
    (24, 23, 1, N'Section', 13, N'Tue', N'11:00', N'CS-220', 40),
    (25, 24, 1, N'Lab', 14, N'Sun', N'09:00', N'CS-Lab 1', 30);
SET IDENTITY_INSERT [ClassGroup] OFF;

INSERT INTO [SchedulePublication] ([CollegeCode], [TermID], [Level], [Status], [PublishedAt]) VALUES
    (N'FCAI', 5, N'Freshman', N'Published', N'2026-09-20T10:00:00'),
    (N'FCAI', 5, N'Sophomore', N'Published', N'2026-09-20T10:00:00'),
    (N'FCAI', 5, N'Junior', N'Published', N'2026-09-20T10:00:00'),
    (N'FCAI', 5, N'Senior', N'UnpublishedChanges', N'2026-09-20T10:00:00');


-- ======================================================================
-- Group 4 - Registration
-- ======================================================================
INSERT INTO [RegistrationPeriod] ([CollegeCode], [TermID], [RegistrationOpens], [RegistrationCloses], [ManualOverride]) VALUES
    (N'FCAI', 4, N'2026-02-01T08:00:00', N'2026-02-26T23:59:00', N'None'),
    (N'FCAI', 5, N'2026-09-12T08:00:00', N'2026-10-08T23:59:00', N'None');

-- A saved and approved form for every student in every past term with enrollments.
SET IDENTITY_INSERT [RegistrationForm] ON;
INSERT INTO [RegistrationForm] ([FormID], [StudentID], [TermID], [SavedAt], [AdvisorStaffID], [Decision], [AdvisorNote], [DecidedAt]) VALUES
    (1, 101, 5, N'2026-10-01T11:20:00', 2, N'Approved', NULL, N'2026-10-03T10:00:00'),
    (2, 102, 5, N'2026-10-01T12:05:00', 2, N'Approved', NULL, N'2026-10-03T10:15:00'),
    (3, 103, 5, N'2026-10-02T09:40:00', 3, N'AwaitingSignature', NULL, NULL),
    (4, 104, 5, N'2026-10-02T13:10:00', 2, N'ChangesRequested', N'Please confirm your IS 311 lab group before I sign.', N'2026-10-04T09:30:00'),
    (5, 105, 5, N'2026-10-01T15:00:00', 3, N'Approved', NULL, N'2026-10-03T11:00:00'),
    (6, 106, 5, N'2026-10-02T16:30:00', 3, N'Approved', NULL, N'2026-10-03T11:10:00'),
    (7, 107, 5, N'2026-10-05T10:00:00', 3, N'AwaitingSignature', NULL, NULL),
    (8, 108, 5, N'2026-10-01T10:00:00', 2, N'Approved', NULL, N'2026-10-02T12:00:00'),
    (9, 101, 4, N'2026-02-10T10:00:00', 2, N'Approved', NULL, N'2026-02-12T10:00:00'),
    (10, 102, 4, N'2026-02-10T11:00:00', 2, N'Approved', NULL, N'2026-02-12T10:30:00'),
    (11, 103, 4, N'2026-02-10T12:00:00', 3, N'Approved', NULL, N'2026-02-12T11:00:00'),
    (12, 104, 4, N'2026-02-10T13:00:00', 2, N'Approved', NULL, N'2026-02-12T11:30:00'),
    (13, 105, 4, N'2026-02-11T10:00:00', 3, N'Approved', NULL, N'2026-02-12T12:00:00'),
    (14, 106, 4, N'2026-02-11T11:00:00', 3, N'Approved', NULL, N'2026-02-12T12:15:00'),
    (15, 108, 4, N'2026-02-11T12:00:00', 2, N'Approved', NULL, N'2026-02-12T12:30:00'),
    (16, 101, 3, N'2025-09-21T10:00:00', 2, N'Approved', NULL, N'2025-09-23T10:00:00'),
    (17, 102, 3, N'2025-09-21T10:00:00', 2, N'Approved', NULL, N'2025-09-23T10:00:00'),
    (18, 103, 3, N'2025-09-21T10:00:00', 3, N'Approved', NULL, N'2025-09-23T10:00:00'),
    (19, 104, 3, N'2025-09-21T10:00:00', 2, N'Approved', NULL, N'2025-09-23T10:00:00'),
    (20, 108, 3, N'2025-09-21T10:00:00', 2, N'Approved', NULL, N'2025-09-23T10:00:00'),
    (21, 101, 2, N'2025-02-09T10:00:00', 2, N'Approved', NULL, N'2025-02-11T10:00:00'),
    (22, 102, 2, N'2025-02-09T10:00:00', 2, N'Approved', NULL, N'2025-02-11T10:00:00'),
    (23, 103, 2, N'2025-02-09T10:00:00', 3, N'Approved', NULL, N'2025-02-11T10:00:00'),
    (24, 104, 2, N'2025-02-09T10:00:00', 2, N'Approved', NULL, N'2025-02-11T10:00:00'),
    (25, 108, 2, N'2025-02-09T10:00:00', 2, N'Approved', NULL, N'2025-02-11T10:00:00'),
    (26, 101, 1, N'2024-09-22T10:00:00', 2, N'Approved', NULL, N'2024-09-24T10:00:00'),
    (27, 102, 1, N'2024-09-22T10:00:00', 2, N'Approved', NULL, N'2024-09-24T10:00:00'),
    (28, 103, 1, N'2024-09-22T10:00:00', 3, N'Approved', NULL, N'2024-09-24T10:00:00'),
    (29, 104, 1, N'2024-09-22T10:00:00', 2, N'Approved', NULL, N'2024-09-24T10:00:00'),
    (30, 108, 1, N'2024-09-22T10:00:00', 2, N'Approved', NULL, N'2024-09-24T10:00:00');
SET IDENTITY_INSERT [RegistrationForm] OFF;

SET IDENTITY_INSERT [Enrollment] ON;
INSERT INTO [Enrollment] ([EnrollmentID], [StudentID], [OfferingID], [GroupID], [RegisteredAt], [AttendanceMark], [PracticalMark], [MidtermMark], [OralMark], [FinalMark]) VALUES
    (1, 101, 1, 1, N'2026-10-01T11:00:00', 9, 17, 25, NULL, NULL),
    (2, 101, 2, 4, N'2026-10-01T11:00:00', 10, 18, 27, NULL, NULL),
    (3, 101, 3, 5, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (4, 101, 9, NULL, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (5, 101, 6, 10, N'2026-10-01T11:00:00', 9, 18, 26, 9, 25),
    (6, 102, 1, 2, N'2026-10-01T11:00:00', 10, 19, 28, NULL, NULL),
    (7, 102, 3, 6, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (8, 102, 7, 11, N'2026-10-01T11:00:00', 10, 19, 28, 9, 27),
    (9, 102, 2, 3, N'2026-10-01T11:00:00', 9, 16, 24, NULL, NULL),
    (10, 103, 2, 3, N'2026-10-01T11:00:00', 8, 15, 21, NULL, NULL),
    (11, 103, 8, 12, N'2026-10-01T11:00:00', 8, 15, 22, NULL, NULL),
    (12, 103, 6, 10, N'2026-10-01T11:00:00', 8, 16, 23, 8, 22),
    (13, 103, 1, 2, N'2026-10-01T11:00:00', 7, 14, 19, NULL, NULL),
    (14, 104, 1, 1, N'2026-10-01T11:00:00', 6, 12, 15, NULL, NULL),
    (15, 104, 3, 5, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (16, 104, 7, 11, N'2026-10-01T11:00:00', 7, 13, 18, 6, 20),
    (17, 104, 9, NULL, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (18, 105, 4, 7, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (19, 105, 12, 14, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (20, 105, 13, NULL, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (21, 106, 4, 7, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (22, 106, 12, 14, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (23, 106, 13, NULL, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (24, 107, 10, 13, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (25, 107, 11, NULL, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (26, 108, 5, 9, N'2026-10-01T11:00:00', NULL, NULL, NULL, NULL, NULL),
    (27, 101, 14, 15, N'2026-02-10T10:00:00', 10, 18, 27, 9, 25),
    (28, 101, 15, 18, N'2026-02-10T10:00:00', 9, 17, 25, 8, 25),
    (29, 102, 14, 15, N'2026-02-10T10:00:00', 10, 19, 28, 10, 27),
    (30, 102, 15, 18, N'2026-02-10T10:00:00', 10, 18, 26, 9, 26),
    (31, 103, 14, 15, N'2026-02-10T12:00:00', 9, 16, 24, 8, 23),
    (32, 104, 14, 15, N'2026-02-10T13:00:00', 8, 14, 20, 7, 19),
    (33, 103, 15, 18, N'2026-02-10T12:00:00', 9, 15, 22, 8, 21),
    (34, 108, 16, 16, N'2026-02-11T12:00:00', 10, 18, 26, 9, 25),
    (35, 105, 17, 17, N'2026-02-11T10:00:00', 9, 17, 24, 8, 22),
    (36, 106, 17, 17, N'2026-02-11T11:00:00', 10, 18, 27, 9, 26),
    (37, 101, 18, 19, N'2025-09-20T10:00:00', 9, 17, 26, 9, 26),
    (38, 102, 18, 19, N'2025-09-20T10:00:00', 9, 19, 28, 9, 28),
    (39, 103, 18, 19, N'2025-09-20T10:00:00', 8, 16, 24, 8, 23),
    (40, 104, 18, 19, N'2025-09-20T10:00:00', 6, 13, 19, 6, 19),
    (41, 101, 19, 20, N'2025-09-20T10:00:00', 8, 17, 25, 8, 26),
    (42, 102, 19, 20, N'2025-09-20T10:00:00', 9, 18, 27, 9, 27),
    (43, 104, 19, 20, N'2025-09-20T10:00:00', 7, 14, 21, 7, 22),
    (44, 108, 19, 20, N'2025-09-20T10:00:00', 9, 18, 27, 9, 26),
    (45, 102, 20, 21, N'2025-09-20T10:00:00', 9, 17, 26, 9, 25),
    (46, 104, 20, 21, N'2025-09-20T10:00:00', 6, 13, 19, 6, 20),
    (47, 108, 20, 21, N'2025-09-20T10:00:00', 8, 17, 26, 8, 26),
    (48, 101, 21, 22, N'2025-02-08T10:00:00', 8, 16, 25, 8, 25),
    (49, 102, 21, 22, N'2025-02-08T10:00:00', 9, 18, 27, 9, 28),
    (50, 103, 21, 22, N'2025-02-08T10:00:00', 8, 16, 24, 8, 25),
    (51, 104, 21, 22, N'2025-02-08T10:00:00', 7, 14, 22, 7, 22),
    (52, 102, 22, 23, N'2025-02-08T10:00:00', 9, 18, 26, 9, 26),
    (53, 104, 22, 23, N'2025-02-08T10:00:00', 7, 13, 20, 7, 19),
    (54, 108, 22, 23, N'2025-02-08T10:00:00', 9, 17, 26, 9, 25),
    (55, 101, 23, 24, N'2024-09-21T10:00:00', 9, 18, 26, 9, 26),
    (56, 102, 23, 24, N'2024-09-21T10:00:00', 9, 18, 28, 9, 28),
    (57, 103, 23, 24, N'2024-09-21T10:00:00', 8, 16, 23, 8, 23),
    (58, 104, 23, 24, N'2024-09-21T10:00:00', 6, 13, 20, 6, 20),
    (59, 108, 23, 24, N'2024-09-21T10:00:00', 9, 18, 27, 9, 27),
    (60, 101, 24, 25, N'2024-09-21T10:00:00', 9, 17, 26, 9, 25),
    (61, 102, 24, 25, N'2024-09-21T10:00:00', 9, 18, 27, 9, 27),
    (62, 103, 24, 25, N'2024-09-21T10:00:00', 8, 16, 25, 8, 25);
SET IDENTITY_INSERT [Enrollment] OFF;

-- Enrollments 27-36 are 2025/2026 Second, 37-62 the older terms: published and all passed.
-- Every enrollment has its prerequisites passed in an earlier term (checked when this file was made).


SET IDENTITY_INSERT [Notification] ON;
INSERT INTO [Notification] ([NotificationID], [LoginID], [Title], [Body], [IsRead], [CreatedAt]) VALUES
    (1, N'ST-2021-0842', N'Registration approved', N'Your advisor approved your registration form for 2026/2027 First Term.', 1, N'2026-10-03T10:00:00'),
    (2, N'ST-2021-0842', N'Midterm schedule published', N'The midterm exam schedule is now available.', 0, N'2026-10-25T09:00:00'),
    (3, N'ST-2021-0913', N'Changes requested', N'Your advisor requested changes to your registration form.', 0, N'2026-10-04T09:30:00'),
    (4, N'INS-0048', N'Grades pending', N'12 grade entries are not yet submitted.', 0, N'2026-11-20T08:00:00');
SET IDENTITY_INSERT [Notification] OFF;

-- GradeCorrection: one correction after the past-term results were published (20 June).
SET IDENTITY_INSERT [GradeCorrection] ON;
INSERT INTO [GradeCorrection] ([CorrectionID], [EnrollmentID], [CorrectedByAdminID], [Component], [OldMark], [NewMark], [Reason], [CorrectedAt]) VALUES
    (1, 29, 22, N'Final', 25, 27, N'Exam paper re-marked: question 4 was not counted.', N'2026-06-22T11:00:00');
SET IDENTITY_INSERT [GradeCorrection] OFF;

-- PermissionChangeLog (Group 1 table; placed here because it needs the admins).
-- The permission was switched off and back on, so it ends as in the seed.
SET IDENTITY_INSERT [PermissionChangeLog] ON;
INSERT INTO [PermissionChangeLog] ([ChangeID], [PermissionKey], [ChangedByAdminID], [OldIsEnabled], [NewIsEnabled], [ChangedAt]) VALUES
    (1, N'instructor.exportRoster', 21, 1, 0, N'2026-10-20T10:00:00'),
    (2, N'instructor.exportRoster', 21, 0, 1, N'2026-10-21T09:30:00');
SET IDENTITY_INSERT [PermissionChangeLog] OFF;

UPDATE [Permission] SET [UpdatedByAdminID] = 21, [UpdatedAt] = '2026-10-21T09:30:00' WHERE [PermissionKey] = N'instructor.exportRoster';


-- ======================================================================
-- Group 5 - Teaching and exams
-- ======================================================================
SET IDENTITY_INSERT [ClassSession] ON;
INSERT INTO [ClassSession] ([SessionID], [OfferingID], [GroupID], [SessionNumber], [SessionDate]) VALUES
    (1, 1, NULL, 1, N'2026-10-04'),
    (2, 1, NULL, 2, N'2026-10-11'),
    (3, 1, NULL, 3, N'2026-10-18'),
    (4, 1, 1, 1, N'2026-10-06'),
    (5, 1, 1, 2, N'2026-10-13');
SET IDENTITY_INSERT [ClassSession] OFF;

INSERT INTO [Attendance] ([SessionID], [EnrollmentID], [Status], [RecordedByStaffID], [RecordedAt]) VALUES
    (1, 1, N'Present', 2, N'2026-10-04T12:00:00'),
    (1, 6, N'Present', 2, N'2026-10-04T12:00:00'),
    (1, 13, N'Late', 2, N'2026-10-04T12:00:00'),
    (1, 14, N'Absent', 2, N'2026-10-04T12:00:00'),
    (2, 1, N'Present', 2, N'2026-10-11T12:00:00'),
    (2, 6, N'Present', 2, N'2026-10-11T12:00:00'),
    (2, 13, N'Present', 2, N'2026-10-11T12:00:00'),
    (2, 14, N'Present', 2, N'2026-10-11T12:00:00'),
    (3, 1, N'Present', 2, N'2026-10-18T12:00:00'),
    (3, 6, N'Present', 2, N'2026-10-18T12:00:00'),
    (3, 13, N'Present', 2, N'2026-10-18T12:00:00'),
    (3, 14, N'Absent', 2, N'2026-10-18T12:00:00'),
    (4, 1, N'Present', 2, N'2026-10-06T12:00:00'),
    (4, 14, N'Absent', 2, N'2026-10-06T12:00:00'),
    (5, 1, N'Present', 2, N'2026-10-13T12:00:00'),
    (5, 14, N'Present', 2, N'2026-10-13T12:00:00');

SET IDENTITY_INSERT [Exam] ON;
INSERT INTO [Exam] ([ExamID], [OfferingID], [ExamType], [ExamDate], [StartTime], [EndTime], [RoomCode], [CommitteeName], [HeadStaffID]) VALUES
    (1, 1, N'Midterm', N'2026-11-12', N'09:00', N'11:00', N'Main Hall 2', N'Committee A', 2),
    (2, 2, N'Midterm', N'2026-11-16', N'11:00', N'13:00', N'CS-118', N'Committee B', 2),
    (3, 3, N'Midterm', N'2026-11-19', N'09:00', N'11:00', N'CS-106', N'Committee C', 2),
    (4, 1, N'Final', N'2027-01-09', N'09:00', N'12:00', N'Main Hall 2', N'Committee A', 2),
    (5, 2, N'Final', N'2027-01-12', N'11:00', N'14:00', N'CS-118', N'Committee B', 2);
SET IDENTITY_INSERT [Exam] OFF;

INSERT INTO [ExamSeat] ([ExamID], [EnrollmentID], [SeatNumber]) VALUES
    (1, 1, N'B-24'),
    (1, 6, N'B-25'),
    (1, 13, N'B-26'),
    (1, 14, N'B-27'),
    (2, 2, N'A-01'),
    (2, 9, N'A-02'),
    (2, 10, N'A-03'),
    (3, 3, N'A-12'),
    (3, 7, N'A-13'),
    (3, 15, N'A-14');

INSERT INTO [ExamPublication] ([CollegeCode], [TermID], [ExamType], [Status], [PublishedAt]) VALUES
    (N'FCAI', 5, N'Midterm', N'Published', N'2026-10-25T09:00:00'),
    (N'FCAI', 5, N'Final', N'Draft', NULL);

COMMIT TRANSACTION;
PRINT 'USMS test data inserted.';
