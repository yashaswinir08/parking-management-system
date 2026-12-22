package com.parkingms.repository;

import com.parkingms.entity.ParkingSlot;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ParkingSlotRepository extends JpaRepository<ParkingSlot, Long> {

    List<ParkingSlot> findAllByOrderByIdAsc();

    List<ParkingSlot> findByZoneIgnoreCaseOrderByIdAsc(String zone);

    List<ParkingSlot> findByStatusIgnoreCaseOrderByIdAsc(String status);

    List<ParkingSlot> findByZoneIgnoreCaseAndStatusIgnoreCaseOrderByIdAsc(String zone, String status);

    Optional<ParkingSlot> findBySlotCodeIgnoreCase(String slotCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM ParkingSlot s WHERE UPPER(s.zone) = UPPER(:zone) AND UPPER(s.status) = 'AVAILABLE' ORDER BY s.id ASC LIMIT 1")
    Optional<ParkingSlot> findFirstAvailableByZoneForUpdate(@Param("zone") String zone);

    long countByStatusIgnoreCase(String status);
}
