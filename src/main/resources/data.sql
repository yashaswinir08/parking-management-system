-- Seed 12 parking slots across 3 zones (4 slots per zone)
INSERT INTO parking_slots (id, slot_code, zone, vehicle_type, hourly_rate, status) VALUES
    (1,  'TW-01', '2-Wheeler',   '2-Wheeler',   20.00, 'OCCUPIED'),
    (2,  'TW-02', '2-Wheeler',   '2-Wheeler',   20.00, 'AVAILABLE'),
    (3,  'TW-03', '2-Wheeler',   '2-Wheeler',   20.00, 'AVAILABLE'),
    (4,  'TW-04', '2-Wheeler',   '2-Wheeler',   20.00, 'AVAILABLE'),
    (5,  'FW-01', '4-Wheeler',   '4-Wheeler',   50.00, 'OCCUPIED'),
    (6,  'FW-02', '4-Wheeler',   '4-Wheeler',   50.00, 'AVAILABLE'),
    (7,  'FW-03', '4-Wheeler',   '4-Wheeler',   50.00, 'AVAILABLE'),
    (8,  'FW-04', '4-Wheeler',   '4-Wheeler',   50.00, 'AVAILABLE'),
    (9,  'EV-01', 'EV Charging', 'EV Charging', 80.00, 'OCCUPIED'),
    (10, 'EV-02', 'EV Charging', 'EV Charging', 80.00, 'AVAILABLE'),
    (11, 'EV-03', 'EV Charging', 'EV Charging', 80.00, 'AVAILABLE'),
    (12, 'EV-04', 'EV Charging', 'EV Charging', 80.00, 'AVAILABLE');

-- Advance identity sequence past seeded IDs
ALTER TABLE parking_slots ALTER COLUMN id RESTART WITH 13;

-- Seed 3 sample ACTIVE tickets (one in each zone, matching OCCUPIED slots above)
INSERT INTO parking_tickets (id, ticket_code, vehicle_number, owner_name, phone, slot_id, entry_time, exit_time, fee_amount, status) VALUES
    (1, 'PKT-1001', 'KA01MJ4821', 'Rohan Mehta',   '9876543210', 1, DATEADD('MINUTE', -135, CURRENT_TIMESTAMP), NULL, NULL, 'ACTIVE'),
    (2, 'PKT-1002', 'MH12DE9045', 'Ananya Sharma', '9820112233', 5, DATEADD('MINUTE', -75,  CURRENT_TIMESTAMP), NULL, NULL, 'ACTIVE'),
    (3, 'PKT-1003', 'DL08EV3310', 'Vikram Nair',   '9911004455', 9, DATEADD('MINUTE', -40,  CURRENT_TIMESTAMP), NULL, NULL, 'ACTIVE');

-- Advance identity sequence past seeded IDs
ALTER TABLE parking_tickets ALTER COLUMN id RESTART WITH 4;
