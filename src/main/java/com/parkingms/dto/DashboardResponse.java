package com.parkingms.dto;

import java.math.BigDecimal;
import java.util.List;

public class DashboardResponse {

    private long totalSlots;
    private long availableSlots;
    private long occupiedSlots;
    private BigDecimal revenueToday;
    private long activeTickets;
    private long completedToday;
    private List<ZoneSummary> zoneSummaries;

    public DashboardResponse() {
    }

    public DashboardResponse(long totalSlots, long availableSlots, long occupiedSlots,
                             BigDecimal revenueToday, long activeTickets, long completedToday,
                             List<ZoneSummary> zoneSummaries) {
        this.totalSlots = totalSlots;
        this.availableSlots = availableSlots;
        this.occupiedSlots = occupiedSlots;
        this.revenueToday = revenueToday;
        this.activeTickets = activeTickets;
        this.completedToday = completedToday;
        this.zoneSummaries = zoneSummaries;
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

    public BigDecimal getRevenueToday() {
        return revenueToday;
    }

    public long getActiveTickets() {
        return activeTickets;
    }

    public long getCompletedToday() {
        return completedToday;
    }

    public List<ZoneSummary> getZoneSummaries() {
        return zoneSummaries;
    }
}
