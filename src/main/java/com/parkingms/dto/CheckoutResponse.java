package com.parkingms.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class CheckoutResponse {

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
    private long minutesParked;
    private long billedHours;
    private BigDecimal feeAmount;
    private String status;
    private String paymentStatus;

    public CheckoutResponse() {
    }

    public CheckoutResponse(Long id, String ticketCode, String vehicleNumber, String ownerName, String phone,
                            Long slotId, String slotCode, String zone, String vehicleType, BigDecimal hourlyRate,
                            LocalDateTime entryTime, LocalDateTime exitTime, long minutesParked,
                            long billedHours, BigDecimal feeAmount, String status, String paymentStatus) {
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
        this.minutesParked = minutesParked;
        this.billedHours = billedHours;
        this.feeAmount = feeAmount;
        this.status = status;
        this.paymentStatus = paymentStatus;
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

    public long getMinutesParked() {
        return minutesParked;
    }

    public long getBilledHours() {
        return billedHours;
    }

    public BigDecimal getFeeAmount() {
        return feeAmount;
    }

    public String getStatus() {
        return status;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }
}
