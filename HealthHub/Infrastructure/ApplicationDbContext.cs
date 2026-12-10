using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub;

public sealed class ApplicationDbContext : DbContext
{
    private readonly IHttpContextAccessor? _httpContextAccessor;
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options, IHttpContextAccessor? httpContextAccessor = null) : base(options)
    { _httpContextAccessor = httpContextAccessor; }

    public DbSet<UserAccount> UserAccounts => Set<UserAccount>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<Consultation> Consultations => Set<Consultation>();
    public DbSet<Prescription> Prescriptions => Set<Prescription>();
    public DbSet<PrescriptionItem> PrescriptionItems => Set<PrescriptionItem>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoiceItem> InvoiceItems => Set<InvoiceItem>();
    public DbSet<Payment> Payments => Set<Payment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<UserAccount>().HasIndex(x => x.UserName).IsUnique();
        modelBuilder.Entity<UserAccount>().HasIndex(x => x.Email).IsUnique();
        modelBuilder.Entity<Role>().HasIndex(x => x.Name).IsUnique();
        modelBuilder.Entity<UserRole>().HasKey(x => new { x.UserId, x.RoleId });
        modelBuilder.Entity<UserRole>().HasQueryFilter(x => !x.Role.IsDeleted && !x.User.IsDeleted);
        modelBuilder.Entity<Patient>().HasIndex(x => x.Mrn).IsUnique();
        modelBuilder.Entity<Patient>().HasIndex(x => new { x.Name, x.Phone });
        modelBuilder.Entity<Department>().HasIndex(x => x.Name).IsUnique();
        modelBuilder.Entity<Doctor>().Property(x => x.ConsultationFee).HasPrecision(12, 2);
        modelBuilder.Entity<Appointment>().HasIndex(x => new { x.DoctorId, x.StartsAt }).IsUnique().HasFilter("status IN (0, 1)");
        modelBuilder.Entity<Appointment>().HasOne(x => x.Consultation).WithOne(x => x.Appointment).HasForeignKey<Consultation>(x => x.AppointmentId);
        modelBuilder.Entity<Invoice>().HasIndex(x => x.InvoiceNumber).IsUnique();
        modelBuilder.Entity<Invoice>().Property(x => x.Tax).HasPrecision(12, 2);
        modelBuilder.Entity<Invoice>().Property(x => x.Discount).HasPrecision(12, 2);
        modelBuilder.Entity<Invoice>().Property(x => x.Total).HasPrecision(12, 2);
        modelBuilder.Entity<Invoice>().HasOne(x => x.Consultation).WithOne(x => x.Invoice).HasForeignKey<Invoice>(x => x.ConsultationId);
        modelBuilder.Entity<InvoiceItem>().Property(x => x.UnitPrice).HasPrecision(12, 2);
        modelBuilder.Entity<InvoiceItem>().Property(x => x.Amount).HasPrecision(12, 2);
        modelBuilder.Entity<Payment>().Property(x => x.Amount).HasPrecision(12, 2);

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
        foreach (var entry in ChangeTracker.Entries<AuditedEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAt = now;
                entry.Entity.CreatedBy ??= _httpContextAccessor?.HttpContext?.User.Identity?.Name ?? "system";
            }
            if (entry.State == EntityState.Modified) entry.Entity.UpdatedAt = now;
        }
        return base.SaveChangesAsync(cancellationToken);
    }
}
