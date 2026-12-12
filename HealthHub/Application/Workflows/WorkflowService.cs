using System.Data;
using System.Security.Claims;
using System.Text.Json;
using HealthHub.Domain.Entities;
using HealthHub.Application.Appointments;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Application.Workflows;

public sealed class WorkflowService
{
    private readonly ApplicationDbContext _db;
    public WorkflowService(ApplicationDbContext db) => _db = db;

    public async Task<NurseVitals?> RecordVitalsAsync(NurseVitalsInput input, long actorId, bool isAdmin, CancellationToken ct)
    {
        if (!await _db.Appointments.AnyAsync(x => x.Id == input.AppointmentId && x.Status != AppointmentStatus.Cancelled && x.Status != AppointmentStatus.NoShow
            && (isAdmin || x.AssignedNurseUserId == actorId), ct)) return null;
        var vitals = new NurseVitals { AppointmentId = input.AppointmentId, NurseUserId = actorId, BloodPressure = input.BloodPressure?.Trim(),
            TemperatureCelsius = input.TemperatureCelsius, PulseBpm = input.PulseBpm, WeightKg = input.WeightKg, HeightCm = input.HeightCm,
            AssessmentNotes = input.AssessmentNotes?.Trim() };
        _db.NurseVitals.Add(vitals); await _db.SaveChangesAsync(ct); return vitals;
    }

    public async Task<IReadOnlyCollection<NurseVitalsDto>> VitalsForPatientAsync(long patientId, CancellationToken ct) =>
        await _db.NurseVitals.AsNoTracking().Where(x => x.Appointment.PatientId == patientId).OrderByDescending(x => x.RecordedAt)
            .Select(x => new NurseVitalsDto(x.RecordedAt, x.BloodPressure, x.TemperatureCelsius, x.PulseBpm, x.WeightKg, x.HeightCm,
                x.AssessmentNotes, _db.UserAccounts.Where(user => user.Id == x.NurseUserId).Select(user => user.DisplayName ?? user.UserName).FirstOrDefault() ?? "Staff"))
            .ToArrayAsync(ct);

    public async Task<IReadOnlyCollection<AppointmentDto>> NursingAppointmentsAsync(long nurseUserId, bool isAdmin, CancellationToken ct)
    {
        var query = _db.Appointments.AsNoTracking().Include(x => x.Patient).Include(x => x.Doctor).AsQueryable();
        if (!isAdmin) query = query.Where(x => x.AssignedNurseUserId == nurseUserId);
        var rows = await query.Where(x => x.Status != AppointmentStatus.Cancelled && x.Status != AppointmentStatus.NoShow)
            .OrderBy(x => x.StartsAt).ToArrayAsync(ct);
        return rows.Select(x => new AppointmentDto(x.Id, x.PatientId, x.Patient.Name, x.DoctorId, x.Doctor.Name, x.StartsAt, x.EndsAt, x.Status, x.Reason, x.AssignedNurseUserId)).ToArray();
    }

    public async Task<LaboratoryOrder?> CreateLabOrderAsync(LabOrderInput input, long actorId, bool isAdmin, CancellationToken ct)
    {
        if (!await _db.Appointments.AnyAsync(x => x.Id == input.AppointmentId && x.Status != AppointmentStatus.Cancelled && x.Status != AppointmentStatus.NoShow
            && (isAdmin || x.Doctor.UserId == actorId), ct)) return null;
        var order = new LaboratoryOrder { AppointmentId = input.AppointmentId, OrderedByUserId = actorId, TestName = input.TestName.Trim(), Instructions = input.Instructions?.Trim() };
        _db.LaboratoryOrders.Add(order); await _db.SaveChangesAsync(ct); return order;
    }

