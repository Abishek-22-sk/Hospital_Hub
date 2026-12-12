using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HealthHub.Migrations
{
    /// <inheritdoc />
    public partial class AddNurseAssignmentAndSchemaAdjustments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_dispensing_records_prescription_id",
                table: "dispensing_records");

            migrationBuilder.AlterColumn<int>(
                name: "version",
                table: "prescriptions",
                type: "integer",
                nullable: false,
                defaultValue: 1,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AlterColumn<int>(
                name: "quantity",
                table: "prescription_items",
                type: "integer",
                nullable: false,
                defaultValue: 1,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AddColumn<long>(
                name: "assigned_nurse_user_id",
                table: "appointments",
                type: "bigint",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_dispensing_records_prescription_id",
                table: "dispensing_records",
                column: "prescription_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_dispensing_records_prescription_id",
                table: "dispensing_records");

            migrationBuilder.DropColumn(
                name: "assigned_nurse_user_id",
                table: "appointments");

            migrationBuilder.AlterColumn<int>(
                name: "version",
                table: "prescriptions",
                type: "integer",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer",
                oldDefaultValue: 1);

            migrationBuilder.AlterColumn<int>(
                name: "quantity",
                table: "prescription_items",
                type: "integer",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer",
                oldDefaultValue: 1);

            migrationBuilder.CreateIndex(
                name: "ix_dispensing_records_prescription_id",
                table: "dispensing_records",
                column: "prescription_id",
                unique: true);
        }
    }
}
