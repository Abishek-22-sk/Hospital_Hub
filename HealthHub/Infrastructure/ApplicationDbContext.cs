using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub;

public sealed class ApplicationDbContext : DbContext
{
    private readonly IHttpContextAccessor? _httpContextAccessor;
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options, IHttpContextAccessor? httpContextAccessor = null) : base(options)
    { _httpContextAccessor = httpContextAccessor; }

    public DbSet<UserAccount> UserAccounts => Set<UserAccount>();
    public DbSet<UserSettings> UserSettings => Set<UserSettings>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<Consultation> Consultations => Set<Consultation>();
    public DbSet<Prescription> Prescriptions => Set<Prescription>();
    public DbSet<PrescriptionItem> PrescriptionItems => Set<PrescriptionItem>();
    public DbSet<PrescriptionVersion> PrescriptionVersions => Set<PrescriptionVersion>();
    public DbSet<PrescriptionModificationRequest> PrescriptionModificationRequests => Set<PrescriptionModificationRequest>();
    public DbSet<NurseVitals> NurseVitals => Set<NurseVitals>();
    public DbSet<Medicine> Medicines => Set<Medicine>();
    public DbSet<MedicineBatch> MedicineBatches => Set<MedicineBatch>();
    public DbSet<StockMovement> StockMovements => Set<StockMovement>();
    public DbSet<DispensingRecord> DispensingRecords => Set<DispensingRecord>();
    public DbSet<DispensedItem> DispensedItems => Set<DispensedItem>();
    public DbSet<PharmacyInvoice> PharmacyInvoices => Set<PharmacyInvoice>();
    public DbSet<PharmacyPayment> PharmacyPayments => Set<PharmacyPayment>();
    public DbSet<LaboratoryOrder> LaboratoryOrders => Set<LaboratoryOrder>();
    public DbSet<LaboratoryResult> LaboratoryResults => Set<LaboratoryResult>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoiceItem> InvoiceItems => Set<InvoiceItem>();
    public DbSet<Payment> Payments => Set<Payment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<UserAccount>().HasIndex(x => x.UserName).IsUnique();
        modelBuilder.Entity<UserAccount>().HasIndex(x => x.Email).IsUnique();
        modelBuilder.Entity<UserSettings>().HasIndex(x => x.UserId).IsUnique();
        modelBuilder.Entity<UserSettings>().HasOne(x => x.User).WithOne().HasForeignKey<UserSettings>(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        modelBuilder.Entity<UserSettings>().Property(x => x.SettingsJson).HasColumnType("jsonb");
        modelBuilder.Entity<Role>().HasIndex(x => x.Name).IsUnique();
        modelBuilder.Entity<UserRole>().HasKey(x => new { x.UserId, x.RoleId });
        modelBuilder.Entity<RolePermission>().HasKey(x => new { x.RoleId, x.Permission });
        modelBuilder.Entity<RolePermission>().HasQueryFilter(x => !x.Role.IsDeleted);
        modelBuilder.Entity<RolePermission>().HasOne(x => x.Role).WithMany(x => x.Permissions).HasForeignKey(x => x.RoleId).OnDelete(DeleteBehavior.Cascade);
        modelBuilder.Entity<UserRole>().HasQueryFilter(x => !x.Role.IsDeleted && !x.User.IsDeleted);
        modelBuilder.Entity<Patient>().HasIndex(x => x.Mrn).IsUnique();
        modelBuilder.Entity<Patient>().HasIndex(x => new { x.Name, x.Phone });
        modelBuilder.Entity<Patient>().Property(x => x.Gender).HasConversion<string>().HasMaxLength(20);
        modelBuilder.Entity<Patient>().ToTable(table => table.HasCheckConstraint(
            "ck_patients_gender", "gender IN ('Male', 'Female', 'Transgender')"));
        modelBuilder.Entity<Department>().HasIndex(x => x.Name).IsUnique();
        modelBuilder.Entity<Doctor>().Property(x => x.ConsultationFee).HasPrecision(12, 2);
        modelBuilder.Entity<Doctor>().HasIndex(x => x.UserId).IsUnique();
        modelBuilder.Entity<Doctor>().HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.SetNull);
        modelBuilder.Entity<Appointment>().HasIndex(x => new { x.DoctorId, x.StartsAt }).IsUnique().HasFilter("status IN (0, 1)");
        modelBuilder.Entity<Appointment>().HasOne(x => x.Consultation).WithOne(x => x.Appointment).HasForeignKey<Consultation>(x => x.AppointmentId);
        modelBuilder.Entity<Invoice>().HasIndex(x => x.InvoiceNumber).IsUnique();
        modelBuilder.Entity<Prescription>().HasIndex(x => x.PrescriptionNumber).IsUnique();
        modelBuilder.Entity<PrescriptionItem>().ToTable(table => table.HasCheckConstraint("ck_prescription_items_quantity", "quantity > 0"));
        modelBuilder.Entity<PrescriptionVersion>().HasIndex(x => new { x.PrescriptionId, x.Version }).IsUnique();
        modelBuilder.Entity<PrescriptionVersion>().HasQueryFilter(x => !x.Prescription.IsDeleted);
        modelBuilder.Entity<Prescription>().Property(x => x.Version).HasDefaultValue(1);
        modelBuilder.Entity<PrescriptionItem>().Property(x => x.Quantity).HasDefaultValue(1);
        modelBuilder.Entity<Medicine>().HasIndex(x => x.Barcode).IsUnique().HasFilter("barcode IS NOT NULL");
        modelBuilder.Entity<MedicineBatch>().HasIndex(x => new { x.MedicineId, x.BatchNumber }).IsUnique();
        modelBuilder.Entity<MedicineBatch>().HasIndex(x => x.ExpiryDate);
        modelBuilder.Entity<MedicineBatch>().Property(x => x.PurchasePrice).HasPrecision(12, 2);
        modelBuilder.Entity<MedicineBatch>().Property(x => x.SellingPrice).HasPrecision(12, 2);
        modelBuilder.Entity<MedicineBatch>().ToTable(table => table.HasCheckConstraint("ck_medicine_batches_available_quantity", "available_quantity >= 0"));
        modelBuilder.Entity<StockMovement>().HasIndex(x => new { x.BatchId, x.CreatedAt });
        modelBuilder.Entity<DispensingRecord>().HasIndex(x => x.PrescriptionId);
        modelBuilder.Entity<StockMovement>().HasQueryFilter(x => !x.Batch.IsDeleted);
        modelBuilder.Entity<PharmacyInvoice>().HasIndex(x => x.InvoiceNumber).IsUnique();
        modelBuilder.Entity<PharmacyInvoice>().Property(x => x.Total).HasPrecision(12, 2);
        modelBuilder.Entity<PharmacyInvoice>().Property(x => x.Paid).HasPrecision(12, 2);
        modelBuilder.Entity<PharmacyPayment>().Property(x => x.Amount).HasPrecision(12, 2);
        modelBuilder.Entity<DispensedItem>().Property(x => x.UnitPrice).HasPrecision(12, 2);
        modelBuilder.Entity<LaboratoryOrder>().HasIndex(x => new { x.AppointmentId, x.Status });
        modelBuilder.Entity<LaboratoryResult>().HasIndex(x => x.LaboratoryOrderId).IsUnique();
        modelBuilder.Entity<Invoice>().Property(x => x.Tax).HasPrecision(12, 2);
        modelBuilder.Entity<Invoice>().Property(x => x.Discount).HasPrecision(12, 2);
        modelBuilder.Entity<Invoice>().Property(x => x.Total).HasPrecision(12, 2);
        modelBuilder.Entity<Invoice>().HasOne(x => x.Consultation).WithOne(x => x.Invoice).HasForeignKey<Invoice>(x => x.ConsultationId);
        modelBuilder.Entity<InvoiceItem>().Property(x => x.UnitPrice).HasPrecision(12, 2);
        modelBuilder.Entity<InvoiceItem>().Property(x => x.Amount).HasPrecision(12, 2);
        modelBuilder.Entity<Payment>().Property(x => x.Amount).HasPrecision(12, 2);
        modelBuilder.Entity<NurseVitals>().HasOne<UserAccount>().WithMany().HasForeignKey(x => x.NurseUserId).OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<Appointment>().HasOne<UserAccount>().WithMany().HasForeignKey(x => x.AssignedNurseUserId).OnDelete(DeleteBehavior.SetNull);
        modelBuilder.Entity<Prescription>().HasOne<UserAccount>().WithMany().HasForeignKey(x => x.FinalizedByUserId).OnDelete(DeleteBehavior.SetNull);
        modelBuilder.Entity<PrescriptionModificationRequest>().HasOne<UserAccount>().WithMany().HasForeignKey(x => x.PharmacistUserId).OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<PrescriptionModificationRequest>().HasOne<UserAccount>().WithMany().HasForeignKey(x => x.ReviewedByUserId).OnDelete(DeleteBehavior.SetNull);
        modelBuilder.Entity<StockMovement>().HasOne<UserAccount>().WithMany().HasForeignKey(x => x.ActorUserId).OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<DispensingRecord>().HasOne<UserAccount>().WithMany().HasForeignKey(x => x.PharmacistUserId).OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<LaboratoryOrder>().HasOne<UserAccount>().WithMany().HasForeignKey(x => x.OrderedByUserId).OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<LaboratoryResult>().HasOne<UserAccount>().WithMany().HasForeignKey(x => x.EnteredByUserId).OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<PharmacyPayment>().HasOne<UserAccount>().WithMany().HasForeignKey(x => x.ReceivedByUserId).OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<PrescriptionVersion>().Property(x => x.SnapshotJson).HasColumnType("jsonb");

        foreach (var entityType in modelBuilder.Model.GetEntityTypes().Where(type => typeof(AuditedEntity).IsAssignableFrom(type.ClrType)))
        {
            var method = typeof(ApplicationDbContext).GetMethod(nameof(SetSoftDeleteFilter), System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static)!
                .MakeGenericMethod(entityType.ClrType);
            method.Invoke(null, new object[] { modelBuilder });
        }
    }

    private static void SetSoftDeleteFilter<TEntity>(ModelBuilder modelBuilder) where TEntity : AuditedEntity =>
        modelBuilder.Entity<TEntity>().HasQueryFilter(entity => !entity.IsDeleted);

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var tracked = ChangeTracker.Entries<AuditedEntity>().Where(entry => entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted).ToArray();
        foreach (var entry in tracked)
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAt = now;
                entry.Entity.CreatedBy ??= _httpContextAccessor?.HttpContext?.User.Identity?.Name ?? "system";
            }
            if (entry.State == EntityState.Modified) entry.Entity.UpdatedAt = now;
        }
        return SaveChangesWithAuditAsync(tracked, cancellationToken);
    }

    private async Task<int> SaveChangesWithAuditAsync(Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry<AuditedEntity>[] tracked, CancellationToken cancellationToken)
    {
        var events = tracked.Select(entry => new { Entry = entry, State = entry.State, Fields = entry.State == EntityState.Modified
            ? entry.Properties.Where(property => property.IsModified && property.Metadata.Name is not ("UpdatedAt" or "CreatedAt")).Select(property => property.Metadata.Name).ToArray()
            : Array.Empty<string>() }).ToArray();
        var result = await base.SaveChangesAsync(cancellationToken);
        var actor = _httpContextAccessor?.HttpContext?.User.Identity?.Name ?? "system";
        var auditRows = events.Select(change => new AuditLog
        {
            Actor = actor,
            Action = change.State == EntityState.Added ? "Created" : change.Entry.Entity.IsDeleted ? "Deleted" : "Updated",
            EntityName = change.Entry.Metadata.ClrType.Name,
            EntityId = change.Entry.Entity.Id,
            ChangedFieldsJson = System.Text.Json.JsonSerializer.Serialize(change.State == EntityState.Added ? new[] { "*" } : change.Fields),
            ChangedAt = DateTime.UtcNow
        }).ToArray();
        if (auditRows.Length > 0) { AuditLogs.AddRange(auditRows); await base.SaveChangesAsync(cancellationToken); }
        return result;
    }
}
