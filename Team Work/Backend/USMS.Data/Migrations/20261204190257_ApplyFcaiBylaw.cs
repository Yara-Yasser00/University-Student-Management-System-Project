using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace USMS.Data.Migrations
{
    /// <inheritdoc />
    public partial class ApplyFcaiBylaw : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<byte>(
                name: "ExamDeprivationPct",
                table: "College",
                type: "tinyint",
                nullable: false,
                defaultValue: (byte)75,
                oldClrType: typeof(byte),
                oldType: "tinyint",
                oldDefaultValue: (byte)65);

            migrationBuilder.AlterColumn<byte>(
                name: "AttendanceWarningPct",
                table: "College",
                type: "tinyint",
                nullable: false,
                defaultValue: (byte)80,
                oldClrType: typeof(byte),
                oldType: "tinyint",
                oldDefaultValue: (byte)75);

            migrationBuilder.UpdateData(
                table: "College",
                keyColumn: "CollegeCode",
                keyValue: "ALS",
                columns: new[] { "AttendanceWarningPct", "ExamDeprivationPct" },
                values: new object[] { (byte)80, (byte)75 });

            migrationBuilder.UpdateData(
                table: "College",
                keyColumn: "CollegeCode",
                keyValue: "EDU",
                columns: new[] { "AttendanceWarningPct", "ExamDeprivationPct" },
                values: new object[] { (byte)80, (byte)75 });

            migrationBuilder.UpdateData(
                table: "College",
                keyColumn: "CollegeCode",
                keyValue: "FCAI",
                columns: new[] { "AttendanceWarningPct", "ExamDeprivationPct" },
                values: new object[] { (byte)80, (byte)75 });

            migrationBuilder.UpdateData(
                table: "College",
                keyColumn: "CollegeCode",
                keyValue: "SCI",
                columns: new[] { "AttendanceWarningPct", "ExamDeprivationPct" },
                values: new object[] { (byte)80, (byte)75 });

            migrationBuilder.UpdateData(
                table: "College",
                keyColumn: "CollegeCode",
                keyValue: "TH",
                columns: new[] { "AttendanceWarningPct", "ExamDeprivationPct" },
                values: new object[] { (byte)80, (byte)75 });

            migrationBuilder.UpdateData(
                table: "GradeScale",
                keyColumn: "Letter",
                keyValue: "A−",
                column: "GradePoints",
                value: 3.67m);

            migrationBuilder.UpdateData(
                table: "GradeScale",
                keyColumn: "Letter",
                keyValue: "B+",
                column: "GradePoints",
                value: 3.33m);

            migrationBuilder.UpdateData(
                table: "GradeScale",
                keyColumn: "Letter",
                keyValue: "C+",
                columns: new[] { "GradePoints", "MinTotal" },
                values: new object[] { 2.33m, (byte)65 });

            migrationBuilder.InsertData(
                table: "GradeScale",
                columns: new[] { "Letter", "GradePoints", "MinTotal" },
                values: new object[,]
                {
                    { "B−", 2.67m, (byte)70 },
                    { "C−", 1.67m, (byte)56 },
                    { "D", 1.00m, (byte)50 },
                    { "D+", 1.33m, (byte)53 }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "GradeScale",
                keyColumn: "Letter",
                keyValue: "B−");

            migrationBuilder.DeleteData(
                table: "GradeScale",
                keyColumn: "Letter",
                keyValue: "C−");

            migrationBuilder.DeleteData(
                table: "GradeScale",
                keyColumn: "Letter",
                keyValue: "D");

            migrationBuilder.DeleteData(
                table: "GradeScale",
                keyColumn: "Letter",
                keyValue: "D+");

            migrationBuilder.AlterColumn<byte>(
                name: "ExamDeprivationPct",
                table: "College",
                type: "tinyint",
                nullable: false,
                defaultValue: (byte)65,
                oldClrType: typeof(byte),
                oldType: "tinyint",
                oldDefaultValue: (byte)75);

            migrationBuilder.AlterColumn<byte>(
                name: "AttendanceWarningPct",
                table: "College",
                type: "tinyint",
                nullable: false,
                defaultValue: (byte)75,
                oldClrType: typeof(byte),
                oldType: "tinyint",
                oldDefaultValue: (byte)80);

            migrationBuilder.UpdateData(
                table: "College",
                keyColumn: "CollegeCode",
                keyValue: "ALS",
                columns: new[] { "AttendanceWarningPct", "ExamDeprivationPct" },
                values: new object[] { (byte)75, (byte)65 });

            migrationBuilder.UpdateData(
                table: "College",
                keyColumn: "CollegeCode",
                keyValue: "EDU",
                columns: new[] { "AttendanceWarningPct", "ExamDeprivationPct" },
                values: new object[] { (byte)75, (byte)65 });

            migrationBuilder.UpdateData(
                table: "College",
                keyColumn: "CollegeCode",
                keyValue: "FCAI",
                columns: new[] { "AttendanceWarningPct", "ExamDeprivationPct" },
                values: new object[] { (byte)75, (byte)65 });

            migrationBuilder.UpdateData(
                table: "College",
                keyColumn: "CollegeCode",
                keyValue: "SCI",
                columns: new[] { "AttendanceWarningPct", "ExamDeprivationPct" },
                values: new object[] { (byte)75, (byte)65 });

            migrationBuilder.UpdateData(
                table: "College",
                keyColumn: "CollegeCode",
                keyValue: "TH",
                columns: new[] { "AttendanceWarningPct", "ExamDeprivationPct" },
                values: new object[] { (byte)75, (byte)65 });

            migrationBuilder.UpdateData(
                table: "GradeScale",
                keyColumn: "Letter",
                keyValue: "A−",
                column: "GradePoints",
                value: 3.70m);

            migrationBuilder.UpdateData(
                table: "GradeScale",
                keyColumn: "Letter",
                keyValue: "B+",
                column: "GradePoints",
                value: 3.30m);

            migrationBuilder.UpdateData(
                table: "GradeScale",
                keyColumn: "Letter",
                keyValue: "C+",
                columns: new[] { "GradePoints", "MinTotal" },
                values: new object[] { 2.30m, (byte)70 });
        }
    }
}
