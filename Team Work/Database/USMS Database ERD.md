فريق زمردة · جامعة الغردقة · University Student Management System

# تصميم قاعدة البيانات خطوة بخطوة

من أول ما نحدد الـ Entities لحد الـ Schema النهائية. كل خطوة مبنية على اللي قبلها، وكل قرار مكتوب سببه. الأسماء التقنية بالإنجليزي زي ما هتتكتب في SQL Server.

**27**Entity

**44**Relationship

**31**جدول في الآخر

**4**جداول جاية من علاقات M:N

1. *1*الـ Entities وسببها
2. *2*العلاقات والـ Cardinality
3. *3*رسم الـ ERD
4. *4*تحويلها لجداول
5. *5*الـ Schema

1

## الـ Entities وليه كل واحدة بقت Entity

قسمنا السيستم لـ 4 أجزاء بترتيب الشغل: الأول الهيكل والناس، بعدين المواد والتسجيل، بعدين الحضور والامتحانات والنتائج، وفي الآخر الصلاحيات.

### Aالهيكل والأشخاص

| الـ Entity | النوع | ليه بقت Entity؟ | المفتاح |
| --- | --- | --- | --- |
| `College` | Strong Entity | كيان حقيقي ليه 5 نسخ (FCAI, EDU, ALS, SCI, TH) وكل نسخة ليها بيانات خاصة بيها: الكود، الاسم، العميد، اللوجو، الحالة. وكل الأقسام والطلاب والمواد تحتها. القواعد الأكاديمية بتاعتها (30/72/108/132 و75%/65%) بقت أعمدة فيها لأنها واحدة لكل كلية. | `CollegeCode` |
| `CreditLoadRule` | Weak Entity | الكلية مش ليها حد ساعات واحد، ليها أكتر من شريحة حسب الـ GPA (أقل من 2 ← 12، من 2 لـ 2.99 ← 18، 3 فأكتر ← 21). أي صفة ليها أكتر من قيمة (Multivalued) لازم تطلع في جدول لوحدها، والشريحة مالهاش معنى من غير الكلية فهي Weak. | `CollegeCode + RuleID` |
| `Department` | Strong Entity | كل كلية فيها أقسام كتير، ولكل قسم كود واسم ورئيس قسم وحالة، والطلاب والدكاترة تابعين للقسم، والمواد بتتطرح للأقسام. البيانات الفعلية هتبقى لأقسام الحاسبات (CS, IS, IT, AI)، وكلية التربية بتظهر في الواجهة بس. | `DepartmentID` |
| `Room` | Strong Entity | عشان نكشف تعارض القاعات ونتأكد إن عدد الطلاب مش أكبر من السعة، لازم القاعة يبقى ليها كود وسعة ومبنى. لو كتبناها نص جوه المحاضرة مش هنقدر نعمل الفحص ده. | `RoomCode` |
| `Person` | Superclass | الطالب والدكتور والمعيد والأدمن كلهم ليهم نفس البيانات الشخصية (الاسم، الرقم القومي، تاريخ الميلاد، الموبايل، رقم الطوارئ). بدل ما نكررها في كل جدول، بنحطها مرة واحدة في Superclass. | `PersonID` |
| `Student` | Subclass | الطالب ليه بيانات خاصة بيه بس: الكلية، القسم، المستوى، المرشد، الحالة الأكاديمية، بيانات ولي الأمر، والمؤهل السابق. الطالب تابع لكلية من أول يوم، لكن في سنة أولى وتانية بيبقى في الـ General Division ومالوش قسم، والقسم بيتحدد من سنة تالتة (Junior). | `StudentID` |
| `Staff` | Subclass | الدكتور والمعيد ليهم نفس الصفات (الدرجة العلمية، القسم، المكتب). عشان كده بقوا Entity واحدة ونفرق بينهم بعمود StaffType بدل جدولين متكررين. | `StaffID` |
| `Admin` | Subclass + Superclass | Subclass من Person، وفي نفس الوقت Superclass لنوعين من الأدمن. فيه الحاجة المشتركة بين أي أدمن، ونوعه (AdminType) بيحدد هو أدمن جامعة ولا أدمن كلية. | `AdminID` |
| `UniversityAdmin` | Subclass | أدمن الجامعة بيدير الكليات وأدمنز الكليات والصلاحيات على مستوى الجامعة كلها، فمش مربوط بكلية معينة. علاقته الخاصة إنه هو اللي بيظبط الصلاحيات (Permission) وكل تغيير بيعمله بيتسجل في PermissionChangeLog. | `AdminID` |
| `CollegeAdmin` | Subclass | أدمن الكلية بيدير كلية واحدة بس، فهو اللي عنده CollegeCode. وهو اللي بيوافق على النتائج وينشرها وينشر الجداول ويصحح الدرجات. الكلية ممكن يتعاقب عليها أكتر من أدمن، بس واحد بس Active. | `AdminID` |
| `UserAccount` | Strong Entity | بيانات الدخول (LoginID، الإيميل، الباسورد، الدور) منفصلة عن الشخص لسببين: مش كل شخص بيدخل السيستم (المعيد مثلاً)، والباسورد بيانات أمان مكانها جدول لوحده. | `LoginID` |

### Bالمواد والجدول والتسجيل

