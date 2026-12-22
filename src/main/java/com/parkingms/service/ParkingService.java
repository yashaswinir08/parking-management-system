package com.parkingms.service;

import com.parkingms.dto.CheckInRequest;
import com.parkingms.dto.CheckoutResponse;
import com.parkingms.dto.DashboardResponse;
import com.parkingms.dto.SlotResponse;
import com.parkingms.dto.TicketResponse;
import com.parkingms.dto.ZoneSummary;
import com.parkingms.entity.ParkingSlot;
import com.parkingms.entity.ParkingTicket;
import com.parkingms.exception.BadRequestException;
import com.parkingms.exception.ConflictException;
import com.parkingms.exception.ResourceNotFoundException;
import com.parkingms.repository.ParkingSlotRepository;
import com.parkingms.repository.ParkingTicketRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class ParkingService {

    private static final String STATUS_AVAILABLE = "AVAILABLE";
    private static final String STATUS_OCCUPIED = "OCCUPIED";
    private static final String TICKET_ACTIVE = "ACTIVE";
    private static final String TICKET_COMPLETED = "COMPLETED";

    private static final Set<String> VALID_ZONES = Set.of("2-Wheeler", "4-Wheeler", "EV Charging");
    private static final Set<String> VALID_SLOT_STATUSES = Set.of(STATUS_AVAILABLE, STATUS_OCCUPIED);
    private static final Set<String> VALID_TICKET_STATUSES = Set.of(TICKET_ACTIVE, TICKET_COMPLETED);

    private static final Pattern VEHICLE_PATTERN = Pattern.compile("^[A-Z0-9-]{4,20}$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^[0-9+\\-()\\s]{7,20}$");

    private final ParkingSlotRepository slotRepository;
    private final ParkingTicketRepository ticketRepository;

    public ParkingService(ParkingSlotRepository slotRepository, ParkingTicketRepository ticketRepository) {
        this.slotRepository = slotRepository;
        this.ticketRepository = ticketRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard() {
        List<ParkingSlot> allSlots = slotRepository.findAllByOrderByIdAsc();
        long totalSlots = allSlots.size();
        long availableSlots = allSlots.stream().filter(s -> STATUS_AVAILABLE.equalsIgnoreCase(s.getStatus())).count();
        long occupiedSlots = totalSlots - availableSlots;

        LocalDate today = LocalDate.now();
        LocalDateTime startOfDay = today.atStartOfDay();
        LocalDateTime startOfTomorrow = today.plusDays(1).atStartOfDay();

        BigDecimal revenueToday = ticketRepository.sumRevenueBetween(startOfDay, startOfTomorrow)
                .setScale(2, RoundingMode.HALF_UP);
        long completedToday = ticketRepository.countCompletedBetween(startOfDay, startOfTomorrow);
        long activeTickets = ticketRepository.findByStatusIgnoreCase(TICKET_ACTIVE).size();

        Map<String, List<ParkingSlot>> groupedByZone = allSlots.stream()
                .collect(Collectors.groupingBy(ParkingSlot::getZone, LinkedHashMap::new, Collectors.toList()));

        List<ZoneSummary> zoneSummaries = new ArrayList<>();
        for (Map.Entry<String, List<ParkingSlot>> entry : groupedByZone.entrySet()) {
            List<ParkingSlot> slots = entry.getValue();
            ParkingSlot sample = slots.get(0);
            long zoneTotal = slots.size();
            long zoneAvailable = slots.stream().filter(s -> STATUS_AVAILABLE.equalsIgnoreCase(s.getStatus())).count();
            long zoneOccupied = zoneTotal - zoneAvailable;
            zoneSummaries.add(new ZoneSummary(
                    entry.getKey(),
                    sample.getVehicleType(),
                    sample.getHourlyRate().setScale(2, RoundingMode.HALF_UP),
                    zoneTotal,
                    zoneAvailable,
                    zoneOccupied
            ));
        }

        return new DashboardResponse(
                totalSlots,
                availableSlots,
                occupiedSlots,
                revenueToday,
                activeTickets,
                completedToday,
                zoneSummaries
        );
    }

    @Transactional(readOnly = true)
    public List<SlotResponse> getSlots(String zone, String status) {
        String normalizedZone = (zone == null || zone.isBlank() || "ALL".equalsIgnoreCase(zone.trim()))
                ? null
                : normalizeZone(zone);
        String normalizedStatus = (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status.trim()))
                ? null
                : normalizeSlotStatus(status);

        List<ParkingSlot> slots;
        if (normalizedZone != null && normalizedStatus != null) {
            slots = slotRepository.findByZoneIgnoreCaseAndStatusIgnoreCaseOrderByIdAsc(normalizedZone, normalizedStatus);
        } else if (normalizedZone != null) {
            slots = slotRepository.findByZoneIgnoreCaseOrderByIdAsc(normalizedZone);
        } else if (normalizedStatus != null) {
            slots = slotRepository.findByStatusIgnoreCaseOrderByIdAsc(normalizedStatus);
        } else {
            slots = slotRepository.findAllByOrderByIdAsc();
        }

        Map<Long, ParkingTicket> activeBySlotId = ticketRepository.findByStatusIgnoreCase(TICKET_ACTIVE).stream()
                .collect(Collectors.toMap(ParkingTicket::getSlotId, Function.identity(), (a, b) -> a));

        return slots.stream().map(slot -> {
            ParkingTicket activeTicket = activeBySlotId.get(slot.getId());
            return new SlotResponse(
                    slot.getId(),
                    slot.getSlotCode(),
                    slot.getZone(),
                    slot.getVehicleType(),
                    slot.getHourlyRate().setScale(2, RoundingMode.HALF_UP),
                    slot.getStatus(),
                    activeTicket != null ? activeTicket.getVehicleNumber() : null,
                    activeTicket != null ? activeTicket.getTicketCode() : null,
                    activeTicket != null ? activeTicket.getOwnerName() : null,
                    activeTicket != null ? activeTicket.getEntryTime() : null
            );
        }).collect(Collectors.toList());
    }

    @Transactional
    public TicketResponse checkIn(CheckInRequest request) {
        if (request == null) {
            throw new BadRequestException("Check-in details are required.");
        }

        String vehicleNumber = normalizeVehicleNumber(request.getVehicleNumber());
        String ownerName = validateOwnerName(request.getOwnerName());
        String phone = validatePhone(request.getPhone());
        String zone = normalizeZone(request.getZone());
        String vehicleType = normalizeZone(
                request.getVehicleType() == null || request.getVehicleType().isBlank() ? zone : request.getVehicleType()
        );

        if (!vehicleType.equalsIgnoreCase(zone)) {
            throw new BadRequestException("Vehicle type '" + vehicleType + "' does not match selected zone '" + zone + "'.");
        }

        if (ticketRepository.existsByVehicleNumberIgnoreCaseAndStatusIgnoreCase(vehicleNumber, TICKET_ACTIVE)) {
            throw new ConflictException("Vehicle '" + vehicleNumber + "' is already parked with an active ticket.");
        }

        ParkingSlot slot = slotRepository.findFirstAvailableByZoneForUpdate(zone)
                .orElseThrow(() -> new ConflictException(
                        "Zone '" + zone + "' is currently full. No available slots remain."
                ));

        slot.setStatus(STATUS_OCCUPIED);
        slotRepository.save(slot);

        LocalDateTime now = LocalDateTime.now();
        String tempCode = "TMP-" + UUID.randomUUID().toString().substring(0, 12);

        ParkingTicket ticket = new ParkingTicket(
                null,
                tempCode,
                vehicleNumber,
                ownerName,
                phone,
                slot.getId(),
                now,
                null,
                null,
                TICKET_ACTIVE
        );

        ParkingTicket saved = ticketRepository.save(ticket);
        saved.setTicketCode(String.format("PKT-%d", 1000L + saved.getId()));
        saved = ticketRepository.save(saved);

        return toTicketResponse(saved, slot);
    }

    @Transactional
    public CheckoutResponse checkOut(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            throw new BadRequestException("Vehicle number or slot code is required for checkout.");
        }

        String cleaned = identifier.trim().replaceAll("\\s+", "").toUpperCase(Locale.ROOT);

        Optional<ParkingTicket> ticketOpt = ticketRepository
                .findByVehicleNumberIgnoreCaseAndStatusIgnoreCase(cleaned, TICKET_ACTIVE);

        if (ticketOpt.isEmpty()) {
            Optional<ParkingSlot> slotByCode = slotRepository.findBySlotCodeIgnoreCase(cleaned);
            if (slotByCode.isPresent()) {
                ticketOpt = ticketRepository.findBySlotIdAndStatusIgnoreCase(slotByCode.get().getId(), TICKET_ACTIVE);
            }
        }

        ParkingTicket ticket = ticketOpt.orElseThrow(() -> new ResourceNotFoundException(
                "No active parked vehicle found matching '" + cleaned + "'."
        ));

        ParkingSlot slot = slotRepository.findById(ticket.getSlotId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Assigned parking slot could not be found for ticket '" + ticket.getTicketCode() + "'."
                ));

        LocalDateTime exitTime = LocalDateTime.now();
        Duration parkedDuration = Duration.between(ticket.getEntryTime(), exitTime);
        long totalSeconds = Math.max(0L, parkedDuration.getSeconds());
        long minutesParked = Math.max(0L, parkedDuration.toMinutes());
        long billedHours = Math.max(1L, (long) Math.ceil(totalSeconds / 3600.0));

        BigDecimal hourlyRate = slot.getHourlyRate().setScale(2, RoundingMode.HALF_UP);
        BigDecimal feeAmount = hourlyRate.multiply(BigDecimal.valueOf(billedHours)).setScale(2, RoundingMode.HALF_UP);

        ticket.setExitTime(exitTime);
        ticket.setFeeAmount(feeAmount);
        ticket.setStatus(TICKET_COMPLETED);
        ticketRepository.save(ticket);

        slot.setStatus(STATUS_AVAILABLE);
        slotRepository.save(slot);

        return new CheckoutResponse(
                ticket.getId(),
                ticket.getTicketCode(),
                ticket.getVehicleNumber(),
                ticket.getOwnerName(),
                ticket.getPhone(),
                slot.getId(),
                slot.getSlotCode(),
                slot.getZone(),
                slot.getVehicleType(),
                hourlyRate,
                ticket.getEntryTime(),
                exitTime,
                minutesParked,
                billedHours,
                feeAmount,
                ticket.getStatus(),
                "PAID"
        );
    }

    @Transactional(readOnly = true)
    public List<TicketResponse> getTickets(String status) {
        List<ParkingTicket> tickets;
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status.trim())) {
            tickets = ticketRepository.findAllByOrderByEntryTimeDescIdDesc();
        } else {
            String normalizedStatus = normalizeTicketStatus(status);
            tickets = ticketRepository.findByStatusIgnoreCaseOrderByEntryTimeDescIdDesc(normalizedStatus);
        }

        Map<Long, ParkingSlot> slotMap = slotRepository.findAll().stream()
                .collect(Collectors.toMap(ParkingSlot::getId, Function.identity()));

        return tickets.stream()
                .map(ticket -> toTicketResponse(ticket, slotMap.get(ticket.getSlotId())))
                .collect(Collectors.toList());
    }

    private TicketResponse toTicketResponse(ParkingTicket ticket, ParkingSlot slot) {
        return new TicketResponse(
                ticket.getId(),
                ticket.getTicketCode(),
                ticket.getVehicleNumber(),
                ticket.getOwnerName(),
                ticket.getPhone(),
                ticket.getSlotId(),
                slot != null ? slot.getSlotCode() : "N/A",
                slot != null ? slot.getZone() : "N/A",
                slot != null ? slot.getVehicleType() : "N/A",
                slot != null ? slot.getHourlyRate().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO,
                ticket.getEntryTime(),
                ticket.getExitTime(),
                ticket.getFeeAmount() != null ? ticket.getFeeAmount().setScale(2, RoundingMode.HALF_UP) : null,
                ticket.getStatus()
        );
    }

    private String normalizeVehicleNumber(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Vehicle number is required.");
        }
        String normalized = raw.trim().replaceAll("\\s+", "").toUpperCase(Locale.ROOT);
        if (!VEHICLE_PATTERN.matcher(normalized).matches()) {
            throw new BadRequestException("Vehicle number must be 4-20 alphanumeric characters (hyphens allowed).");
        }
        return normalized;
    }

    private String validateOwnerName(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Owner name is required.");
        }
        String trimmed = raw.trim();
        if (trimmed.length() < 2 || trimmed.length() > 100) {
            throw new BadRequestException("Owner name must be between 2 and 100 characters.");
        }
        return trimmed;
    }

    private String validatePhone(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Phone number is required.");
        }
        String trimmed = raw.trim();
        if (!PHONE_PATTERN.matcher(trimmed).matches()) {
            throw new BadRequestException("Please enter a valid phone number (7-20 digits).");
        }
        return trimmed;
    }

    private String normalizeZone(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Parking zone is required (2-Wheeler, 4-Wheeler, or EV Charging).");
        }
        String trimmed = raw.trim();
        for (String valid : VALID_ZONES) {
            if (valid.equalsIgnoreCase(trimmed)) {
                return valid;
            }
        }
        throw new BadRequestException("Invalid zone '" + trimmed + "'. Allowed zones: 2-Wheeler, 4-Wheeler, EV Charging.");
    }

    private String normalizeSlotStatus(String raw) {
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        if (!VALID_SLOT_STATUSES.contains(upper)) {
            throw new BadRequestException("Invalid slot status '" + raw + "'. Allowed values: AVAILABLE, OCCUPIED.");
        }
        return upper;
    }

    private String normalizeTicketStatus(String raw) {
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        if (!VALID_TICKET_STATUSES.contains(upper)) {
            throw new BadRequestException("Invalid ticket status '" + raw + "'. Allowed values: ACTIVE, COMPLETED.");
        }
        return upper;
    }
}
