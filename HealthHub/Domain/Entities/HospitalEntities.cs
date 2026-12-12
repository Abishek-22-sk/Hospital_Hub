namespace HealthHub.Domain.Entities;

public abstract class AuditedEntity
{
    public long Id { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public string? CreatedBy { get; set; }
    public bool IsDeleted { get; set; }
}

public sealed class UserAccount : AuditedEntity
{
    public string UserName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string? DisplayName { get; set; }
    public string? AvatarDataUrl { get; set; }
    public bool IsActive { get; set; } = true;
    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenExpiresAt { get; set; }
    public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
}

public sealed class UserSettings : AuditedEntity
{
    public long UserId { get; set; }
    public UserAccount User { get; set; } = null!;
    public string SettingsJson { get; set; } = "{}";
}

public sealed class AuditLog
{
    public long Id { get; set; }
    public string Actor { get; set; } = "system";
    public string Action { get; set; } = "";
    public string EntityName { get; set; } = "";
    public long EntityId { get; set; }
    public string ChangedFieldsJson { get; set; } = "[]";
    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;
}

public sealed class Role : AuditedEntity
{
    public string Name { get; set; } = "";
    public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
    public ICollection<RolePermission> Permissions { get; set; } = new List<RolePermission>();
}

public sealed class RolePermission
{
    public long RoleId { get; set; }
    public Role Role { get; set; } = null!;
    public string Permission { get; set; } = "";
}

public sealed class UserRole
{
    public long UserId { get; set; }
    public UserAccount User { get; set; } = null!;
    public long RoleId { get; set; }
    public Role Role { get; set; } = null!;
}

public sealed class Patient : AuditedEntity
{
    public string Mrn { get; set; } = "";
    public string Name { get; set; } = "";
    public PatientGender Gender { get; set; }
    public DateOnly? DateOfBirth { get; set; }
    public string Phone { get; set; } = "";
    public string? Email { get; set; }
    public string? Address { get; set; }
    public string? BloodGroup { get; set; }
    public string? EmergencyContact { get; set; }
    public string? Allergies { get; set; }
}

public enum PatientGender { Male, Female, Transgender }

public sealed class Department : AuditedEntity
{
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public ICollection<Doctor> Doctors { get; set; } = new List<Doctor>();
}

public sealed class Doctor : AuditedEntity
{
    public string Name { get; set; } = "";
    public string Specialization { get; set; } = "";
    public string? Qualification { get; set; }
    public decimal ConsultationFee { get; set; }
    public string? Availability { get; set; }
    public long DepartmentId { get; set; }
    public Department Department { get; set; } = null!;
    public long? UserId { get; set; }
    public UserAccount? User { get; set; }
}

public enum AppointmentStatus { Scheduled, CheckedIn, Completed, Cancelled, NoShow }
public sealed class Appointment : AuditedEntity
{
    public long PatientId { get; set; }
    public Patient Patient { get; set; } = null!;
    public long DoctorId { get; set; }
    public Doctor Doctor { get; set; } = null!;
    public long? AssignedNurseUserId { get; set; }
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
    public AppointmentStatus Status { get; set; } = AppointmentStatus.Scheduled;
    public string? Reason { get; set; }
    public Consultation? Consultation { get; set; }
}

public sealed class Consultation : AuditedEntity
{
    public long AppointmentId { get; set; }
    public Appointment Appointment { get; set; } = null!;
    public string? Diagnosis { get; set; }
    public string? Notes { get; set; }
    public string? VitalsJson { get; set; }
    public ICollection<Prescription> Prescriptions { get; set; } = new List<Prescription>();
    public Invoice? Invoice { get; set; }
}

public sealed class Prescription : AuditedEntity
{
    public long ConsultationId { get; set; }
    public Consultation Consultation { get; set; } = null!;
    public string PrescriptionNumber { get; set; } = "";
    public PrescriptionStatus Status { get; set; } = PrescriptionStatus.Draft;
    public int Version { get; set; } = 1;
    public DateTime? FinalizedAt { get; set; }
    public long? FinalizedByUserId { get; set; }
    public ICollection<PrescriptionVersion> Versions { get; set; } = new List<PrescriptionVersion>();
    public ICollection<PrescriptionModificationRequest> ModificationRequests { get; set; } = new List<PrescriptionModificationRequest>();
    public ICollection<PrescriptionItem> Items { get; set; } = new List<PrescriptionItem>();
}

public enum PrescriptionStatus { Draft, Pending, Verified, PartiallyDispensed, FullyDispensed, Cancelled }
public enum PrescriptionModificationStatus { Pending, Approved, Rejected }
public sealed class PrescriptionVersion
{
    public long Id { get; set; }
    public long PrescriptionId { get; set; }
    public Prescription Prescription { get; set; } = null!;
    public int Version { get; set; }
    public string SnapshotJson { get; set; } = "{}";
    public string ChangedBy { get; set; } = "";
    public string ChangeReason { get; set; } = "";
    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;
}

public sealed class PrescriptionModificationRequest : AuditedEntity
{
    public long PrescriptionId { get; set; }
    public Prescription Prescription { get; set; } = null!;
    public long PrescriptionItemId { get; set; }
    public PrescriptionItem PrescriptionItem { get; set; } = null!;
    public long PharmacistUserId { get; set; }
    public long? ReviewedByUserId { get; set; }
    public string Reason { get; set; } = "";
    public string? ProposedAlternative { get; set; }
    public PrescriptionModificationStatus Status { get; set; } = PrescriptionModificationStatus.Pending;
    public string? ReviewNote { get; set; }
    public DateTime? ReviewedAt { get; set; }
}

public sealed class PrescriptionItem : AuditedEntity
{
    public long PrescriptionId { get; set; }
    public Prescription Prescription { get; set; } = null!;
    public string Medicine { get; set; } = "";
    public string Dose { get; set; } = "";
    public string Frequency { get; set; } = "";
    public string Duration { get; set; } = "";
    public string? GenericName { get; set; }
    public string? Strength { get; set; }
    public int Quantity { get; set; } = 1;
    public string? Route { get; set; }
    public string? FoodInstruction { get; set; }
    public string? Instructions { get; set; }
    public bool IsDiscontinued { get; set; }
}

public sealed class NurseVitals : AuditedEntity
{
    public long AppointmentId { get; set; }
    public Appointment Appointment { get; set; } = null!;
    public long NurseUserId { get; set; }
    public string? BloodPressure { get; set; }
    public decimal? TemperatureCelsius { get; set; }
    public int? PulseBpm { get; set; }
    public decimal? WeightKg { get; set; }
    public decimal? HeightCm { get; set; }
    public string? AssessmentNotes { get; set; }
    public DateTime RecordedAt { get; set; } = DateTime.UtcNow;
}

public sealed class Medicine : AuditedEntity
{
    public string Name { get; set; } = "";
    public string GenericName { get; set; } = "";
    public string? Brand { get; set; }
    public string Strength { get; set; } = "";
    public string DosageForm { get; set; } = "";
    public string? Manufacturer { get; set; }
    public string? Barcode { get; set; }
    public int ReorderLevel { get; set; }
    public ICollection<MedicineBatch> Batches { get; set; } = new List<MedicineBatch>();
}

public sealed class MedicineBatch : AuditedEntity
{
    public long MedicineId { get; set; }
    public Medicine Medicine { get; set; } = null!;
    public string BatchNumber { get; set; } = "";
    public DateOnly ExpiryDate { get; set; }
    public DateOnly PurchaseDate { get; set; }
    public decimal PurchasePrice { get; set; }
    public decimal SellingPrice { get; set; }
    public int AvailableQuantity { get; set; }
    public string? Supplier { get; set; }
}

public sealed class StockMovement
{
    public long Id { get; set; }
    public long BatchId { get; set; }
    public MedicineBatch Batch { get; set; } = null!;
    public long ActorUserId { get; set; }
    public string MovementType { get; set; } = "";
    public int QuantityDelta { get; set; }
    public string Reason { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public enum DispensingStatus { InProgress, PartiallyDispensed, FullyDispensed, Cancelled }
public sealed class DispensingRecord : AuditedEntity
{
    public long PrescriptionId { get; set; }
    public Prescription Prescription { get; set; } = null!;
    public long PharmacistUserId { get; set; }
    public DispensingStatus Status { get; set; }
    public DateTime? CompletedAt { get; set; }
    public ICollection<DispensedItem> Items { get; set; } = new List<DispensedItem>();
}

public sealed class DispensedItem : AuditedEntity
{
    public long DispensingRecordId { get; set; }
    public DispensingRecord DispensingRecord { get; set; } = null!;
    public long PrescriptionItemId { get; set; }
    public long BatchId { get; set; }
    public MedicineBatch Batch { get; set; } = null!;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
}

public sealed class PharmacyInvoice : AuditedEntity
{
    public string InvoiceNumber { get; set; } = "";
    public long DispensingRecordId { get; set; }
    public DispensingRecord DispensingRecord { get; set; } = null!;
    public decimal Total { get; set; }
    public decimal Paid { get; set; }
    public string Status { get; set; } = "Pending";
    public ICollection<PharmacyPayment> Payments { get; set; } = new List<PharmacyPayment>();
}

public sealed class PharmacyPayment : AuditedEntity
{
    public long PharmacyInvoiceId { get; set; }
    public PharmacyInvoice PharmacyInvoice { get; set; } = null!;
    public decimal Amount { get; set; }
    public PaymentMethod Method { get; set; }
    public string? Reference { get; set; }
    public long ReceivedByUserId { get; set; }
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
}

public enum LabOrderStatus { Ordered, SampleCollected, ResultEntered, Completed, Cancelled }
public sealed class LaboratoryOrder : AuditedEntity
{
    public long AppointmentId { get; set; }
    public Appointment Appointment { get; set; } = null!;
    public long OrderedByUserId { get; set; }
    public string TestName { get; set; } = "";
    public string? Instructions { get; set; }
    public LabOrderStatus Status { get; set; } = LabOrderStatus.Ordered;
    public DateTime OrderedAt { get; set; } = DateTime.UtcNow;
    public LaboratoryResult? Result { get; set; }
}

public sealed class LaboratoryResult : AuditedEntity
{
    public long LaboratoryOrderId { get; set; }
    public LaboratoryOrder LaboratoryOrder { get; set; } = null!;
    public long EnteredByUserId { get; set; }
    public string ResultText { get; set; } = "";
    public string? ReportReference { get; set; }
    public DateTime CompletedAt { get; set; } = DateTime.UtcNow;
}

public enum InvoiceStatus { Pending, Paid, PartiallyPaid }
public sealed class Invoice : AuditedEntity
{
    public long ConsultationId { get; set; }
    public Consultation Consultation { get; set; } = null!;
    public string InvoiceNumber { get; set; } = "";
    public decimal Tax { get; set; }
    public decimal Discount { get; set; }
    public decimal Total { get; set; }
    public InvoiceStatus Status { get; set; } = InvoiceStatus.Pending;
    public ICollection<InvoiceItem> Items { get; set; } = new List<InvoiceItem>();
    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
}

public sealed class InvoiceItem : AuditedEntity
{
    public long InvoiceId { get; set; }
    public Invoice Invoice { get; set; } = null!;
    public string Description { get; set; } = "";
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal Amount { get; set; }
}

public enum PaymentMethod { Cash, Card, Upi }
public sealed class Payment : AuditedEntity
{
    public long InvoiceId { get; set; }
    public Invoice Invoice { get; set; } = null!;
    public decimal Amount { get; set; }
    public PaymentMethod Method { get; set; }
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
    public string? Reference { get; set; }
}