| الـ Entity | النوع | ليه بقت Entity؟ | المفتاح |
| --- | --- | --- | --- |
| `AcademicTerm` | Strong Entity | كل حاجة في السيستم بتتكرر كل ترم: الجدول، التسجيل، الحضور، الامتحانات، النتائج. فالترم لازم يبقى Entity نربط بيها كل ده، ونعرف منها الترم الحالي. | `TermID` |
| `Course` | Strong Entity | المادة في الكتالوج: كودها واسمها وساعاتها ومستواها ونوع النشاط (Section أو Lab). دي بيانات ثابتة مش بتتغير من ترم للتاني. المادة تابعة لكلية، وكودها مش بيتكرر جوه الكلية، والأقسام اللي بتتطرحلها متسجلة في DepartmentCourse. | `CourseID` |
| `CourseOffering` | Strong Entity | نفس المادة بتتطرح كل ترم بدكتور ومعاد وقاعة مختلفين، ونتيجتها مختلفة. لو حطينا الدكتور في Course هنفقد التاريخ. وحالة النتيجة (Draft ← Submitted ← Approved ← Published) جوه نفس الجدول لأن لكل طرح نتيجة واحدة. | `OfferingID` |
| `ClassGroup` | Weak Entity | المادة بتتقسم لمجموعات سكشن أو لاب، ولكل مجموعة معيد ومعاد وقاعة وعدد أماكن. «Section 2» مالوش معنى من غير المادة في الترم ده، فهي Weak. | `OfferingID + GroupNumber` |
| `SchedulePublication` | Weak Entity | جدول المحاضرات بيتنشر لكل مستوى لوحده، وليه حالة (Draft / Published / UnpublishedChanges) ووقت النشر. مالوش وجود من غير الكلية والترم. | `CollegeCode + TermID + Level` |
| `RegistrationPeriod` | Weak Entity | كل كلية ليها ميعاد فتح وقفل التسجيل في كل ترم، وزرار الإغلاق أو الفتح اليدوي. مالهاش معنى من غير الكلية والترم. | `CollegeCode + TermID` |
| `RegistrationForm` | Strong Entity | الاستمارة ليها حياة لوحدها: الطالب بيحفظها، وبعدين المرشد يوافق ويوقّع أو يطلب تعديل بملاحظة. بنحتاج نخزن القرار والملاحظة والتاريخ. | `FormID` |
| `Enrollment` | Associative Entity | الأصل إنها علاقة M:N بين الطالب والمادة المطروحة. لكن عندها صفات كتير (تاريخ التسجيل، المجموعة، الدرجات الخمسة) وبتتربط بيها علاقات تانية (الحضور وأرقام الجلوس وتصحيح الدرجات)، فبقت Associative Entity. ده أهم جدول في السيستم. | `EnrollmentID` |

### Cالحضور والامتحانات والنتائج

| الـ Entity | النوع | ليه بقت Entity؟ | المفتاح |
| --- | --- | --- | --- |
| `ClassSession` | Weak Entity | الحضور بيتاخد لكل محاضرة أو سكشن بتاريخها، فلازم كل مقابلة تبقى صف. مالهاش وجود من غير المادة المطروحة. | `OfferingID + SessionNumber` |
| `Exam` | Weak Entity | لكل مادة امتحان Midterm وامتحان Final، كل واحد ليه تاريخ ووقت وقاعة واسم لجنة ورئيس لجنة. | `OfferingID + ExamType` |
| `ExamPublication` | Weak Entity | جدول الـ Midterm وجدول الـ Final بيتنشروا كل واحد لوحده لكل كلية في كل ترم، وليهم حالة. | `CollegeCode + TermID + ExamType` |
| `GradeScale` | Strong Entity | حدود الحروف (A ≥ 90 ... F أقل من 60) ونقط كل حرف في الـ GPA. أحسن تبقى جدول بدل ما تبقى مكتوبة في الكود، عشان لو اتغيرت متحتاجش نعدل الكود. | `Letter` |
| `GradeCorrection` | Strong Entity | أدمن الكلية ممكن يصحح درجة من الدرجات الخمسة بعد ما النتيجة تتنشر. لازم نحتفظ بالدرجة القديمة والجديدة والسبب ومين صحّح وإمتى، عشان كده بقت جدول لوحدها بدل ما نكتب فوق الدرجة في Enrollment وتضيع القديمة. | `CorrectionID` |

### Dالصلاحيات والمتابعة

| الـ Entity | النوع | ليه بقت Entity؟ | المفتاح |
| --- | --- | --- | --- |
| `Permission` | Strong Entity | كل صلاحية ليها مفتاح واسم ومجموعة وقيمة افتراضية وهل هي مقفولة (Required) وهل شغالة دلوقتي، ومين آخر أدمن جامعة غيّرها وإمتى. الصلاحيات بتتطبق على الجامعة كلها. | `PermissionKey` |
| `PermissionChangeLog` | Strong Entity | Permission بتحفظ آخر تغيير بس. السجل ده بيحفظ كل تغيير: القيمة القديمة والجديدة ومين غيّرها وإمتى. وزرار Reset to defaults بيسجل صف لكل صلاحية اتغيرت فعلاً. | `ChangeID` |
| `Notification` | Strong Entity | رسايل للمستخدم زي «النتيجة اتنشرت» أو «المرشد طلب تعديل». كل رسالة ليها عنوان ونص وحالة مقروءة أو لأ. | `NotificationID` |

«آخر نشاط» في صفحة أدمن الكلية مالوش جدول. بيتبني من 3 حاجات موجودة: `UserAccount.LastSignInAt`، والنتائج اللي وافق عليها أو نشرها (`ApprovedByAdminID` و `PublishedByAdminID` في CourseOffering)، والتصحيحات اللي عملها في GradeCorrection.

2

## العلاقات، الـ Cardinality، والـ Participation

اقري كل علاقة كجملة: الطرف الأول، الفعل، الطرف التاني. الـ Cardinality مكتوبة بنفس الترتيب: `1 : N` يعني واحد من الأول مرتبط بكتير من التاني. آخر عمود بيقول العلاقة دي هتبقى إيه في الجداول.