    public async Task<IReadOnlyCollection<object>> LabOrdersAsync(CancellationToken ct) => await _db.LaboratoryOrders.AsNoTracking()
        .Include(x => x.Appointment).ThenInclude(x => x.Patient).Include(x => x.Appointment).ThenInclude(x => x.Doctor).Include(x => x.Result)
        .OrderByDescending(x => x.OrderedAt).Select(x => (object)new { x.Id, x.TestName, x.Instructions, Status = x.Status.ToString(), x.OrderedAt,
            AppointmentId = x.AppointmentId, PatientName = x.Appointment.Patient.Name, PatientMrn = x.Appointment.Patient.Mrn,
            DoctorName = x.Appointment.Doctor.Name, Result = x.Result == null ? null : new { x.Result.ResultText, x.Result.ReportReference, x.Result.CompletedAt } })
        .ToArrayAsync(ct);

    public async Task<(LaboratoryResult? Result, string? Error)> SaveLabResultAsync(long orderId, LabResultInput input, long actorId, CancellationToken ct)
    {
        var order = await _db.LaboratoryOrders.Include(x => x.Result).SingleOrDefaultAsync(x => x.Id == orderId, ct);
        if (order is null) return (null, "Laboratory order was not found.");
        if (order.Status is LabOrderStatus.Completed or LabOrderStatus.Cancelled) return (null, "This laboratory order is already closed.");
        if (order.Status != LabOrderStatus.SampleCollected) return (null, "Mark the sample collected before entering a result.");
        var result = order.Result ?? new LaboratoryResult { LaboratoryOrderId = orderId, EnteredByUserId = actorId };
        result.ResultText = input.ResultText.Trim(); result.ReportReference = input.ReportReference?.Trim(); result.CompletedAt = DateTime.UtcNow;
        if (order.Result is null) _db.LaboratoryResults.Add(result);
        order.Status = LabOrderStatus.Completed;
        await _db.SaveChangesAsync(ct); return (result, null);
    }

    public async Task<bool> CollectSampleAsync(long orderId, CancellationToken ct)
    {
        var order = await _db.LaboratoryOrders.SingleOrDefaultAsync(x => x.Id == orderId, ct);
        if (order is null || order.Status != LabOrderStatus.Ordered) return false;
        order.Status = LabOrderStatus.SampleCollected; await _db.SaveChangesAsync(ct); return true;
    }

    public async Task<IReadOnlyCollection<PrescriptionQueueItem>> PrescriptionQueueAsync(bool includeClosed, CancellationToken ct)
    {
        var query = _db.Prescriptions.AsNoTracking().Where(x => x.FinalizedAt != null);
        if (!includeClosed) query = query.Where(x => x.Status == PrescriptionStatus.Pending || x.Status == PrescriptionStatus.Verified || x.Status == PrescriptionStatus.PartiallyDispensed);
        var rows = await query.Include(x => x.Consultation).ThenInclude(x => x.Appointment).ThenInclude(x => x.Patient)
            .Include(x => x.Consultation).ThenInclude(x => x.Appointment).ThenInclude(x => x.Doctor).ThenInclude(x => x.Department)
            .Include(x => x.Items).OrderBy(x => x.FinalizedAt).ToListAsync(ct);
        var ids = rows.SelectMany(x => x.Items).Select(x => x.Id).ToArray();
        var dispensed = await _db.DispensedItems.Where(x => ids.Contains(x.PrescriptionItemId)).GroupBy(x => x.PrescriptionItemId)
            .Select(group => new { ItemId = group.Key, Quantity = group.Sum(x => x.Quantity) }).ToDictionaryAsync(x => x.ItemId, x => x.Quantity, ct);
        return rows.Select(row => new PrescriptionQueueItem(row.Id, row.PrescriptionNumber, row.Status.ToString(), row.Version, row.FinalizedAt,
            row.Consultation.Appointment.PatientId, row.Consultation.Appointment.Patient.Name, row.Consultation.Appointment.Patient.Mrn,
            row.Consultation.Appointment.Doctor.Name, row.Consultation.Appointment.Doctor.Department.Name, row.Consultation.Appointment.StartsAt,
            row.Items.Where(item => !item.IsDiscontinued).Select(item => new PrescriptionQueueLine(item.Id, item.Medicine, item.GenericName, item.Strength, item.Dose, item.Frequency,
                item.Duration, item.Quantity, item.Route, item.FoodInstruction, item.Instructions, dispensed.GetValueOrDefault(item.Id))).ToArray())).ToArray();
    }

