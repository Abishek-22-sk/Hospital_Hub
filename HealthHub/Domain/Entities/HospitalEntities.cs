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
}

public enum AppointmentStatus { Scheduled, CheckedIn, Completed, Cancelled, NoShow }
public sealed class Appointment : AuditedEntity
{
    public long PatientId { get; set; }
    public Patient Patient { get; set; } = null!;
    public long DoctorId { get; set; }
    public Doctor Doctor { get; set; } = null!;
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
    public ICollection<PrescriptionItem> Items { get; set; } = new List<PrescriptionItem>();
}

public sealed class PrescriptionItem : AuditedEntity
{
    public long PrescriptionId { get; set; }
    public Prescription Prescription { get; set; } = null!;
    public string Medicine { get; set; } = "";
    public string Dose { get; set; } = "";
    public string Frequency { get; set; } = "";
    public string Duration { get; set; } = "";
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