### Aالهيكل والأشخاص

| # | العلاقة | Cardinality | Participation | ليه كده؟ | بتتحول في الجداول لـ |
| --- | --- | --- | --- | --- | --- |
| R1 | **College** *contains* **Department** | 1 : N | College: Partial Department: Total | كل قسم تابع لكلية واحدة بس، والكلية فيها أقسام كتير. كل قسم لازم يكون ليه كلية (Total). | FK CollegeCode في Department |
| R2 | **Staff** *heads* **Department** | 1 : 1 | Staff: Partial Department: Partial | كل قسم ليه رئيس واحد بس (ممكن لسه متعينش)، والدكتور بيرأس قسم واحد بالكتير. | FK HeadStaffID في Department + UNIQUE |
| R3 | **Staff** *is dean of* **College** | 1 : 1 | Staff: Partial College: Partial | كل كلية ليها عميد واحد، والعميد بيكون عميد كلية واحدة. | FK DeanStaffID في College + UNIQUE |
| R4 | **College** *owns* **Room** | 1 : N | College: Partial Room: Partial | القاعة ممكن تبقى تبع كلية، وممكن تبقى مشتركة زي قاعات الامتحانات الكبيرة، فمش كل قاعة لازم يكون ليها كلية. | FK CollegeCode (يقبل NULL) في Room |
| R5 | **College** *sets* **CreditLoadRule** | 1 : N | College: Total CreditLoadRule: Total | الكلية ليها أكتر من شريحة لحد الساعات حسب الـ GPA، والشريحة مالهاش معنى من غير الكلية (Weak). | FK CollegeCode في CreditLoadRule |
| R6 | **Person** *has* **UserAccount** | 1 : 1 | Person: Partial UserAccount: Total | اللي بيدخل السيستم ليه حساب واحد بس. المعيد ممكن يبقى من غير حساب، فالشخص مش لازم يكون ليه حساب (Partial). | FK PersonID + UNIQUE في UserAccount |
| R7 | **Department** *enrolls* **Student** | 1 : N | Department: Partial Student: Partial | الطالب في سنة أولى وتانية بيبقى في الـ General Division ومالوش قسم (Partial). من سنة تالتة (Junior) القسم بيبقى إجباري. والقسم فيه طلاب كتير. | FK DepartmentID (يقبل NULL) في Student |
| R8 | **Department** *employs* **Staff** | 1 : N | Department: Partial Staff: Total | كل دكتور أو معيد تابع لقسم واحد، والقسم فيه موظفين كتير. | FK DepartmentID في Staff |
| R9 | **Staff** *advises* **Student** | 1 : N | Staff: Partial Student: Partial | المرشد عنده طلاب كتير، والطالب ليه مرشد واحد بالكتير. الطالب الخريج أو غير المتفعّل مالوش مرشد (Partial)، والطالب المستمر لازم يكون ليه مرشد. ومش كل دكتور لازم يكون مرشد (Partial). | FK AdvisorStaffID (يقبل NULL) في Student |
| R10 | **College** *managed by* **CollegeAdmin** | 1 : N | College: Partial CollegeAdmin: Total | أدمن الكلية بيدير كلية واحدة بس. الكلية ممكن يتعاقب عليها أكتر من أدمن مع الوقت، بس واحد بس يكون Active. أدمن الجامعة مالوش علاقة بكلية. | FK CollegeCode في CollegeAdmin + Unique index على CollegeCode لما IsActive = 1 |
| R11 | **Person** *is a (ISA)* **Student / Staff / Admin** | ISA · Disjoint | Total (كل Person لازم يبقى نوع منهم) | كل شخص في السيستم يا إما طالب، يا موظف (دكتور أو معيد)، يا أدمن، ومينفعش يبقى اتنين مع بعض (Disjoint). وكلهم بيشتركوا في البيانات الشخصية. | StudentID و StaffID و AdminID هما PK و FK على Person (نفس رقم PersonID) |
| R12 | **Admin** *is a (ISA)* **UniversityAdmin / CollegeAdmin** | ISA · Disjoint | Total (كل Admin لازم يبقى نوع منهم) | كل أدمن يا إما أدمن جامعة يا إما أدمن كلية، ومينفعش يبقى الاتنين (Disjoint). الصفات المشتركة في Admin، وكل نوع ليه علاقاته: أدمن الكلية مربوط بكلية، وأدمن الجامعة لأ. | AdminID في UniversityAdmin و CollegeAdmin هو نفسه PK و FK لـ Admin |
| R39 | **College** *enrolls* **Student** | 1 : N | College: Partial Student: Total | كل طالب تابع لكلية واحدة من أول يوم، حتى وهو في الـ General Division ومالوش قسم. وبكده نعرف كلية الطالب على طول من غير ما نعدّي على القسم. | FK CollegeCode في Student |

### Bالمواد والجدول والتسجيل