    public async Task<(bool Success, string? Error)> VerifyPrescriptionAsync(long id, CancellationToken ct)
    {
        var row = await _db.Prescriptions.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (row is null) return (false, "Prescription was not found.");
        if (row.Status != PrescriptionStatus.Pending || row.FinalizedAt is null) return (false, "Only a finalized pending prescription can be verified.");
        row.Status = PrescriptionStatus.Verified; await _db.SaveChangesAsync(ct); return (true, null);
    }

    public async Task<IReadOnlyCollection<MedicineStockItem>> MedicineStockAsync(string? search, CancellationToken ct)
    {
        var query = _db.Medicines.AsNoTracking().Include(x => x.Batches).AsQueryable();
        if (!string.IsNullOrWhiteSpace(search)) query = query.Where(x => x.Name.Contains(search) || x.GenericName.Contains(search) || (x.Barcode != null && x.Barcode == search));
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var rows = await query.OrderBy(x => x.Name).ToListAsync(ct);
        return rows.Select(row => new MedicineStockItem(row.Id, row.Name, row.GenericName, row.Brand, row.Strength, row.DosageForm,
            row.ReorderLevel, row.Batches.Where(batch => batch.ExpiryDate >= today).Sum(batch => batch.AvailableQuantity),
            row.Batches.OrderBy(batch => batch.ExpiryDate).Select(batch => new MedicineBatchStock(batch.Id, batch.BatchNumber, batch.ExpiryDate,
                batch.SellingPrice, batch.AvailableQuantity, batch.Supplier, batch.ExpiryDate < today)).ToArray())).ToArray();
    }

    public async Task<Medicine> CreateMedicineAsync(MedicineInput input, CancellationToken ct)
    {
        var row = new Medicine { Name = input.Name.Trim(), GenericName = input.GenericName.Trim(), Brand = input.Brand?.Trim(), Strength = input.Strength.Trim(),
            DosageForm = input.DosageForm.Trim(), Manufacturer = input.Manufacturer?.Trim(), Barcode = input.Barcode?.Trim(), ReorderLevel = input.ReorderLevel };
        _db.Medicines.Add(row); await _db.SaveChangesAsync(ct); return row;
    }

