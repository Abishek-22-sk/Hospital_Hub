using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace HealthHub.Migrations
{
    /// <inheritdoc />
    public partial class AddPrescriptionItemDiscontinuedFlag : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_doctors_user_accounts_user_id",
                table: "doctors");

            migrationBuilder.AddColumn<bool>(
                name: "is_discontinued",
                table: "prescription_items",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AlterColumn<decimal>(
                name: "total",
                table: "pharmacy_invoices",
                type: "numeric(12,2)",
                precision: 12,
                scale: 2,
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric");

            migrationBuilder.AlterColumn<decimal>(
                name: "paid",
                table: "pharmacy_invoices",
                type: "numeric(12,2)",
                precision: 12,
                scale: 2,
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric");

            migrationBuilder.AddColumn<decimal>(
                name: "unit_price",
                table: "dispensed_items",
                type: "numeric(12,2)",
                precision: 12,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.CreateTable(
                name: "pharmacy_payments",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    pharmacy_invoice_id = table.Column<long>(type: "bigint", nullable: false),
                    amount = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    method = table.Column<int>(type: "integer", nullable: false),
                    reference = table.Column<string>(type: "text", nullable: true),
                    received_by_user_id = table.Column<long>(type: "bigint", nullable: false),
                    paid_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<string>(type: "text", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_pharmacy_payments", x => x.id);
                    table.ForeignKey(
                        name: "fk_pharmacy_payments_pharmacy_invoices_pharmacy_invoice_id",
                        column: x => x.pharmacy_invoice_id,
                        principalTable: "pharmacy_invoices",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_pharmacy_payments_user_accounts_received_by_user_id",
                        column: x => x.received_by_user_id,
                        principalTable: "user_accounts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_stock_movements_actor_user_id",
                table: "stock_movements",
                column: "actor_user_id");

            migrationBuilder.CreateIndex(
                name: "ix_prescriptions_finalized_by_user_id",
                table: "prescriptions",
                column: "finalized_by_user_id");

            migrationBuilder.CreateIndex(
                name: "ix_prescription_modification_requests_pharmacist_user_id",
                table: "prescription_modification_requests",
                column: "pharmacist_user_id");

            migrationBuilder.CreateIndex(
                name: "ix_prescription_modification_requests_reviewed_by_user_id",
                table: "prescription_modification_requests",
                column: "reviewed_by_user_id");

            migrationBuilder.AddCheckConstraint(
                name: "ck_prescription_items_quantity",
                table: "prescription_items",
                sql: "quantity > 0");

            migrationBuilder.CreateIndex(
                name: "ix_nurse_vitals_nurse_user_id",
                table: "nurse_vitals",
                column: "nurse_user_id");

            migrationBuilder.AddCheckConstraint(
                name: "ck_medicine_batches_available_quantity",
                table: "medicine_batches",
                sql: "available_quantity >= 0");

            migrationBuilder.CreateIndex(
                name: "ix_laboratory_results_entered_by_user_id",
                table: "laboratory_results",
                column: "entered_by_user_id");

            migrationBuilder.CreateIndex(
                name: "ix_laboratory_orders_ordered_by_user_id",
                table: "laboratory_orders",
                column: "ordered_by_user_id");

            migrationBuilder.CreateIndex(
                name: "ix_dispensing_records_pharmacist_user_id",
                table: "dispensing_records",
                column: "pharmacist_user_id");

            migrationBuilder.CreateIndex(
                name: "ix_appointments_assigned_nurse_user_id",
                table: "appointments",
                column: "assigned_nurse_user_id");

            migrationBuilder.CreateIndex(
                name: "ix_pharmacy_payments_pharmacy_invoice_id",
                table: "pharmacy_payments",
                column: "pharmacy_invoice_id");

            migrationBuilder.CreateIndex(
                name: "ix_pharmacy_payments_received_by_user_id",
                table: "pharmacy_payments",
                column: "received_by_user_id");

            migrationBuilder.AddForeignKey(
                name: "fk_appointments_user_accounts_assigned_nurse_user_id",
                table: "appointments",
                column: "assigned_nurse_user_id",
                principalTable: "user_accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_dispensing_records_user_accounts_pharmacist_user_id",
                table: "dispensing_records",
                column: "pharmacist_user_id",
                principalTable: "user_accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_doctors_user_accounts_user_id",
                table: "doctors",
                column: "user_id",
                principalTable: "user_accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_laboratory_orders_user_accounts_ordered_by_user_id",
                table: "laboratory_orders",
                column: "ordered_by_user_id",
                principalTable: "user_accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_laboratory_results_user_accounts_entered_by_user_id",
                table: "laboratory_results",
                column: "entered_by_user_id",
                principalTable: "user_accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_nurse_vitals_user_accounts_nurse_user_id",
                table: "nurse_vitals",
                column: "nurse_user_id",
                principalTable: "user_accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_prescription_modification_requests_user_accounts_pharmacist",
                table: "prescription_modification_requests",
                column: "pharmacist_user_id",
                principalTable: "user_accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_prescription_modification_requests_user_accounts_reviewed_b",
                table: "prescription_modification_requests",
                column: "reviewed_by_user_id",
                principalTable: "user_accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_prescriptions_user_accounts_finalized_by_user_id",
                table: "prescriptions",
                column: "finalized_by_user_id",
                principalTable: "user_accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "fk_stock_movements_user_accounts_actor_user_id",
                table: "stock_movements",
                column: "actor_user_id",
                principalTable: "user_accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_appointments_user_accounts_assigned_nurse_user_id",
                table: "appointments");

            migrationBuilder.DropForeignKey(
                name: "fk_dispensing_records_user_accounts_pharmacist_user_id",
                table: "dispensing_records");

            migrationBuilder.DropForeignKey(
                name: "fk_doctors_user_accounts_user_id",
                table: "doctors");

            migrationBuilder.DropForeignKey(
                name: "fk_laboratory_orders_user_accounts_ordered_by_user_id",
                table: "laboratory_orders");

            migrationBuilder.DropForeignKey(
                name: "fk_laboratory_results_user_accounts_entered_by_user_id",
                table: "laboratory_results");

            migrationBuilder.DropForeignKey(
                name: "fk_nurse_vitals_user_accounts_nurse_user_id",
                table: "nurse_vitals");

            migrationBuilder.DropForeignKey(
                name: "fk_prescription_modification_requests_user_accounts_pharmacist",
                table: "prescription_modification_requests");

            migrationBuilder.DropForeignKey(
                name: "fk_prescription_modification_requests_user_accounts_reviewed_b",
                table: "prescription_modification_requests");

            migrationBuilder.DropForeignKey(
                name: "fk_prescriptions_user_accounts_finalized_by_user_id",
                table: "prescriptions");

            migrationBuilder.DropForeignKey(
                name: "fk_stock_movements_user_accounts_actor_user_id",
                table: "stock_movements");

            migrationBuilder.DropTable(
                name: "pharmacy_payments");

            migrationBuilder.DropIndex(
                name: "ix_stock_movements_actor_user_id",
                table: "stock_movements");

            migrationBuilder.DropIndex(
                name: "ix_prescriptions_finalized_by_user_id",
                table: "prescriptions");

            migrationBuilder.DropIndex(
                name: "ix_prescription_modification_requests_pharmacist_user_id",
                table: "prescription_modification_requests");

            migrationBuilder.DropIndex(
                name: "ix_prescription_modification_requests_reviewed_by_user_id",
                table: "prescription_modification_requests");

            migrationBuilder.DropCheckConstraint(
                name: "ck_prescription_items_quantity",
                table: "prescription_items");

            migrationBuilder.DropIndex(
                name: "ix_nurse_vitals_nurse_user_id",
                table: "nurse_vitals");

            migrationBuilder.DropCheckConstraint(
                name: "ck_medicine_batches_available_quantity",
                table: "medicine_batches");

            migrationBuilder.DropIndex(
                name: "ix_laboratory_results_entered_by_user_id",
                table: "laboratory_results");

            migrationBuilder.DropIndex(
                name: "ix_laboratory_orders_ordered_by_user_id",
                table: "laboratory_orders");

            migrationBuilder.DropIndex(
                name: "ix_dispensing_records_pharmacist_user_id",
                table: "dispensing_records");

            migrationBuilder.DropIndex(
                name: "ix_appointments_assigned_nurse_user_id",
                table: "appointments");

            migrationBuilder.DropColumn(
                name: "is_discontinued",
                table: "prescription_items");

            migrationBuilder.DropColumn(
                name: "unit_price",
                table: "dispensed_items");

            migrationBuilder.AlterColumn<decimal>(
                name: "total",
                table: "pharmacy_invoices",
                type: "numeric",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric(12,2)",
                oldPrecision: 12,
                oldScale: 2);

            migrationBuilder.AlterColumn<decimal>(
                name: "paid",
                table: "pharmacy_invoices",
                type: "numeric",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric(12,2)",
                oldPrecision: 12,
                oldScale: 2);

            migrationBuilder.AddForeignKey(
                name: "fk_doctors_user_accounts_user_id",
                table: "doctors",
                column: "user_id",
                principalTable: "user_accounts",
                principalColumn: "id");
        }
    }
}