| # | العلاقة | Cardinality | Participation | ليه كده؟ | بتتحول في الجداول لـ |
| --- | --- | --- | --- | --- | --- |
| R13 | **Course** *offered to* **Department** | M : N | Course: Partial Department: Partial | المادة ممكن تبقى عامة لكل الأقسام (مالهاش صفوف)، أو لقسم واحد (صف واحد)، أو مشتركة بين كذا قسم (أكتر من صف). والقسم بيتطرحله مواد كتير. | جدول جديد DepartmentCourse |
| R14 | **Course** *requires* **Course** | M : N | Course: Partial Course: Partial | المادة ممكن يكون ليها أكتر من متطلب سابق، والمادة الواحدة ممكن تبقى متطلب لمواد كتير. | جدول جديد CoursePrerequisite |
| R15 | **Course** *offered as* **CourseOffering** | 1 : N | Course: Partial CourseOffering: Total | نفس المادة بتتطرح في ترمات كتير، وكل طرح بيخص مادة واحدة. | FK CourseID في CourseOffering |
| R16 | **AcademicTerm** *includes* **CourseOffering** | 1 : N | AcademicTerm: Partial CourseOffering: Total | الترم فيه مواد مطروحة كتير، وكل طرح في ترم واحد. والمادة متتطرحش مرتين في نفس الترم. | FK TermID في CourseOffering + UNIQUE(CourseID, TermID) |
| R17 | **Staff** *teaches* **CourseOffering** | 1 : N | Staff: Partial CourseOffering: Total | كل مادة مطروحة ليها محاضرة أسبوعية واحدة بدكتور واحد، والدكتور بيدرّس كذا مادة. | FK InstructorStaffID في CourseOffering |
| R18 | **Room** *hosts lecture* **CourseOffering** | 1 : N | Room: Partial CourseOffering: Total | المحاضرة في قاعة واحدة، والقاعة بيتعمل فيها محاضرات كتير في أوقات مختلفة. | FK LectureRoomCode في CourseOffering |
| R19 | **CourseOffering** *has* **ClassGroup** | 1 : N | CourseOffering: Partial ClassGroup: Total | المادة بتتقسم لمجموعات سكشن أو لاب، والمجموعة مالهاش معنى من غير المادة (Identifying). | FK OfferingID في ClassGroup + UNIQUE(OfferingID, GroupNumber) |
| R20 | **Staff** *assists* **ClassGroup** | 1 : N | Staff: Partial ClassGroup: Total | كل مجموعة بيدرّسها معيد واحد، والمعيد بيدرّس مجموعات كتير. | FK TAStaffID في ClassGroup |
| R21 | **Room** *hosts* **ClassGroup** | 1 : N | Room: Partial ClassGroup: Total | كل مجموعة في قاعة أو لاب واحد. | FK RoomCode في ClassGroup |
| R22 | **College + AcademicTerm** *publishes* **SchedulePublication** | 1 : N | College: Partial SchedulePublication: Total | جدول المحاضرات بيتنشر لكل مستوى في كل كلية في كل ترم. | CollegeCode + TermID + Level هما الـ PK |
| R23 | **College + AcademicTerm** *opens* **RegistrationPeriod** | 1 : N | College: Partial RegistrationPeriod: Total | كل كلية ليها فترة تسجيل واحدة في كل ترم. | CollegeCode + TermID هما الـ PK |
| R24 | **ClassGroup** *chosen in* **Enrollment** | 1 : N | ClassGroup: Partial Enrollment: Partial | الطالب بيختار مجموعة واحدة للمادة، والمجموعة فيها طلاب كتير. لو المادة مالهاش سكشن أو لاب بتفضل فاضية. | FK GroupID (يقبل NULL) في Enrollment |
| R25 | **Student + AcademicTerm** *submits* **RegistrationForm** | 1 : N | Student: Partial RegistrationForm: Total | الطالب بيحفظ استمارة تسجيل واحدة في كل ترم. | FK StudentID و TermID + UNIQUE(StudentID, TermID) |
| R26 | **Staff** *reviews* **RegistrationForm** | 1 : N | Staff: Partial RegistrationForm: Partial | المرشد بيراجع استمارات طلابه: يوافق ويوقّع أو يطلب تعديل. الاستمارة ممكن تكون لسه متراجعتش. | FK AdvisorStaffID (يقبل NULL) في RegistrationForm |
| R30 | **Student** *registers* **CourseOffering** via Enrollment | M : N | Student: Partial CourseOffering: Partial | الطالب بيسجل مواد كتير، والمادة فيها طلاب كتير. والتسجيل نفسه ليه بيانات (التاريخ، الحالة، المجموعة، الدرجات). | جدول Enrollment (Associative Entity) |
| R40 | **College** *offers* **Course** | 1 : N | College: Partial Course: Total | كل مادة تابعة لكلية واحدة، والكلية عندها مواد كتير. كود المادة مش بيتكرر جوه نفس الكلية. الأقسام اللي المادة بتتطرحلها بقت في R13. | FK CollegeCode في Course + UNIQUE(CollegeCode, Code) |

### Cالحضور والامتحانات والنتائج

