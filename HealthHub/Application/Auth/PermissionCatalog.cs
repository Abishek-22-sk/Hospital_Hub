namespace HealthHub.Application.Auth;

public static class PermissionCatalog
{
    public const string DashboardRead = "dashboard.read";
    public const string PatientsRead = "patients.read";
    public const string PatientsWrite = "patients.write";
    public const string PatientHistoryRead = "patients.history.read";
    public const string StaffDirectoryRead = "staff.directory.read";
    public const string AppointmentsRead = "appointments.read";
    public const string AppointmentsWrite = "appointments.write";
    public const string ConsultationsRead = "consultations.read";
    public const string ConsultationsWrite = "consultations.write";
    public const string VitalsWrite = "vitals.write";
    public const string PharmacyRead = "pharmacy.read";
    public const string PharmacyWrite = "pharmacy.write";
    public const string PharmacyModificationsRead = "pharmacy.modifications.read";
    public const string InventoryWrite = "inventory.write";
    public const string BillingRead = "billing.read";
    public const string BillingWrite = "billing.write";
    public const string ReportsRead = "reports.read";
    public const string StaffAdmin = "staff.admin";
    public const string HospitalSettings = "hospital.settings";
    public const string AuditRead = "audit.read";
    public const string LaboratoryRead = "laboratory.read";
    public const string LaboratoryWrite = "laboratory.write";

    public static readonly string[] All =
    [
        DashboardRead, PatientsRead, PatientsWrite, PatientHistoryRead, StaffDirectoryRead, AppointmentsRead, AppointmentsWrite,
        ConsultationsRead, ConsultationsWrite, VitalsWrite, PharmacyRead, PharmacyWrite, PharmacyModificationsRead,
        InventoryWrite, BillingRead, BillingWrite, ReportsRead, StaffAdmin,
        HospitalSettings, AuditRead, LaboratoryRead, LaboratoryWrite
    ];

    public static readonly IReadOnlyDictionary<string, string[]> Defaults = new Dictionary<string, string[]>
    {
        ["Admin"] = All,
        ["Receptionist"] = [DashboardRead, PatientsRead, PatientsWrite, StaffDirectoryRead, AppointmentsRead, AppointmentsWrite, BillingRead, BillingWrite],
        ["Doctor"] = [DashboardRead, PatientsRead, PatientHistoryRead, StaffDirectoryRead, AppointmentsRead, ConsultationsRead, ConsultationsWrite, PharmacyModificationsRead, LaboratoryRead, LaboratoryWrite],
        ["Nurse"] = [DashboardRead, PatientsRead, StaffDirectoryRead, AppointmentsRead, VitalsWrite],
        ["Pharmacist"] = [DashboardRead, PharmacyRead, PharmacyWrite, PharmacyModificationsRead, InventoryWrite],
        ["Billing"] = [DashboardRead, BillingRead, BillingWrite, ReportsRead, ConsultationsRead],
        ["Laboratory Technician"] = [DashboardRead, LaboratoryRead, LaboratoryWrite]
    };
}
