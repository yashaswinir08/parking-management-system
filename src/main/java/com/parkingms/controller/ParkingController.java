package com.parkingms.controller;

import com.parkingms.dto.CheckInRequest;
import com.parkingms.dto.CheckoutResponse;
import com.parkingms.dto.DashboardResponse;
import com.parkingms.dto.SlotResponse;
import com.parkingms.dto.TicketResponse;
import com.parkingms.service.ParkingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ParkingController {

    private final ParkingService parkingService;

    public ParkingController(ParkingService parkingService) {
        this.parkingService = parkingService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardResponse> getDashboard() {
        return ResponseEntity.ok(parkingService.getDashboard());
    }

    @GetMapping("/slots")
    public ResponseEntity<List<SlotResponse>> getSlots(
            @RequestParam(required = false) String zone,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(parkingService.getSlots(zone, status));
    }

    @PostMapping("/tickets/checkin")
    public ResponseEntity<TicketResponse> checkIn(@RequestBody CheckInRequest request) {
        TicketResponse created = parkingService.checkIn(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/tickets/checkout/{vehicleNumber}")
    public ResponseEntity<CheckoutResponse> checkOut(@PathVariable String vehicleNumber) {
        return ResponseEntity.ok(parkingService.checkOut(vehicleNumber));
    }

    @GetMapping("/tickets")
    public ResponseEntity<List<TicketResponse>> getTickets(
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(parkingService.getTickets(status));
    }
}