| # | العلاقة | Cardinality | Participation | ليه كده؟ | بتتحول في الجداول لـ |
| --- | --- | --- | --- | --- | --- |
| R27 | **ClassSession** *attended by* **Enrollment** | M : N | ClassSession: Partial Enrollment: Partial | في كل مقابلة طلاب كتير، والطالب بيحضر مقابلات كتير، ولكل مرة حالة (Present / Late / Absent). | جدول جديد Attendance |
| R28 | **Exam** *seats* **Enrollment** | M : N | Exam: Partial Enrollment: Partial | كل طالب مسجل في المادة بياخد رقم جلوس في امتحانها، والامتحان فيه طلاب كتير. | جدول جديد ExamSeat |
| R29 | **CollegeAdmin** *approves & publishes* **CourseOffering** | 1 : N | CollegeAdmin: Partial CourseOffering: Partial | أدمن الكلية بيوافق على نتيجة المادة وينشرها، وبنسجل مين عمل كده. النتيجة ممكن تكون لسه متوافقش عليها. | FK ApprovedByAdminID و PublishedByAdminID في CourseOffering |
| R31 | **CourseOffering** *has* **ClassSession** | 1 : N | CourseOffering: Partial ClassSession: Total | كل محاضرة أو سكشن بيحصل في تاريخ معين بنسجل فيه الحضور. | FK OfferingID في ClassSession |
| R32 | **ClassGroup** *has* **ClassSession** | 1 : N | ClassGroup: Partial ClassSession: Partial | لو المقابلة سكشن أو لاب بتبقى تبع مجموعة، ولو محاضرة بتبقى من غير مجموعة. | FK GroupID (يقبل NULL) في ClassSession |
| R33 | **CourseOffering** *has* **Exam** | 1 : N | CourseOffering: Partial Exam: Total | لكل مادة امتحانين بالكتير: Midterm و Final. | FK OfferingID في Exam + UNIQUE(OfferingID, ExamType) |
| R34 | **Room** *hosts* **Exam** | 1 : N | Room: Partial Exam: Total | الامتحان في قاعة واحدة، والقاعة فيها امتحانات كتير. | FK RoomCode في Exam |
| R35 | **Staff** *heads* **Exam** | 1 : N | Staff: Partial Exam: Total | لكل امتحان رئيس لجنة واحد. | FK HeadStaffID في Exam |
| R36 | **College + AcademicTerm** *publishes* **ExamPublication** | 1 : N | College: Partial ExamPublication: Total | جدول الـ Midterm وجدول الـ Final بيتنشروا كل واحد لوحده لكل كلية في كل ترم. | CollegeCode + TermID + ExamType هما الـ PK |
| R41 | **Enrollment** *has* **GradeCorrection** | 1 : N | Enrollment: Partial GradeCorrection: Total | التصحيح بيتسجل على تسجيل الطالب في المادة. التسجيل ممكن ميكونش ليه أي تصحيح، وممكن يكون ليه أكتر من واحد، وكل تصحيح لازم يكون تبع تسجيل. | FK EnrollmentID في GradeCorrection |
| R42 | **CollegeAdmin** *makes* **GradeCorrection** | 1 : N | CollegeAdmin: Partial GradeCorrection: Total | كل تصحيح لازم نعرف مين أدمن الكلية اللي عمله، والأدمن ممكن ميعملش ولا تصحيح. | FK CorrectedByAdminID في GradeCorrection |

### Dالصلاحيات والمتابعة

| # | العلاقة | Cardinality | Participation | ليه كده؟ | بتتحول في الجداول لـ |
| --- | --- | --- | --- | --- | --- |
| R37 | **UniversityAdmin** *sets* **Permission** | 1 : N | UniversityAdmin: Partial Permission: Partial | أدمن الجامعة هو اللي بيفتح ويقفل الصلاحيات للجامعة كلها، وبنسجل آخر أدمن غيّر كل صلاحية وإمتى. الصلاحية ممكن تفضل على قيمتها الافتراضية من غير ما حد يغيرها، وأدمن الجامعة ممكن ميغيرش ولا صلاحية. | FK UpdatedByAdminID (يقبل NULL) + UpdatedAt في Permission |
| R38 | **UserAccount** *receives* **Notification** | 1 : N | UserAccount: Partial Notification: Total | المستخدم بتوصله إشعارات كتير، وكل إشعار لمستخدم واحد. | FK LoginID في Notification |
| R43 | **Permission** *has* **PermissionChangeLog** | 1 : N | Permission: Partial PermissionChangeLog: Total | كل مرة صلاحية تتغير بيتسجل صف بالقيمة القديمة والجديدة. الصلاحية اللي محدش غيّرها مالهاش صفوف. و Reset to defaults بيسجل صف لكل صلاحية اتغيرت. | FK PermissionKey في PermissionChangeLog |
| R44 | **UniversityAdmin** *makes* **PermissionChangeLog** | 1 : N | UniversityAdmin: Partial PermissionChangeLog: Total | كل تغيير لازم نعرف مين أدمن الجامعة اللي عمله وإمتى، والأدمن ممكن ميغيرش ولا صلاحية. | FK ChangedByAdminID في PermissionChangeLog |

3

## الـ ERD كامل (Chen notation)

رسمة واحدة للسيستم كله. الأرقام الحمرا على الخطوط هي الـ Cardinality، والخط المزدوج معناه Total participation. لما خطين يعدّوا على بعض من غير ما يتقابلوا، واحد فيهم بيعمل قوس صغير فوق التاني. الرسمة بتفتح على عرض الشاشة كله. استخدمي «ملء الشاشة» عشان تاخد الشاشة كلها، وكبّري بالأزرار أو بـ Ctrl + عجلة الماوس، واسحبي الرسمة بالماوس.

(الرسمة موجودة في نسخة الـ HTML: USMS Database ERD.html)

4

## تحويل الـ ERD لجداول

### Aالهيكل والأشخاص

#### College

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| CollegeCode | NVARCHAR(10) | PK | FCAI, EDU, ALS, SCI, TH |
| NameEn | NVARCHAR(150) |  |  |
| NameAr | NVARCHAR(150) |  |  |
| EstablishedYear | SMALLINT |  |  |
| DeanStaffID | INT | FKUQNULL | → Staffالعميد |
| LogoUrl | NVARCHAR(300) | NULL |  |
| PhotoUrl | NVARCHAR(300) | NULL |  |
| Status | NVARCHAR(10) |  | Active / Inactive |
| SophomoreCredits | TINYINT |  | 30 |
| JuniorCredits | TINYINT |  | 72 |
| SeniorCredits | TINYINT |  | 108 |
| GraduationCredits | TINYINT |  | 132 |
| AttendanceWarningPct | TINYINT |  | 75 |
| ExamDeprivationPct | TINYINT |  | 65 |

#### CreditLoadRule

