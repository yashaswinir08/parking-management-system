package com.parkingms.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class TicketResponse {

    private Long id;
    private String ticketCode;
    private String vehicleNumber;
    private String ownerName;
    private String phone;
    private Long slotId;
    private String slotCode;
    private String zone;
    private String vehicleType;
    private BigDecimal hourlyRate;
    private LocalDateTime entryTime;
    private LocalDateTime exitTime;
    private BigDecimal feeAmount;
    private String status;

    public TicketResponse() {
    }

    public TicketResponse(Long id, String ticketCode, String vehicleNumber, String ownerName, String phone,
                          Long slotId, String slotCode, String zone, String vehicleType, BigDecimal hourlyRate,
                          LocalDateTime entryTime, LocalDateTime exitTime, BigDecimal feeAmount, String status) {
        this.id = id;
        this.ticketCode = ticketCode;
        this.vehicleNumber = vehicleNumber;
        this.ownerName = ownerName;
        this.phone = phone;
        this.slotId = slotId;
        this.slotCode = slotCode;
        this.zone = zone;
        this.vehicleType = vehicleType;
        this.hourlyRate = hourlyRate;
        this.entryTime = entryTime;
        this.exitTime = exitTime;
        this.feeAmount = feeAmount;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public String getTicketCode() {
        return ticketCode;
    }

    public String getVehicleNumber() {
        return vehicleNumber;
    }

    public String getOwnerName() {
        return ownerName;
    }

    public String getPhone() {
        return phone;
    }

    public Long getSlotId() {
        return slotId;
    }

    public String getSlotCode() {
        return slotCode;
    }

    public String getZone() {
        return zone;
    }

    public String getVehicleType() {
        return vehicleType;
    }

    public BigDecimal getHourlyRate() {
        return hourlyRate;
    }

    public LocalDateTime getEntryTime() {
        return entryTime;
    }

    public LocalDateTime getExitTime() {
        return exitTime;
    }

    public BigDecimal getFeeAmount() {
        return feeAmount;
    }

    public String getStatus() {
        return status;
    }
}
