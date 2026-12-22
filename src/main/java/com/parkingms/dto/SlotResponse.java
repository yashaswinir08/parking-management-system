package com.parkingms.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class SlotResponse {

    private Long id;
    private String slotCode;
    private String zone;
    private String vehicleType;
    private BigDecimal hourlyRate;
    private String status;
    private String activeVehicleNumber;
    private String activeTicketCode;
    private String activeOwnerName;
    private LocalDateTime entryTime;

    public SlotResponse() {
    }

    public SlotResponse(Long id, String slotCode, String zone, String vehicleType,
                        BigDecimal hourlyRate, String status, String activeVehicleNumber,
                        String activeTicketCode, String activeOwnerName, LocalDateTime entryTime) {
        this.id = id;
        this.slotCode = slotCode;
        this.zone = zone;
        this.vehicleType = vehicleType;
        this.hourlyRate = hourlyRate;
        this.status = status;
        this.activeVehicleNumber = activeVehicleNumber;
        this.activeTicketCode = activeTicketCode;
        this.activeOwnerName = activeOwnerName;
        this.entryTime = entryTime;
    }

    public Long getId() {
        return id;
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

    public String getStatus() {
        return status;
    }

    public String getActiveVehicleNumber() {
        return activeVehicleNumber;
    }

    public String getActiveTicketCode() {
        return activeTicketCode;
    }

    public String getActiveOwnerName() {
        return activeOwnerName;
    }

    public LocalDateTime getEntryTime() {
        return entryTime;
    }
}