    public async Task<(MedicineBatch? Batch, string? Error)> ReceiveBatchAsync(long medicineId, MedicineBatchInput input, long actorId, CancellationToken ct)
    {
        if (!await _db.Medicines.AnyAsync(x => x.Id == medicineId, ct)) return (null, "Medicine was not found.");
        if (input.ExpiryDate < DateOnly.FromDateTime(DateTime.UtcNow)) return (null, "An expired batch cannot be received into available stock.");
        if (input.ExpiryDate <= input.PurchaseDate) return (null, "Expiry date must be after purchase date.");
        await using var tx = _db.Database.IsRelational() ? await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct) : null;
        var batch = await _db.MedicineBatches.SingleOrDefaultAsync(x => x.MedicineId == medicineId && x.BatchNumber == input.BatchNumber, ct);
        if (batch is null)
        {
            batch = new MedicineBatch { MedicineId = medicineId, BatchNumber = input.BatchNumber.Trim(), ExpiryDate = input.ExpiryDate,
                PurchaseDate = input.PurchaseDate, PurchasePrice = input.PurchasePrice, SellingPrice = input.SellingPrice,
                AvailableQuantity = input.Quantity, Supplier = input.Supplier?.Trim() };
            _db.MedicineBatches.Add(batch);
        }
        else { batch.AvailableQuantity += input.Quantity; batch.SellingPrice = input.SellingPrice; batch.Supplier = input.Supplier?.Trim(); }
        _db.StockMovements.Add(new StockMovement { Batch = batch, ActorUserId = actorId, MovementType = "StockIn", QuantityDelta = input.Quantity,
            Reason = $"Supplier receipt: {input.Supplier?.Trim() ?? "unspecified supplier"}" });
        await _db.SaveChangesAsync(ct); if (tx is not null) await tx.CommitAsync(ct); return (batch, null);
    }

    public async Task<(bool Success, string? Error)> AdjustStockAsync(long batchId, StockAdjustmentInput input, long actorId, CancellationToken ct)
    {
        if (_db.Database.IsRelational()) await using (var tx = await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct))
        {
            await _db.Database.ExecuteSqlInterpolatedAsync($"SELECT id FROM medicine_batches WHERE id = {batchId} FOR UPDATE", ct);
            var lockedBatch = await _db.MedicineBatches.SingleOrDefaultAsync(x => x.Id == batchId, ct);
            if (lockedBatch is null) return (false, "Medicine batch was not found.");
            if (input.QuantityDelta == 0 || lockedBatch.AvailableQuantity + input.QuantityDelta < 0) return (false, "Adjustment must be non-zero and cannot make stock negative.");
            lockedBatch.AvailableQuantity += input.QuantityDelta;
            _db.StockMovements.Add(new StockMovement { BatchId = batchId, ActorUserId = actorId, MovementType = "Adjustment", QuantityDelta = input.QuantityDelta, Reason = input.Reason.Trim() });
            await _db.SaveChangesAsync(ct); await tx.CommitAsync(ct); return (true, null);
        }
        var batch = await _db.MedicineBatches.SingleOrDefaultAsync(x => x.Id == batchId, ct);
        if (batch is null) return (false, "Medicine batch was not found.");
        if (input.QuantityDelta == 0 || batch.AvailableQuantity + input.QuantityDelta < 0) return (false, "Adjustment must be non-zero and cannot make stock negative.");
        batch.AvailableQuantity += input.QuantityDelta;
        _db.StockMovements.Add(new StockMovement { BatchId = batchId, ActorUserId = actorId, MovementType = "Adjustment",
            QuantityDelta = input.QuantityDelta, Reason = input.Reason.Trim() });
        await _db.SaveChangesAsync(ct); return (true, null);
    }

    public async Task<IReadOnlyCollection<StockMovement>> StockHistoryAsync(long batchId, CancellationToken ct) =>
        await _db.StockMovements.AsNoTracking().Where(x => x.BatchId == batchId).OrderByDescending(x => x.CreatedAt).Take(200).ToArrayAsync(ct);

    public async Task<(DispenseResult? Result, string? Error)> DispenseAsync(long prescriptionId, DispenseInput input, long actorId, CancellationToken ct)
    {
        await using var tx = _db.Database.IsRelational() ? await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct) : null;
        var prescription = await _db.Prescriptions.Include(x => x.Items).SingleOrDefaultAsync(x => x.Id == prescriptionId, ct);
        if (prescription is null) return (null, "Prescription was not found.");
        if (prescription.Status is not (PrescriptionStatus.Verified or PrescriptionStatus.PartiallyDispensed)) return (null, "Verify the prescription before dispensing.");
        if (prescription.FinalizedAt is null || input.Items.Count == 0) return (null, "Prescription is not finalized or there are no quantities to dispense.");
        var requestTotals = input.Items.GroupBy(x => x.PrescriptionItemId).ToDictionary(x => x.Key, x => x.Sum(item => item.Quantity));
        var lineItems = new List<(PrescriptionItem Rx, MedicineBatch Batch, int Quantity)>();
        foreach (var line in input.Items)
        {
            var rx = prescription.Items.SingleOrDefault(x => x.Id == line.PrescriptionItemId);
            var batch = await _db.MedicineBatches.Include(x => x.Medicine).SingleOrDefaultAsync(x => x.Id == line.BatchId, ct);
            if (rx is null || rx.IsDiscontinued || batch is null) return (null, "A selected active prescription item or batch was not found.");
            if (batch.ExpiryDate < DateOnly.FromDateTime(DateTime.UtcNow)) return (null, $"Batch {batch.BatchNumber} is expired.");
            if (batch.AvailableQuantity < line.Quantity) return (null, $"Batch {batch.BatchNumber} does not have enough available stock.");
            if (!string.IsNullOrWhiteSpace(rx.GenericName) && !batch.Medicine.GenericName.Equals(rx.GenericName, StringComparison.OrdinalIgnoreCase)
                && !batch.Medicine.Name.Equals(rx.Medicine, StringComparison.OrdinalIgnoreCase) && !string.Equals(batch.Medicine.Brand, rx.Medicine, StringComparison.OrdinalIgnoreCase))
                return (null, $"Batch {batch.BatchNumber} does not match the prescribed medicine.");
            lineItems.Add((rx, batch, line.Quantity));
        }
        foreach (var group in lineItems.GroupBy(x => x.Batch.Id))
            if (group.Sum(x => x.Quantity) > group.First().Batch.AvailableQuantity) return (null, $"Batch {group.First().Batch.BatchNumber} does not have enough available stock for these lines.");
        var ids = prescription.Items.Select(x => x.Id).ToArray();
        var already = await _db.DispensedItems.Where(x => ids.Contains(x.PrescriptionItemId)).GroupBy(x => x.PrescriptionItemId)
            .Select(x => new { Id = x.Key, Quantity = x.Sum(item => item.Quantity) }).ToDictionaryAsync(x => x.Id, x => x.Quantity, ct);
        foreach (var (itemId, quantity) in requestTotals)
        {
            var rx = prescription.Items.Single(x => x.Id == itemId);
            if (already.GetValueOrDefault(itemId) + quantity > rx.Quantity) return (null, $"Dispensing would exceed the prescribed quantity for {rx.Medicine}.");
        }
        var record = new DispensingRecord { PrescriptionId = prescriptionId, PharmacistUserId = actorId, Status = DispensingStatus.InProgress };
        foreach (var (rx, batch, quantity) in lineItems)
        {
            batch.AvailableQuantity -= quantity;
            record.Items.Add(new DispensedItem { PrescriptionItemId = rx.Id, Batch = batch, Quantity = quantity, UnitPrice = batch.SellingPrice });
            _db.StockMovements.Add(new StockMovement { Batch = batch, ActorUserId = actorId, MovementType = "Dispensed", QuantityDelta = -quantity,
                Reason = $"Prescription {prescription.PrescriptionNumber}" });
        }
        _db.DispensingRecords.Add(record);
        await _db.SaveChangesAsync(ct);
        foreach (var (itemId, quantity) in requestTotals) already[itemId] = already.GetValueOrDefault(itemId) + quantity;
        var activeItems = prescription.Items.Where(item => !item.IsDiscontinued).ToArray();
        var complete = activeItems.Length > 0 && activeItems.All(item => already.GetValueOrDefault(item.Id) >= item.Quantity);
        prescription.Status = complete ? PrescriptionStatus.FullyDispensed : PrescriptionStatus.PartiallyDispensed;
        record.Status = complete ? DispensingStatus.FullyDispensed : DispensingStatus.PartiallyDispensed;
        record.CompletedAt = complete ? DateTime.UtcNow : null;
        var total = lineItems.Sum(x => x.Batch.SellingPrice * x.Quantity);
        var invoice = new PharmacyInvoice { DispensingRecord = record, InvoiceNumber = $"HH-PH-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid():N}"[..25].ToUpperInvariant(), Total = total };
        _db.PharmacyInvoices.Add(invoice);
        await _db.SaveChangesAsync(ct); if (tx is not null) await tx.CommitAsync(ct);
        return (new DispenseResult(prescriptionId, prescription.Status.ToString(), total, invoice.InvoiceNumber), null);
    }

    public async Task<(PrescriptionModificationRequest? Request, string? Error)> RequestModificationAsync(long prescriptionId, ModificationRequestInput input, long actorId, CancellationToken ct)
    {
        var item = await _db.PrescriptionItems.Include(x => x.Prescription).SingleOrDefaultAsync(x => x.Id == input.PrescriptionItemId, ct);
        if (item?.Prescription is null || item.PrescriptionId != prescriptionId || item.Prescription.FinalizedAt is null || item.Prescription.Status is PrescriptionStatus.Cancelled or PrescriptionStatus.FullyDispensed)
            return (null, "An open finalized prescription item is required.");
        var dispensed = await _db.DispensedItems.Where(x => x.PrescriptionItemId == item.Id).SumAsync(x => (int?)x.Quantity, ct) ?? 0;
        if (dispensed >= item.Quantity) return (null, "This medicine has already been fully dispensed and cannot be amended.");
        if (await _db.PrescriptionModificationRequests.AnyAsync(x => x.PrescriptionItemId == item.Id && x.Status == PrescriptionModificationStatus.Pending, ct))
            return (null, "A pending modification request already exists for this medicine.");
        var request = new PrescriptionModificationRequest { PrescriptionId = item.PrescriptionId, PrescriptionItemId = item.Id,
            PharmacistUserId = actorId, Reason = input.Reason.Trim(), ProposedAlternative = input.ProposedAlternative?.Trim() };
        _db.PrescriptionModificationRequests.Add(request); await _db.SaveChangesAsync(ct); return (request, null);
    }

    public async Task<IReadOnlyCollection<ModificationRequestDto>> ModificationRequestsAsync(CancellationToken ct) =>
        await _db.PrescriptionModificationRequests.AsNoTracking().Include(x => x.Prescription).Include(x => x.PrescriptionItem)
            .OrderByDescending(x => x.CreatedAt).Select(x => new ModificationRequestDto(x.Id, x.PrescriptionId, x.Prescription.PrescriptionNumber,
                x.PrescriptionItemId, x.PrescriptionItem.Medicine, x.Reason, x.ProposedAlternative, x.Status.ToString(),
                _db.UserAccounts.Where(user => user.Id == x.PharmacistUserId).Select(user => user.DisplayName ?? user.UserName).FirstOrDefault() ?? "Pharmacist", x.CreatedAt))
            .ToArrayAsync(ct);

    public async Task<(bool Success, string? Error)> ReviewModificationAsync(long id, bool approve, string? note, long actorId, bool isAdmin, string actorName, CancellationToken ct)
    {
        var request = await _db.PrescriptionModificationRequests.Include(x => x.Prescription).ThenInclude(x => x.Items)
            .Include(x => x.Prescription).ThenInclude(x => x.Consultation).ThenInclude(x => x.Appointment).ThenInclude(x => x.Doctor)
            .Include(x => x.PrescriptionItem).SingleOrDefaultAsync(x => x.Id == id, ct);
        if (request is null) return (false, "Modification request was not found.");
        if (request.Status != PrescriptionModificationStatus.Pending) return (false, "This request has already been reviewed.");
        if (!isAdmin && request.Prescription.Consultation.Appointment.Doctor.UserId != actorId) return (false, "Only the doctor who issued this prescription can review its amendment.");
        if (approve && string.IsNullOrWhiteSpace(request.ProposedAlternative)) return (false, "An alternative medicine must be proposed before approval.");
        request.Status = approve ? PrescriptionModificationStatus.Approved : PrescriptionModificationStatus.Rejected;
        request.ReviewedByUserId = actorId; request.ReviewedAt = DateTime.UtcNow; request.ReviewNote = note?.Trim();
        if (approve)
        {
            var rx = request.Prescription;
            var snapshot = JsonSerializer.Serialize(rx.Items.Select(x => new { x.Id, x.Medicine, x.GenericName, x.Strength, x.Dose, x.Frequency, x.Duration, x.Quantity, x.Route, x.FoodInstruction, x.Instructions }));
            rx.Version++;
            _db.PrescriptionVersions.Add(new PrescriptionVersion { PrescriptionId = rx.Id, Version = rx.Version - 1, SnapshotJson = snapshot,
                ChangedBy = actorName, ChangeReason = request.Reason });
            var dispensed = await _db.DispensedItems.Where(x => x.PrescriptionItemId == request.PrescriptionItemId).SumAsync(x => (int?)x.Quantity, ct) ?? 0;
            var oldItem = request.PrescriptionItem; oldItem.IsDiscontinued = true;
            rx.Items.Add(new PrescriptionItem { Medicine = request.ProposedAlternative!.Trim(), GenericName = request.ProposedAlternative.Trim(),
                Strength = oldItem.Strength, Dose = oldItem.Dose, Frequency = oldItem.Frequency, Duration = oldItem.Duration,
                Quantity = oldItem.Quantity - dispensed, Route = oldItem.Route, FoodInstruction = oldItem.FoodInstruction, Instructions = oldItem.Instructions });
            rx.Status = PrescriptionStatus.Pending; rx.FinalizedAt = DateTime.UtcNow;
        }
        await _db.SaveChangesAsync(ct); return (true, null);
    }

    public async Task<PatientMedicalRecordDto?> MedicalRecordAsync(long patientId, long actorId, bool isAdmin, CancellationToken ct)
    {
        var patient = await _db.Patients.AsNoTracking().SingleOrDefaultAsync(x => x.Id == patientId, ct);
        if (patient is null) return null;
        if (!isAdmin && !await _db.Appointments.AnyAsync(x => x.PatientId == patientId && x.Doctor.UserId == actorId, ct)) return null;
        var appointments = await _db.Appointments.AsNoTracking().Include(x => x.Doctor).Include(x => x.Consultation).ThenInclude(x => x!.Prescriptions).ThenInclude(x => x.Items)
            .Where(x => x.PatientId == patientId).OrderByDescending(x => x.StartsAt).ToListAsync(ct);
        var visitIds = appointments.Select(x => x.Id).ToArray();
        var rxItems = appointments.Where(x => x.Consultation != null).SelectMany(x => x.Consultation!.Prescriptions.SelectMany(p => p.Items)).ToArray();
        var rxItemIds = rxItems.Select(x => x.Id).ToArray();
        var dispensed = await _db.DispensedItems.Where(x => rxItemIds.Contains(x.PrescriptionItemId)).GroupBy(x => x.PrescriptionItemId)
            .Select(x => new { Id = x.Key, Quantity = x.Sum(item => item.Quantity) }).ToDictionaryAsync(x => x.Id, x => x.Quantity, ct);
        var visits = appointments.Select(appointment => new MedicalVisitDto(appointment.Id, appointment.StartsAt, appointment.Status.ToString(), appointment.Doctor.Name,
            appointment.Consultation?.Diagnosis, appointment.Consultation?.Notes, appointment.Consultation?.Prescriptions.SelectMany(p => p.Items).Where(item => !item.IsDiscontinued)
                .Select(item => new PrescriptionQueueLine(item.Id, item.Medicine, item.GenericName, item.Strength, item.Dose, item.Frequency, item.Duration,
                    item.Quantity, item.Route, item.FoodInstruction, item.Instructions, dispensed.GetValueOrDefault(item.Id))).ToArray() ?? [] )).ToArray();
        var vitals = await VitalsForPatientAsync(patientId, ct);
        var labs = await _db.LaboratoryOrders.AsNoTracking().Where(x => visitIds.Contains(x.AppointmentId)).Include(x => x.Result).OrderByDescending(x => x.OrderedAt)
            .Select(x => new MedicalLabResultDto(x.TestName, x.Status.ToString(), x.Result == null ? null : x.Result.ResultText, x.OrderedAt, x.Result == null ? null : x.Result.CompletedAt)).ToArrayAsync(ct);
        var invoices = await _db.Invoices.AsNoTracking().Where(x => x.Consultation.Appointment.PatientId == patientId).OrderByDescending(x => x.CreatedAt)
            .Select(x => new MedicalInvoiceDto(x.InvoiceNumber, x.Total, x.Payments.Sum(payment => payment.Amount), x.Status.ToString(), x.CreatedAt)).ToArrayAsync(ct);
        return new PatientMedicalRecordDto(patient.Id, patient.Mrn, patient.Name, patient.Gender.ToString(), patient.DateOfBirth, patient.Phone, patient.Email,
            patient.Address, patient.BloodGroup, patient.Allergies, visits, vitals, labs, invoices);
    }

    public async Task<IReadOnlyCollection<PharmacyInvoiceDto>> PharmacyInvoicesAsync(CancellationToken ct)
    {
        var rows = await _db.PharmacyInvoices.AsNoTracking().Include(x => x.DispensingRecord).ThenInclude(x => x.Prescription)
            .ThenInclude(x => x.Consultation).ThenInclude(x => x.Appointment).ThenInclude(x => x.Patient)
            .Include(x => x.DispensingRecord).ThenInclude(x => x.Items).ThenInclude(x => x.Batch).ThenInclude(x => x.Medicine)
            .OrderByDescending(x => x.CreatedAt).Take(200).ToArrayAsync(ct);
        return rows.Select(x => new PharmacyInvoiceDto(x.Id, x.InvoiceNumber, x.DispensingRecord.Prescription.Consultation.Appointment.Patient.Name,
            x.DispensingRecord.Prescription.Consultation.Appointment.Patient.Mrn, x.Total, x.Paid, x.Status, x.CreatedAt,
            x.DispensingRecord.Items.Select(item => new PharmacyInvoiceLineDto(item.Batch.Medicine.Name, item.Batch.BatchNumber, item.Quantity,
                item.UnitPrice, item.UnitPrice * item.Quantity)).ToArray())).ToArray();
    }

    public async Task<(PharmacyInvoiceDto? Invoice, string? Error)> PayPharmacyInvoiceAsync(long id, PharmacyPaymentInput input, long actorId, CancellationToken ct)
    {
        await using var tx = _db.Database.IsRelational() ? await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct) : null;
        var invoice = await _db.PharmacyInvoices.Include(x => x.Payments).SingleOrDefaultAsync(x => x.Id == id, ct);
        if (invoice is null) return (null, "Pharmacy invoice was not found.");
        var remaining = invoice.Total - invoice.Paid;
        if (input.Amount <= 0 || input.Amount > remaining) return (null, "Payment must be positive and cannot exceed the remaining balance.");
        invoice.Paid += decimal.Round(input.Amount, 2); invoice.Status = invoice.Paid >= invoice.Total ? "Paid" : "PartiallyPaid";
        _db.PharmacyPayments.Add(new PharmacyPayment { PharmacyInvoiceId = id, ReceivedByUserId = actorId, Amount = decimal.Round(input.Amount, 2),
            Method = input.Method, Reference = input.Reference?.Trim() });
        await _db.SaveChangesAsync(ct); if (tx is not null) await tx.CommitAsync(ct);
        var result = (await PharmacyInvoicesAsync(ct)).Single(x => x.Id == id);
        return (result, null);
    }
}
