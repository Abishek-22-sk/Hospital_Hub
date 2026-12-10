using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HealthHub.Migrations
{
    /// <inheritdoc />
    public partial class ConstrainPatientGender : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                UPDATE patients
                SET gender = CASE lower(btrim(gender))
                    WHEN 'male' THEN 'Male'
                    WHEN 'm' THEN 'Male'
                    WHEN 'female' THEN 'Female'
                    WHEN 'f' THEN 'Female'
                    WHEN 'transgender' THEN 'Transgender'
                    WHEN 'trans' THEN 'Transgender'
                    WHEN 'tg' THEN 'Transgender'
                    ELSE btrim(gender)
                END;
                """);

            migrationBuilder.AlterColumn<string>(
                name: "gender",
                table: "patients",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AddCheckConstraint(
                name: "ck_patients_gender",
                table: "patients",
                sql: "gender IN ('Male', 'Female', 'Transgender')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_patients_gender",
                table: "patients");

            migrationBuilder.AlterColumn<string>(
                name: "gender",
                table: "patients",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20);
        }
    }
}