Weak Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| RuleID | INT | PK |  |
| CollegeCode | NVARCHAR(10) | FK | → College |
| MinGPA | DECIMAL(3,2) |  |  |
| MaxGPA | DECIMAL(3,2) |  |  |
| MaxCreditHours | TINYINT |  | 12 / 18 / 21 |

#### Department

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| DepartmentID | INT | PK |  |
| CollegeCode | NVARCHAR(10) | FK | → College |
| Code | NVARCHAR(10) |  | UNIQUE مع CollegeCode |
| Name | NVARCHAR(150) |  |  |
| HeadStaffID | INT | FKUQNULL | → Staffرئيس القسم |
| Status | NVARCHAR(10) |  | Active / Inactive |

#### Room

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| RoomCode | NVARCHAR(30) | PK | CS-118, Main Hall 2 |
| Building | NVARCHAR(100) |  |  |
| Type | NVARCHAR(20) |  | Lecture hall / Classroom / Lab / Exam hall |
| Capacity | SMALLINT |  |  |
| CollegeCode | NVARCHAR(10) | FKNULL | → CollegeNULL = قاعة مشتركة |

#### Person

Superclass

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| PersonID | INT | PK |  |
| NameEn | NVARCHAR(150) |  |  |
| NameAr | NVARCHAR(150) |  |  |
| Gender | NVARCHAR(10) |  |  |
| Nationality | NVARCHAR(50) |  |  |
| NationalID | NVARCHAR(14) | UQ |  |
| DateOfBirth | DATE |  |  |
| PlaceOfBirth | NVARCHAR(100) | NULL |  |
| Mobile | NVARCHAR(20) |  | المستخدم يقدر يعدله |
| Address | NVARCHAR(250) | NULL |  |
| EmergencyName | NVARCHAR(150) | NULL |  |
| EmergencyPhone | NVARCHAR(20) | NULL |  |

#### UserAccount

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| LoginID | NVARCHAR(20) | PK | ST-… / INS-… / ADM-… |
| PersonID | INT | FKUQ | → Person |
| Email | NVARCHAR(150) | UQ | first.last@hurghada.edu |
| PasswordHash | NVARCHAR(255) |  |  |
| Role | NVARCHAR(20) |  | Student / Instructor / CollegeAdmin / UniversityAdmin |
| Status | NVARCHAR(10) |  | Active / Inactive |
| LastSignInAt | DATETIME2 | NULL |  |
| CreatedAt | DATETIME2 |  |  |

#### Student

Subclass

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| StudentID | INT | PKFK | → Personنفس رقم PersonID |
| DepartmentID | INT | FKNULL | → DepartmentNULL في Freshman و Sophomore (General Division)، إجباري من Junior |
| AdvisorStaffID | INT | FKNULL | → Staffالمرشد الأكاديمي (NULL للخريج أو غير المتفعّل) |
| CollegeCode | NVARCHAR(10) | FK | → Collegeالكلية، إجباري من أول يوم |
| Level | NVARCHAR(10) |  | Freshman / Sophomore / Junior / Senior |
| EnrollmentDate | DATE |  |  |
| AcademicStatus | NVARCHAR(15) |  | Continuing / Graduated / Suspended / Withdrawn |
| GuardianName | NVARCHAR(150) |  |  |
| GuardianOccupation | NVARCHAR(100) | NULL |  |
| GuardianMobile | NVARCHAR(20) |  |  |
| City | NVARCHAR(50) |  |  |
| HomePhone | NVARCHAR(20) | NULL |  |
| CertificateType | NVARCHAR(50) |  |  |
| SchoolName | NVARCHAR(150) |  |  |
| GraduationYear | SMALLINT |  |  |
| PreviousScore | DECIMAL(5,2) |  |  |

#### Staff

Subclass

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| StaffID | INT | PKFK | → Personنفس رقم PersonID |
| DepartmentID | INT | FK | → Department |
| StaffType | NVARCHAR(20) |  | Instructor / TeachingAssistant |
| AcademicRank | NVARCHAR(30) |  | Professor … TA |
| Specialization | NVARCHAR(100) | NULL |  |
| Office | NVARCHAR(50) | NULL |  |
| Status | NVARCHAR(10) |  | Active / Inactive |

#### Admin

Subclass + Superclass

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| AdminID | INT | PKFK | → Personنفس رقم PersonID |
| AdminType | NVARCHAR(10) |  | University / College |

#### UniversityAdmin

Subclass

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| AdminID | INT | PKFK | → Adminنفس رقم الأدمن في Admin |

#### CollegeAdmin

Subclass

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| AdminID | INT | PKFK | → Adminنفس رقم الأدمن في Admin |
| CollegeCode | NVARCHAR(10) | FK | → Collegeالكلية اللي بيديرها |
| IsActive | BIT |  | أدمن Active واحد بس لكل كلية |
| AssignedAt | DATE |  |  |

### Bالمواد والجدول والتسجيل

#### AcademicTerm

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| TermID | INT | PK |  |
| AcademicYear | NVARCHAR(9) |  | 2026/2027 |
| TermName | NVARCHAR(10) |  | First / Second / Summer · UNIQUE مع AcademicYear |
| StartDate | DATE |  |  |
| EndDate | DATE |  |  |
| IsCurrent | BIT |  | ترم واحد بس قيمته 1 |

#### Course

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| CourseID | INT | PK |  |
| CollegeCode | NVARCHAR(10) | FK | → College |
| Code | NVARCHAR(10) |  | IS 301 · UNIQUE مع CollegeCode |
| Name | NVARCHAR(150) |  |  |
| Level | NVARCHAR(10) |  |  |
| CreditHours | TINYINT |  |  |
| ActivityType | NVARCHAR(10) |  | Section / Lab / None |
| Status | NVARCHAR(10) |  | Active / Inactive |

