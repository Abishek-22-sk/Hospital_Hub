using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace HealthHub.Migrations
{
    /// <inheritdoc />
    public partial class AddOutpatientWorkflowModules : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "finalized_at",
                table: "prescriptions",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<long>(
                name: "finalized_by_user_id",
                table: "prescriptions",
                type: "bigint",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "prescription_number",
                table: "prescriptions",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "status",
                table: "prescriptions",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "version",
                table: "prescriptions",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "food_instruction",
                table: "prescription_items",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "generic_name",
                table: "prescription_items",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "instructions",
                table: "prescription_items",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "quantity",
                table: "prescription_items",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "route",
                table: "prescription_items",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "strength",
                table: "prescription_items",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<long>(
                name: "user_id",
                table: "doctors",
                type: "bigint",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "dispensing_records",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    prescription_id = table.Column<long>(type: "bigint", nullable: false),
                    pharmacist_user_id = table.Column<long>(type: "bigint", nullable: false),
                    status = table.Column<int>(type: "integer", nullable: false),
                    completed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<string>(type: "text", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_dispensing_records", x => x.id);
                    table.ForeignKey(
                        name: "fk_dispensing_records_prescriptions_prescription_id",
                        column: x => x.prescription_id,
                        principalTable: "prescriptions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "laboratory_orders",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    appointment_id = table.Column<long>(type: "bigint", nullable: false),
                    ordered_by_user_id = table.Column<long>(type: "bigint", nullable: false),
                    test_name = table.Column<string>(type: "text", nullable: false),
                    instructions = table.Column<string>(type: "text", nullable: true),
                    status = table.Column<int>(type: "integer", nullable: false),
                    ordered_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<string>(type: "text", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_laboratory_orders", x => x.id);
                    table.ForeignKey(
                        name: "fk_laboratory_orders_appointments_appointment_id",
                        column: x => x.appointment_id,
                        principalTable: "appointments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "medicines",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "text", nullable: false),
                    generic_name = table.Column<string>(type: "text", nullable: false),
                    brand = table.Column<string>(type: "text", nullable: true),
                    strength = table.Column<string>(type: "text", nullable: false),
                    dosage_form = table.Column<string>(type: "text", nullable: false),
                    manufacturer = table.Column<string>(type: "text", nullable: true),
                    barcode = table.Column<string>(type: "text", nullable: true),
                    reorder_level = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<string>(type: "text", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_medicines", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "nurse_vitals",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    appointment_id = table.Column<long>(type: "bigint", nullable: false),
                    nurse_user_id = table.Column<long>(type: "bigint", nullable: false),
                    blood_pressure = table.Column<string>(type: "text", nullable: true),
                    temperature_celsius = table.Column<decimal>(type: "numeric", nullable: true),
                    pulse_bpm = table.Column<int>(type: "integer", nullable: true),
                    weight_kg = table.Column<decimal>(type: "numeric", nullable: true),
                    height_cm = table.Column<decimal>(type: "numeric", nullable: true),
                    assessment_notes = table.Column<string>(type: "text", nullable: true),
                    recorded_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<string>(type: "text", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_nurse_vitals", x => x.id);
                    table.ForeignKey(
                        name: "fk_nurse_vitals_appointments_appointment_id",
                        column: x => x.appointment_id,
                        principalTable: "appointments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "prescription_modification_requests",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    prescription_id = table.Column<long>(type: "bigint", nullable: false),
                    prescription_item_id = table.Column<long>(type: "bigint", nullable: false),
                    pharmacist_user_id = table.Column<long>(type: "bigint", nullable: false),
                    reviewed_by_user_id = table.Column<long>(type: "bigint", nullable: true),
                    reason = table.Column<string>(type: "text", nullable: false),
                    proposed_alternative = table.Column<string>(type: "text", nullable: true),
                    status = table.Column<int>(type: "integer", nullable: false),
                    review_note = table.Column<string>(type: "text", nullable: true),
                    reviewed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<string>(type: "text", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_prescription_modification_requests", x => x.id);
                    table.ForeignKey(
                        name: "fk_prescription_modification_requests_prescription_items_presc",
                        column: x => x.prescription_item_id,
                        principalTable: "prescription_items",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_prescription_modification_requests_prescriptions_prescripti",
                        column: x => x.prescription_id,
                        principalTable: "prescriptions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "prescription_versions",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    prescription_id = table.Column<long>(type: "bigint", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false),
                    snapshot_json = table.Column<string>(type: "jsonb", nullable: false),
                    changed_by = table.Column<string>(type: "text", nullable: false),
                    change_reason = table.Column<string>(type: "text", nullable: false),
                    changed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_prescription_versions", x => x.id);
                    table.ForeignKey(
                        name: "fk_prescription_versions_prescriptions_prescription_id",
                        column: x => x.prescription_id,
                        principalTable: "prescriptions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "role_permissions",
                columns: table => new
                {
                    role_id = table.Column<long>(type: "bigint", nullable: false),
                    permission = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_role_permissions", x => new { x.role_id, x.permission });
                    table.ForeignKey(
                        name: "fk_role_permissions_roles_role_id",
                        column: x => x.role_id,
                        principalTable: "roles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "pharmacy_invoices",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    invoice_number = table.Column<string>(type: "text", nullable: false),
                    dispensing_record_id = table.Column<long>(type: "bigint", nullable: false),
                    total = table.Column<decimal>(type: "numeric", nullable: false),
                    paid = table.Column<decimal>(type: "numeric", nullable: false),
                    status = table.Column<string>(type: "text", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<string>(type: "text", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_pharmacy_invoices", x => x.id);
                    table.ForeignKey(
                        name: "fk_pharmacy_invoices_dispensing_records_dispensing_record_id",
                        column: x => x.dispensing_record_id,
                        principalTable: "dispensing_records",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "laboratory_results",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    laboratory_order_id = table.Column<long>(type: "bigint", nullable: false),
                    entered_by_user_id = table.Column<long>(type: "bigint", nullable: false),
                    result_text = table.Column<string>(type: "text", nullable: false),
                    report_reference = table.Column<string>(type: "text", nullable: true),
                    completed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<string>(type: "text", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_laboratory_results", x => x.id);
                    table.ForeignKey(
                        name: "fk_laboratory_results_laboratory_orders_laboratory_order_id",
                        column: x => x.laboratory_order_id,
                        principalTable: "laboratory_orders",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "medicine_batches",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    medicine_id = table.Column<long>(type: "bigint", nullable: false),
                    batch_number = table.Column<string>(type: "text", nullable: false),
                    expiry_date = table.Column<DateOnly>(type: "date", nullable: false),
                    purchase_date = table.Column<DateOnly>(type: "date", nullable: false),
                    purchase_price = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    selling_price = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    available_quantity = table.Column<int>(type: "integer", nullable: false),
                    supplier = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<string>(type: "text", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_medicine_batches", x => x.id);
                    table.ForeignKey(
                        name: "fk_medicine_batches_medicines_medicine_id",
                        column: x => x.medicine_id,
                        principalTable: "medicines",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "dispensed_items",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    dispensing_record_id = table.Column<long>(type: "bigint", nullable: false),
                    prescription_item_id = table.Column<long>(type: "bigint", nullable: false),
                    batch_id = table.Column<long>(type: "bigint", nullable: false),
                    quantity = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<string>(type: "text", nullable: true),
                    is_deleted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_dispensed_items", x => x.id);
                    table.ForeignKey(
                        name: "fk_dispensed_items_dispensing_records_dispensing_record_id",
                        column: x => x.dispensing_record_id,
                        principalTable: "dispensing_records",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_dispensed_items_medicine_batches_batch_id",
                        column: x => x.batch_id,
                        principalTable: "medicine_batches",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "stock_movements",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    batch_id = table.Column<long>(type: "bigint", nullable: false),
                    actor_user_id = table.Column<long>(type: "bigint", nullable: false),
                    movement_type = table.Column<string>(type: "text", nullable: false),
                    quantity_delta = table.Column<int>(type: "integer", nullable: false),
                    reason = table.Column<string>(type: "text", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_stock_movements", x => x.id);
                    table.ForeignKey(
                        name: "fk_stock_movements_medicine_batches_batch_id",
                        column: x => x.batch_id,
                        principalTable: "medicine_batches",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.Sql("UPDATE prescriptions SET prescription_number = 'HH-RX-LEGACY-' || id::text, status = 1, version = 1, finalized_at = created_at WHERE prescription_number = '';");
            migrationBuilder.Sql("UPDATE prescription_items SET quantity = 1 WHERE quantity = 0;");

            migrationBuilder.CreateIndex(
                name: "ix_prescriptions_prescription_number",
                table: "prescriptions",
                column: "prescription_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_doctors_user_id",
                table: "doctors",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_dispensed_items_batch_id",
                table: "dispensed_items",
                column: "batch_id");

            migrationBuilder.CreateIndex(
                name: "ix_dispensed_items_dispensing_record_id",
                table: "dispensed_items",
                column: "dispensing_record_id");

            migrationBuilder.CreateIndex(
                name: "ix_dispensing_records_prescription_id",
                table: "dispensing_records",
                column: "prescription_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_laboratory_orders_appointment_id_status",
                table: "laboratory_orders",
                columns: new[] { "appointment_id", "status" });

            migrationBuilder.CreateIndex(
                name: "ix_laboratory_results_laboratory_order_id",
                table: "laboratory_results",
                column: "laboratory_order_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_medicine_batches_expiry_date",
                table: "medicine_batches",
                column: "expiry_date");

            migrationBuilder.CreateIndex(
                name: "ix_medicine_batches_medicine_id_batch_number",
                table: "medicine_batches",
                columns: new[] { "medicine_id", "batch_number" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_medicines_barcode",
                table: "medicines",
                column: "barcode",
                unique: true,
                filter: "barcode IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_nurse_vitals_appointment_id",
                table: "nurse_vitals",
                column: "appointment_id");

            migrationBuilder.CreateIndex(
                name: "ix_pharmacy_invoices_dispensing_record_id",
                table: "pharmacy_invoices",
                column: "dispensing_record_id");

            migrationBuilder.CreateIndex(
                name: "ix_pharmacy_invoices_invoice_number",
                table: "pharmacy_invoices",
                column: "invoice_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_prescription_modification_requests_prescription_id",
                table: "prescription_modification_requests",
                column: "prescription_id");

            migrationBuilder.CreateIndex(
                name: "ix_prescription_modification_requests_prescription_item_id",
                table: "prescription_modification_requests",
                column: "prescription_item_id");

            migrationBuilder.CreateIndex(
                name: "ix_prescription_versions_prescription_id_version",
                table: "prescription_versions",
                columns: new[] { "prescription_id", "version" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_stock_movements_batch_id_created_at",
                table: "stock_movements",
                columns: new[] { "batch_id", "created_at" });

            migrationBuilder.AddForeignKey(
                name: "fk_doctors_user_accounts_user_id",
                table: "doctors",
                column: "user_id",
                principalTable: "user_accounts",
                principalColumn: "id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_doctors_user_accounts_user_id",
                table: "doctors");

            migrationBuilder.DropTable(
                name: "dispensed_items");

            migrationBuilder.DropTable(
                name: "laboratory_results");

            migrationBuilder.DropTable(
                name: "nurse_vitals");

            migrationBuilder.DropTable(
                name: "pharmacy_invoices");

            migrationBuilder.DropTable(
                name: "prescription_modification_requests");

            migrationBuilder.DropTable(
                name: "prescription_versions");

            migrationBuilder.DropTable(
                name: "role_permissions");

            migrationBuilder.DropTable(
                name: "stock_movements");

            migrationBuilder.DropTable(
                name: "laboratory_orders");

            migrationBuilder.DropTable(
                name: "dispensing_records");

            migrationBuilder.DropTable(
                name: "medicine_batches");

            migrationBuilder.DropTable(
                name: "medicines");

            migrationBuilder.DropIndex(
                name: "ix_prescriptions_prescription_number",
                table: "prescriptions");

            migrationBuilder.DropIndex(
                name: "ix_doctors_user_id",
                table: "doctors");

            migrationBuilder.DropColumn(
                name: "finalized_at",
                table: "prescriptions");

            migrationBuilder.DropColumn(
                name: "finalized_by_user_id",
                table: "prescriptions");

            migrationBuilder.DropColumn(
                name: "prescription_number",
                table: "prescriptions");

            migrationBuilder.DropColumn(
                name: "status",
                table: "prescriptions");

            migrationBuilder.DropColumn(
                name: "version",
                table: "prescriptions");

            migrationBuilder.DropColumn(
                name: "food_instruction",
                table: "prescription_items");

            migrationBuilder.DropColumn(
                name: "generic_name",
                table: "prescription_items");

            migrationBuilder.DropColumn(
                name: "instructions",
                table: "prescription_items");

            migrationBuilder.DropColumn(
                name: "quantity",
                table: "prescription_items");

            migrationBuilder.DropColumn(
                name: "route",
                table: "prescription_items");

            migrationBuilder.DropColumn(
                name: "strength",
                table: "prescription_items");

            migrationBuilder.DropColumn(
                name: "user_id",
                table: "doctors");
        }
    }
}
