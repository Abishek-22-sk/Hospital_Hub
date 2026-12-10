using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HealthHub.Migrations
{
    /// <inheritdoc />
    public partial class AllowRebookingCancelledSlots : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_appointments_doctor_id_starts_at",
                table: "appointments");

            migrationBuilder.CreateIndex(
                name: "ix_appointments_doctor_id_starts_at",
                table: "appointments",
                columns: new[] { "doctor_id", "starts_at" },
                unique: true,
                filter: "status IN (0, 1)");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_appointments_doctor_id_starts_at",
                table: "appointments");

            migrationBuilder.CreateIndex(
                name: "ix_appointments_doctor_id_starts_at",
                table: "appointments",
                columns: new[] { "doctor_id", "starts_at" },
                unique: true);
        }
    }
}