#### CoursePrerequisite

M:N Relationship

جاي من العلاقة R14 (Course requires Course)

|  |  |  |  |
| --- | --- | --- | --- |
| CourseID | INT | PKFK | → Course |
| PrerequisiteCourseID | INT | PKFK | → Courseالمادة المطلوبة قبلها · CHECK: مش نفس CourseID |

#### DepartmentCourse

M:N Relationship

جاي من العلاقة R13 (Course offered to Department). مفيش صفوف للمادة = مادة عامة، صف واحد = قسم واحد، أكتر من صف = مادة مشتركة.

|  |  |  |  |
| --- | --- | --- | --- |
| DepartmentID | INT | PKFK | → Department |
| CourseID | INT | PKFK | → Course |

#### CourseOffering

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| OfferingID | INT | PK |  |
| CourseID | INT | FK | → Course |
| TermID | INT | FK | → AcademicTermUNIQUE مع CourseID |
| InstructorStaffID | INT | FK | → Staffالدكتور |
| LectureDay | NVARCHAR(3) |  | Sat … Thu |
| LectureStart | TIME |  | النهاية = البداية + الساعات |
| LectureRoomCode | NVARCHAR(30) | FK | → Room |
| ResultStatus | NVARCHAR(10) |  | Draft / Submitted / Approved / Returned / Published |
| SubmittedAt | DATETIME2 | NULL |  |
| ReturnReason | NVARCHAR(300) | NULL | إجباري مع Returned (CHECK) |
| ApprovedByAdminID | INT | FKNULL | → CollegeAdmin |
| ApprovedAt | DATETIME2 | NULL |  |
| PublishedByAdminID | INT | FKNULL | → CollegeAdmin |
| PublishedAt | DATETIME2 | NULL |  |

#### ClassGroup

Weak Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| GroupID | INT | PK |  |
| OfferingID | INT | FK | → CourseOffering |
| GroupNumber | TINYINT |  | UNIQUE مع OfferingID |
| GroupType | NVARCHAR(10) |  | Section / Lab |
| TAStaffID | INT | FK | → Staffالمعيد |
| Day | NVARCHAR(3) |  |  |
| StartTime | TIME |  | المدة ساعتين |
| RoomCode | NVARCHAR(30) | FK | → Room |
| SeatCapacity | SMALLINT |  |  |

#### SchedulePublication

Weak Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| CollegeCode | NVARCHAR(10) | PKFK | → College |
| TermID | INT | PKFK | → AcademicTerm |
| Level | NVARCHAR(10) | PK |  |
| Status | NVARCHAR(20) |  | Draft / Published / UnpublishedChanges |
| PublishedAt | DATETIME2 | NULL |  |

#### RegistrationPeriod

Weak Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| CollegeCode | NVARCHAR(10) | PKFK | → College |
| TermID | INT | PKFK | → AcademicTerm |
| RegistrationOpens | DATETIME2 |  |  |
| RegistrationCloses | DATETIME2 |  |  |
| ManualOverride | NVARCHAR(15) |  | None / ForcedClosed / ForcedOpen |

#### RegistrationForm

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| FormID | INT | PK |  |
| StudentID | INT | FK | → Student |
| TermID | INT | FK | → AcademicTermUNIQUE مع StudentID |
| SavedAt | DATETIME2 |  |  |
| AdvisorStaffID | INT | FKNULL | → Staffالمرشد اللي راجع |
| Decision | NVARCHAR(20) |  | AwaitingSignature / Approved / ChangesRequested |
| AdvisorNote | NVARCHAR(500) | NULL | إجباري مع ChangesRequested (CHECK) |
| DecidedAt | DATETIME2 | NULL |  |

#### Enrollment

Associative Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| EnrollmentID | INT | PK |  |
| StudentID | INT | FK | → Student |
| OfferingID | INT | FK | → CourseOfferingUNIQUE مع StudentID |
| GroupID | INT | FKNULL | → ClassGroupNULL لو المادة مالهاش سكشن/لاب |
| RegisteredAt | DATETIME2 |  |  |
| AttendanceMark | DECIMAL(4,1) | NULL | من 10 |
| PracticalMark | DECIMAL(4,1) | NULL | من 20 |
| MidtermMark | DECIMAL(4,1) | NULL | من 30 |
| OralMark | DECIMAL(4,1) | NULL | من 10 |
| FinalMark | DECIMAL(4,1) | NULL | من 30 |

### Cالحضور والامتحانات والنتائج

#### ClassSession

Weak Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| SessionID | INT | PK |  |
| OfferingID | INT | FK | → CourseOffering |
| GroupID | INT | FKNULL | → ClassGroupNULL = محاضرة |
| SessionNumber | TINYINT |  | UNIQUE مع OfferingID و GroupID |
| SessionDate | DATE |  |  |

#### Attendance

M:N Relationship

جاي من العلاقة R27 (ClassSession attended by Enrollment)

|  |  |  |  |
| --- | --- | --- | --- |
| SessionID | INT | PKFK | → ClassSession |
| EnrollmentID | INT | PKFK | → Enrollment |
| Status | NVARCHAR(10) |  | Present / Late / Absent |
| RecordedByStaffID | INT | FK | → Staffالدكتور اللي سجّل |
| RecordedAt | DATETIME2 |  |  |

#### Exam

Weak Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| ExamID | INT | PK |  |
| OfferingID | INT | FK | → CourseOffering |
| ExamType | NVARCHAR(10) |  | Midterm / Final · UNIQUE مع OfferingID |
| ExamDate | DATE |  |  |
| StartTime | TIME |  |  |
| EndTime | TIME |  |  |
| RoomCode | NVARCHAR(30) | FK | → Room |
| CommitteeName | NVARCHAR(100) |  |  |
| HeadStaffID | INT | FK | → Staffرئيس اللجنة |

