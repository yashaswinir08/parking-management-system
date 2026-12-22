package com.parkingms.dto;

import java.math.BigDecimal;

public class ZoneSummary {

    private String zone;
    private String vehicleType;
    private BigDecimal hourlyRate;
    private long totalSlots;
    private long availableSlots;
    private long occupiedSlots;

    public ZoneSummary() {
    }

    public ZoneSummary(String zone, String vehicleType, BigDecimal hourlyRate,
                       long totalSlots, long availableSlots, long occupiedSlots) {
        this.zone = zone;
        this.vehicleType = vehicleType;
        this.hourlyRate = hourlyRate;
        this.totalSlots = totalSlots;
        this.availableSlots = availableSlots;
        this.occupiedSlots = occupiedSlots;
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

    public long getTotalSlots() {
        return totalSlots;
    }

    public long getAvailableSlots() {
        return availableSlots;
    }

    public long getOccupiedSlots() {
        return occupiedSlots;
    }
}
