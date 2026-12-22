package com.parkingms.repository;

import com.parkingms.entity.ParkingTicket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ParkingTicketRepository extends JpaRepository<ParkingTicket, Long> {

    List<ParkingTicket> findAllByOrderByEntryTimeDescIdDesc();

    List<ParkingTicket> findByStatusIgnoreCaseOrderByEntryTimeDescIdDesc(String status);

    List<ParkingTicket> findByStatusIgnoreCase(String status);

    boolean existsByVehicleNumberIgnoreCaseAndStatusIgnoreCase(String vehicleNumber, String status);

    Optional<ParkingTicket> findByVehicleNumberIgnoreCaseAndStatusIgnoreCase(String vehicleNumber, String status);

    Optional<ParkingTicket> findBySlotIdAndStatusIgnoreCase(Long slotId, String status);

    @Query("SELECT COALESCE(SUM(t.feeAmount), 0) FROM ParkingTicket t WHERE t.status = 'COMPLETED' AND t.exitTime >= :start AND t.exitTime < :end")
    BigDecimal sumRevenueBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT COUNT(t) FROM ParkingTicket t WHERE t.status = 'COMPLETED' AND t.exitTime >= :start AND t.exitTime < :end")
    long countCompletedBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