#### ExamSeat

M:N Relationship

جاي من العلاقة R28 (Exam seats Enrollment)

|  |  |  |  |
| --- | --- | --- | --- |
| ExamID | INT | PKFK | → Exam |
| EnrollmentID | INT | PKFK | → Enrollment |
| SeatNumber | NVARCHAR(10) |  | UNIQUE مع ExamID |

#### ExamPublication

Weak Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| CollegeCode | NVARCHAR(10) | PKFK | → College |
| TermID | INT | PKFK | → AcademicTerm |
| ExamType | NVARCHAR(10) | PK |  |
| Status | NVARCHAR(20) |  | Draft / Published / UnpublishedChanges |
| PublishedAt | DATETIME2 | NULL |  |

#### GradeScale

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| Letter | NVARCHAR(2) | PK | A, A−, B+, B, C+, C, F |
| MinTotal | TINYINT |  | 90, 85, 80, 75, 70, 60, 0 |
| GradePoints | DECIMAL(3,2) |  | 4.00, 3.70, 3.30, 3.00, 2.30, 2.00, 0.00 |

#### GradeCorrection

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| CorrectionID | INT | PK |  |
| EnrollmentID | INT | FK | → Enrollment |
| Component | NVARCHAR(10) |  | Attendance / Practical / Midterm / Oral / Final |
| OldMark | DECIMAL(4,1) | NULL | NULL لو الدرجة كانت فاضية |
| NewMark | DECIMAL(4,1) |  |  |
| Reason | NVARCHAR(300) |  | إجباري |
| CorrectedByAdminID | INT | FK | → CollegeAdminالأدمن اللي صحّح |
| CorrectedAt | DATETIME2 |  |  |

### Dالصلاحيات والمتابعة

#### Permission

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| PermissionKey | NVARCHAR(60) | PK | student.downloadTranscript |
| Role | NVARCHAR(20) |  | Student / Instructor / CollegeAdmin |
| GroupName | NVARCHAR(30) |  |  |
| Label | NVARCHAR(100) |  |  |
| Description | NVARCHAR(300) | NULL |  |
| DefaultOn | BIT |  |  |
| IsLocked | BIT |  | Required = دايماً شغالة |
| IsEnabled | BIT |  |  |
| UpdatedByAdminID | INT | FKNULL | → UniversityAdminآخر أدمن جامعة غيّرها |
| UpdatedAt | DATETIME2 | NULL |  |

#### PermissionChangeLog

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| ChangeID | INT | PK |  |
| PermissionKey | NVARCHAR(60) | FK | → Permission |
| OldIsEnabled | BIT |  |  |
| NewIsEnabled | BIT |  |  |
| ChangedByAdminID | INT | FK | → UniversityAdminالأدمن اللي غيّر |
| ChangedAt | DATETIME2 |  | Reset to defaults = صف لكل صلاحية اتغيرت |

#### Notification

Strong Entity

جاي من الـ Entity

|  |  |  |  |
| --- | --- | --- | --- |
| NotificationID | INT | PK |  |
| LoginID | NVARCHAR(20) | FK | → UserAccount |
| Title | NVARCHAR(150) |  |  |
| Body | NVARCHAR(500) |  |  |
| IsRead | BIT |  |  |
| CreatedAt | DATETIME2 |  |  |

5

## الـ Relational Schema

كل جدول بأعمدته وأنواعها. الهيدر الأزرق جدول جاي من Entity، والدهبي جدول جاي من علاقة (M:N أو Associative). كل خط بيطلع من عمود الـ FK بالظبط ويروح للجدول اللي بيشاور عليه، والخط المتقطع معناه إن الـ FK بيقبل NULL. وقّفي الماوس على أي خط عشان تشوفي هو أنهي FK.

(الرسمة موجودة في نسخة الـ HTML: USMS Database ERD.html)

المصادر: USMS ERD Brief و UI/UX Reference (النسخة النهائية، 10 أكتوبر 2026)، وتعديلات الفريق يوم 12 أكتوبر: فصل الأدمن لأدمن جامعة وأدمن كلية بالوراثة، شيل نوع القسم وشعب التربية، شيل مراقبين الامتحانات، وشيل Add/Drop وتصحيح الدرجات وسجل الصلاحيات وسجل النشاط.  
تعديلات يوم 24 نوفمبر: الطالب بقى تابع لكلية (CollegeCode) والقسم بقى يقبل NULL في الـ General Division لحد Junior. المادة بقت تابعة للكلية (CollegeCode بدل DepartmentID) وكودها UNIQUE جوه الكلية، والأقسام اللي بتتطرحلها بقت في DepartmentCourse (R13 بقت M:N). رجّعنا تصحيح الدرجات (GradeCorrection) وسجل الصلاحيات (PermissionChangeLog) كجداول سجل. سجل النشاط لسه مالوش جدول. وترقيم العلاقات بقى نفس ترقيم الـ PDF وملف القواعد. ونقط الـ GPA اتحددت: A 4.00، A− 3.70، B+ 3.30، B 3.00، C+ 2.30، C 2.00، F 0.00. وقرارات الفريق في نفس اليوم: UNIQUE على (AcademicYear, TermName) في AcademicTerm، و UNIQUE على (OfferingID, GroupID, SessionNumber) في ClassSession، و CHECK إن المادة مش متطلب لنفسها، و CHECK إن ReturnReason إجباري مع Returned، و CHECK إن AdvisorNote إجباري مع ChangesRequested.
