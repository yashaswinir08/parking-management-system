'use strict';

const state = {
    dashboard: null,
    allSlots: [],
    filteredSlots: [],
    allTickets: [],
    slotZoneFilter: 'ALL',
    slotStatusFilter: 'ALL',
    ticketStatusFilter: 'ALL',
    ticketSearchQuery: '',
    lastReceipt: null,
    refreshTimer: null
};

const ZONE_RATES = {
    '2-Wheeler': 20,
    '4-Wheeler': 50,
    'EV Charging': 80
};

document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    refreshAll(false);
    state.refreshTimer = setInterval(() => refreshAll(true), 30000);
});

function bindEvents() {
    document.getElementById('btn-refresh').addEventListener('click', () => refreshAll(false));
    document.getElementById('btn-quick-checkin').addEventListener('click', () => {
        switchOpsTab('checkin');
        document.getElementById('operations-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => document.getElementById('ci-vehicle').focus(), 250);
    });

    // Operations tabs
    document.getElementById('tab-checkin').addEventListener('click', () => switchOpsTab('checkin'));
    document.getElementById('tab-checkout').addEventListener('click', () => switchOpsTab('checkout'));

    // Slot filter chips
    document.getElementById('slot-zone-filters').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-zone]');
        if (!btn) return;
        state.slotZoneFilter = btn.dataset.zone;
        syncZoneFilterUI();
        fetchSlots();
    });

    document.getElementById('slot-status-filters').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-status]');
        if (!btn) return;
        state.slotStatusFilter = btn.dataset.status;
        document.querySelectorAll('#slot-status-filters .filter-chip').forEach((chip) => {
            chip.classList.toggle('active', chip.dataset.status === state.slotStatusFilter);
        });
        fetchSlots();
    });

    // Keep Zone and Vehicle Type selectors synchronized
    const ciZone = document.getElementById('ci-zone');
    const ciType = document.getElementById('ci-type');
    ciZone.addEventListener('change', () => {
        ciType.value = ciZone.value;
        updateZoneAvailabilityHint();
    });
    ciType.addEventListener('change', () => {
        ciZone.value = ciType.value;
        updateZoneAvailabilityHint();
    });

    // Check-in & Check-out submissions
    document.getElementById('checkin-form').addEventListener('submit', handleCheckIn);
    document.getElementById('checkout-form').addEventListener('submit', handleCheckOut);
    document.getElementById('co-identifier').addEventListener('input', updateCheckoutPreview);

    // Tickets history filters
    document.getElementById('ticket-status-tabs').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-ticket-status]');
        if (!btn) return;
        state.ticketStatusFilter = btn.dataset.ticketStatus;
        document.querySelectorAll('#ticket-status-tabs .seg-tab').forEach((tab) => {
            const active = tab.dataset.ticketStatus === state.ticketStatusFilter;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-selected', String(active));
        });
        fetchTickets();
    });

    document.getElementById('ticket-search').addEventListener('input', (e) => {
        state.ticketSearchQuery = e.target.value.trim().toLowerCase();
        renderTicketsTable();
    });

    // Receipt modal
    document.getElementById('btn-close-receipt').addEventListener('click', closeReceiptModal);
    document.getElementById('btn-done-receipt').addEventListener('click', closeReceiptModal);
    document.getElementById('btn-print-receipt').addEventListener('click', () => window.print());
    document.getElementById('receipt-modal').addEventListener('click', (e) => {
        if (e.target.id === 'receipt-modal') {
            closeReceiptModal();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeReceiptModal();
        }
    });
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        },
        ...options
    });

    let data = null;
    const text = await response.text();
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = { message: text };
        }
    }

    if (!response.ok) {
        const err = new Error((data && data.message) || `Request failed with status ${response.status}`);
        err.status = response.status;
        err.payload = data;
        throw err;
    }

    return data;
}

async function refreshAll(silent) {
    try {
        await Promise.all([
            fetchDashboard(),
            fetchAllSlotsSnapshot(),
            fetchSlots(),
            fetchTickets()
        ]);
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        document.getElementById('last-updated').textContent = `Updated ${nowStr}`;
    } catch (err) {
        if (!silent) {
            showToast(err.message || 'Unable to sync data from server.', 'error');
        }
        document.getElementById('last-updated').textContent = 'Connection error';
    }
}

async function fetchDashboard() {
    const data = await apiRequest('/api/dashboard');
    state.dashboard = data;
    renderDashboard(data);
    updateZoneAvailabilityHint();
}

async function fetchAllSlotsSnapshot() {
    state.allSlots = await apiRequest('/api/slots');
    renderQuickPicks();
    updateCheckoutPreview();
}

async function fetchSlots() {
    const params = new URLSearchParams();
    if (state.slotZoneFilter && state.slotZoneFilter !== 'ALL') {
        params.set('zone', state.slotZoneFilter);
    }
    if (state.slotStatusFilter && state.slotStatusFilter !== 'ALL') {
        params.set('status', state.slotStatusFilter);
    }
    const query = params.toString() ? `?${params.toString()}` : '';
    state.filteredSlots = await apiRequest(`/api/slots${query}`);
    renderSlotGrid(state.filteredSlots);
}

async function fetchTickets() {
    const query = state.ticketStatusFilter && state.ticketStatusFilter !== 'ALL'
        ? `?status=${encodeURIComponent(state.ticketStatusFilter)}`
        : '';
    state.allTickets = await apiRequest(`/api/tickets${query}`);
    renderTicketsTable();
}

/* ---------- Rendering: Dashboard & Zones ---------- */
function renderDashboard(d) {
    document.getElementById('kpi-total').textContent = d.totalSlots;
    document.getElementById('kpi-available').textContent = d.availableSlots;
    document.getElementById('kpi-occupied').textContent = d.occupiedSlots;
    document.getElementById('kpi-revenue').textContent = formatCurrency(d.revenueToday);

    const occupancyPct = d.totalSlots > 0 ? Math.round((d.occupiedSlots / d.totalSlots) * 100) : 0;
    const zoneCount = (d.zoneSummaries || []).length;
    document.getElementById('kpi-total-meta').textContent = `Across ${zoneCount} configured zone${zoneCount === 1 ? '' : 's'}`;
    document.getElementById('kpi-available-meta').textContent = `${100 - occupancyPct}% capacity open`;
    document.getElementById('kpi-occupied-meta').textContent = `${occupancyPct}% occupied (${d.activeTickets} active ticket${d.activeTickets === 1 ? '' : 's'})`;
    document.getElementById('kpi-revenue-meta').textContent = `${d.completedToday} completed check-out${d.completedToday === 1 ? '' : 's'} today`;

    const strip = document.getElementById('zone-strip');
    strip.innerHTML = (d.zoneSummaries || []).map((z) => {
        const pct = z.totalSlots > 0 ? Math.round((z.occupiedSlots / z.totalSlots) * 100) : 0;
        const isFull = z.availableSlots === 0;
        const isActive = state.slotZoneFilter === z.zone;
        return `
            <button type="button" class="zone-card ${isActive ? 'active-filter' : ''}" data-zone-card="${escapeHtml(z.zone)}">
                <div class="zone-card-head">
                    <span class="zone-title">${escapeHtml(z.zone)}</span>
                    <span class="zone-rate">${formatCurrency(z.hourlyRate)}/hr</span>
                </div>
                <div class="zone-bar-track">
                    <div class="zone-bar-fill ${isFull ? 'full' : ''}" style="width: ${pct}%"></div>
                </div>
                <div class="zone-stats">
                    <span><strong>${z.availableSlots}</strong> of ${z.totalSlots} available</span>
                    <span>${isFull ? 'FULL' : `${pct}% used`}</span>
                </div>
            </button>
        `;
    }).join('');

    strip.querySelectorAll('.zone-card').forEach((card) => {
        card.addEventListener('click', () => {
            const zone = card.dataset.zoneCard;
            state.slotZoneFilter = state.slotZoneFilter === zone ? 'ALL' : zone;
            syncZoneFilterUI();
            fetchSlots();
        });
    });
}

function syncZoneFilterUI() {
    document.querySelectorAll('#slot-zone-filters .filter-chip').forEach((chip) => {
        chip.classList.toggle('active', chip.dataset.zone === state.slotZoneFilter);
    });
    document.querySelectorAll('.zone-card').forEach((card) => {
        card.classList.toggle('active-filter', card.dataset.zoneCard === state.slotZoneFilter);
    });
}

/* ---------- Rendering: Color-Coded Slot Grid ---------- */
function renderSlotGrid(slots) {
    const grid = document.getElementById('slot-grid');
    if (!slots || slots.length === 0) {
        grid.innerHTML = `<div class="empty-state">No parking slots match the selected filters.</div>`;
        return;
    }

    grid.innerHTML = slots.map((slot) => {
        const isOccupied = slot.status === 'OCCUPIED';
        const isEV = slot.zone === 'EV Charging';
        const footerHtml = isOccupied
            ? `
                <div class="slot-plate">${escapeHtml(slot.activeVehicleNumber || 'Parked')}</div>
                <div class="slot-subtext">${escapeHtml(slot.activeOwnerName || '')}${slot.entryTime ? ` · ${formatDurationShort(slot.entryTime)}` : ''}</div>
              `
            : `<div class="slot-cta">Available · Click to park</div>`;

        return `
            <button type="button" class="slot-tile ${isOccupied ? 'occupied' : 'available'}" data-slot-code="${escapeHtml(slot.slotCode)}" data-slot-zone="${escapeHtml(slot.zone)}" data-slot-status="${escapeHtml(slot.status)}" data-vehicle="${escapeHtml(slot.activeVehicleNumber || '')}">
                <div class="slot-head">
                    <span class="slot-code">${escapeHtml(slot.slotCode)}</span>
                    <span class="status-badge ${isOccupied ? 'badge-occupied' : 'badge-available'}">
                        ${isOccupied ? 'Occupied' : 'Free'}
                    </span>
                </div>
                <div class="slot-zone-row">
                    <span class="zone-tag ${isEV ? 'ev' : ''}">
                        ${getZoneIcon(slot.zone)}
                        ${escapeHtml(slot.zone)}
                    </span>
                    <span class="slot-rate">${formatCurrency(slot.hourlyRate)}/h</span>
                </div>
                <div class="slot-footer">
                    ${footerHtml}
                </div>
            </button>
        `;
    }).join('');

    grid.querySelectorAll('.slot-tile').forEach((tile) => {
        tile.addEventListener('click', () => {
            if (tile.dataset.slotStatus === 'OCCUPIED') {
                const target = tile.dataset.vehicle || tile.dataset.slotCode;
                prefillCheckout(target);
            } else {
                const zone = tile.dataset.slotZone;
                switchOpsTab('checkin');
                document.getElementById('ci-zone').value = zone;
                document.getElementById('ci-type').value = zone;
                updateZoneAvailabilityHint();
                document.getElementById('operations-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
                setTimeout(() => document.getElementById('ci-vehicle').focus(), 200);
            }
        });
    });
}

function getZoneIcon(zone) {
    if (zone === 'EV Charging') {
        return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>`;
    }
    if (zone === '2-Wheeler') {
        return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="17.5" r="3"></circle><circle cx="18.5" cy="17.5" r="3"></circle><path d="M8.5 17.5h7l-2-7h-4l-1.5 3.5"></path><path d="M12 6h3.5l2 4.5"></path></svg>`;
    }
    return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 16h14M6 12l2-5h8l2 5M4 16v2a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-2m10 0v2a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-2"></path></svg>`;
}

/* ---------- Operations Panel: Tabs, Hints, Check-In, Check-Out ---------- */
function switchOpsTab(tab) {
    const isCheckIn = tab === 'checkin';
    document.getElementById('tab-checkin').classList.toggle('active', isCheckIn);
    document.getElementById('tab-checkin').setAttribute('aria-selected', String(isCheckIn));
    document.getElementById('tab-checkout').classList.toggle('active', !isCheckIn);
    document.getElementById('tab-checkout').setAttribute('aria-selected', String(!isCheckIn));

    document.getElementById('panel-checkin').hidden = !isCheckIn;
    document.getElementById('panel-checkout').hidden = isCheckIn;
}

function updateZoneAvailabilityHint() {
    const hint = document.getElementById('zone-availability-hint');
    const selectedZone = document.getElementById('ci-zone').value;
    if (!state.dashboard || !state.dashboard.zoneSummaries) {
        hint.textContent = `Rate: ${formatCurrency(ZONE_RATES[selectedZone] || 0)}/hr`;
        hint.classList.remove('full');
        return;
    }

    const summary = state.dashboard.zoneSummaries.find((z) => z.zone === selectedZone);
    if (!summary) return;

    if (summary.availableSlots === 0) {
        hint.textContent = `${summary.zone} is currently FULL (0/${summary.totalSlots} slots free).`;
        hint.classList.add('full');
    } else {
        hint.textContent = `${summary.availableSlots} of ${summary.totalSlots} slots free in ${summary.zone} · ${formatCurrency(summary.hourlyRate)}/hr`;
        hint.classList.remove('full');
    }
}

async function handleCheckIn(e) {
    e.preventDefault();
    const alertBox = document.getElementById('checkin-alert');
    const submitBtn = document.getElementById('btn-submit-checkin');
    hideInlineAlert(alertBox);

    const payload = {
        vehicleNumber: document.getElementById('ci-vehicle').value.trim().toUpperCase(),
        ownerName: document.getElementById('ci-owner').value.trim(),
        phone: document.getElementById('ci-phone').value.trim(),
        zone: document.getElementById('ci-zone').value,
        vehicleType: document.getElementById('ci-type').value
    };

    if (!payload.vehicleNumber || !payload.ownerName || !payload.phone) {
        showInlineAlert(alertBox, 'Please fill in vehicle number, owner name, and phone number.', 'error');
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Assigning Slot...';

    try {
        const ticket = await apiRequest('/api/tickets/checkin', {
            method: 'POST',
            body: JSON.stringify(payload)
        });

        showInlineAlert(
            alertBox,
            `Assigned slot ${ticket.slotCode} (${ticket.zone}) — Ticket ${ticket.ticketCode}`,
            'success'
        );
        showToast(`Checked in ${ticket.vehicleNumber} to slot ${ticket.slotCode}.`, 'success');
        document.getElementById('checkin-form').reset();
        document.getElementById('ci-zone').value = ticket.zone;
        document.getElementById('ci-type').value = ticket.zone;
        await refreshAll(true);
    } catch (err) {
        const msg = err.message || 'Check-in failed.';
        showInlineAlert(alertBox, msg, 'error');
        showToast(msg, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Assign Slot & Check In';
    }
}

function renderQuickPicks() {
    const container = document.getElementById('checkout-quick-picks');
    const occupied = state.allSlots.filter((s) => s.status === 'OCCUPIED' && s.activeVehicleNumber);
    if (occupied.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = occupied.slice(0, 6).map((s) => `
        <button type="button" class="quick-pick-btn" data-pick="${escapeHtml(s.activeVehicleNumber)}" title="Slot ${escapeHtml(s.slotCode)}">
            ${escapeHtml(s.slotCode)}: ${escapeHtml(s.activeVehicleNumber)}
        </button>
    `).join('');

    container.querySelectorAll('.quick-pick-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.getElementById('co-identifier').value = btn.dataset.pick;
            hideInlineAlert(document.getElementById('checkout-alert'));
            updateCheckoutPreview();
        });
    });
}

function prefillCheckout(identifier) {
    switchOpsTab('checkout');
    document.getElementById('co-identifier').value = identifier;
    hideInlineAlert(document.getElementById('checkout-alert'));
    updateCheckoutPreview();
    document.getElementById('operations-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateCheckoutPreview() {
    const preview = document.getElementById('checkout-preview');
    const query = document.getElementById('co-identifier').value.trim().replace(/\s+/g, '').toUpperCase();
    if (!query) {
        preview.hidden = true;
        return;
    }

    const match = state.allSlots.find((s) =>
        s.status === 'OCCUPIED' &&
        ((s.activeVehicleNumber && s.activeVehicleNumber.toUpperCase() === query) ||
         (s.slotCode && s.slotCode.toUpperCase() === query))
    );

    if (!match) {
        preview.hidden = true;
        return;
    }

    const billing = calculateEstimatedBilling(match.entryTime, match.hourlyRate);
    preview.hidden = false;
    preview.innerHTML = `
        <div class="preview-row"><span>Ticket / Slot</span><strong>${escapeHtml(match.activeTicketCode || '')} · ${escapeHtml(match.slotCode)}</strong></div>
        <div class="preview-row"><span>Vehicle / Owner</span><strong>${escapeHtml(match.activeVehicleNumber || '')} · ${escapeHtml(match.activeOwnerName || '')}</strong></div>
        <div class="preview-row"><span>Zone / Rate</span><strong>${escapeHtml(match.zone)} (${formatCurrency(match.hourlyRate)}/hr)</strong></div>
        <div class="preview-row"><span>Entry Time</span><strong>${formatDateTime(match.entryTime)}</strong></div>
        <div class="preview-row"><span>Est. Duration</span><strong>${billing.minutes} min (${billing.billedHours} hr billed)</strong></div>
        <div class="preview-row preview-total"><span>Estimated Total</span><strong>${formatCurrency(billing.fee)}</strong></div>
    `;
}

async function handleCheckOut(e) {
    e.preventDefault();
    const alertBox = document.getElementById('checkout-alert');
    const submitBtn = document.getElementById('btn-submit-checkout');
    hideInlineAlert(alertBox);

    const identifier = document.getElementById('co-identifier').value.trim().replace(/\s+/g, '').toUpperCase();
    if (!identifier) {
        showInlineAlert(alertBox, 'Enter an active vehicle number or slot code.', 'error');
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Processing Payment...';

    try {
        const receipt = await apiRequest(`/api/tickets/checkout/${encodeURIComponent(identifier)}`, {
            method: 'POST'
        });

        state.lastReceipt = receipt;
        document.getElementById('co-identifier').value = '';
        document.getElementById('checkout-preview').hidden = true;

        const banner = document.getElementById('last-receipt-banner');
        banner.hidden = false;
        banner.innerHTML = `
            <span>Paid <strong>${formatCurrency(receipt.feeAmount)}</strong> for ${escapeHtml(receipt.vehicleNumber)} (${escapeHtml(receipt.slotCode)} freed)</span>
            <button type="button" class="link-btn" id="btn-reopen-receipt">View Receipt</button>
        `;
        document.getElementById('btn-reopen-receipt').addEventListener('click', () => openReceiptModal(state.lastReceipt));

        showToast(`Checked out ${receipt.vehicleNumber}. Fee collected: ${formatCurrency(receipt.feeAmount)}.`, 'success');
        openReceiptModal(receipt);
        await refreshAll(true);
    } catch (err) {
        const msg = err.message || 'Check-out failed.';
        showInlineAlert(alertBox, msg, 'error');
        showToast(msg, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Complete Check-Out & Record Payment';
    }
}

/* ---------- Rendering: Tickets & History Table ---------- */
function renderTicketsTable() {
    const tbody = document.getElementById('tickets-tbody');
    const q = state.ticketSearchQuery;

    const filtered = state.allTickets.filter((t) => {
        if (!q) return true;
        return [t.ticketCode, t.vehicleNumber, t.ownerName, t.phone, t.slotCode, t.zone, t.status]
            .some((val) => val && String(val).toLowerCase().includes(q));
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" class="table-empty">No tickets match the current filter.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map((t) => {
        const isActive = t.status === 'ACTIVE';
        let durationFeeHtml = '';
        if (isActive) {
            const est = calculateEstimatedBilling(t.entryTime, t.hourlyRate);
            durationFeeHtml = `<div class="cell-fee">${formatCurrency(est.fee)} <span style="font-weight:400;color:#64748b">(est.)</span></div><div class="cell-sub">${formatDurationShort(t.entryTime)} elapsed</div>`;
        } else {
            const billing = calculateBillingBetween(t.entryTime, t.exitTime, t.hourlyRate);
            durationFeeHtml = `<div class="cell-fee">${formatCurrency(t.feeAmount)}</div><div class="cell-sub">${billing.billedHours} hr billed (${billing.minutes}m)</div>`;
        }

        const actionHtml = isActive
            ? `<button type="button" class="btn btn-secondary btn-sm" data-checkout-vehicle="${escapeHtml(t.vehicleNumber)}">Check Out</button>`
            : `<button type="button" class="btn btn-secondary btn-sm" data-view-ticket-id="${t.id}">Receipt</button>`;

        return `
            <tr>
                <td class="cell-mono">${escapeHtml(t.ticketCode)}</td>
                <td class="cell-mono">${escapeHtml(t.vehicleNumber)}</td>
                <td>
                    <div>${escapeHtml(t.ownerName)}</div>
                    <div class="cell-sub">${escapeHtml(t.phone)}</div>
                </td>
                <td>
                    <div class="cell-mono">${escapeHtml(t.slotCode)}</div>
                    <div class="cell-sub">${escapeHtml(t.zone)} · ${formatCurrency(t.hourlyRate)}/hr</div>
                </td>
                <td class="cell-time">${formatDateTime(t.entryTime)}</td>
                <td class="cell-time">${t.exitTime ? formatDateTime(t.exitTime) : '—'}</td>
                <td>${durationFeeHtml}</td>
                <td>
                    <span class="status-badge ${isActive ? 'badge-active' : 'badge-completed'}">
                        ${escapeHtml(t.status)}
                    </span>
                </td>
                <td class="text-right">${actionHtml}</td>
            </tr>
        `;
    }).join('');

    tbody.querySelectorAll('button[data-checkout-vehicle]').forEach((btn) => {
        btn.addEventListener('click', () => prefillCheckout(btn.dataset.checkoutVehicle));
    });

    tbody.querySelectorAll('button[data-view-ticket-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const ticket = state.allTickets.find((item) => String(item.id) === btn.dataset.viewTicketId);
            if (!ticket) return;
            const billing = calculateBillingBetween(ticket.entryTime, ticket.exitTime, ticket.hourlyRate);
            openReceiptModal({
                ticketCode: ticket.ticketCode,
                vehicleNumber: ticket.vehicleNumber,
                ownerName: ticket.ownerName,
                phone: ticket.phone,
                slotCode: ticket.slotCode,
                zone: ticket.zone,
                vehicleType: ticket.vehicleType,
                hourlyRate: ticket.hourlyRate,
                entryTime: ticket.entryTime,
                exitTime: ticket.exitTime,
                minutesParked: billing.minutes,
                billedHours: billing.billedHours,
                feeAmount: ticket.feeAmount,
                paymentStatus: 'PAID'
            });
        });
    });
}

/* ---------- Receipt Modal ---------- */
function openReceiptModal(receipt) {
    if (!receipt) return;
    const body = document.getElementById('receipt-body');
    body.innerHTML = `
        <div class="receipt-brand">
            <strong>Parking Management System</strong>
            <span>Official Parking &amp; Payment Receipt</span>
            <div><span class="receipt-paid-pill">${escapeHtml(receipt.paymentStatus || 'PAID')}</span></div>
        </div>
        <hr class="receipt-divider">
        <div class="receipt-row"><span class="label">Ticket Code</span><span class="value mono">${escapeHtml(receipt.ticketCode)}</span></div>
        <div class="receipt-row"><span class="label">Vehicle Number</span><span class="value mono">${escapeHtml(receipt.vehicleNumber)}</span></div>
        <div class="receipt-row"><span class="label">Owner</span><span class="value">${escapeHtml(receipt.ownerName)}</span></div>
        <div class="receipt-row"><span class="label">Phone</span><span class="value">${escapeHtml(receipt.phone)}</span></div>
        <hr class="receipt-divider">
        <div class="receipt-row"><span class="label">Slot / Zone</span><span class="value"><span class="mono">${escapeHtml(receipt.slotCode)}</span> · ${escapeHtml(receipt.zone)}</span></div>
        <div class="receipt-row"><span class="label">Entry Time</span><span class="value">${formatDateTime(receipt.entryTime)}</span></div>
        <div class="receipt-row"><span class="label">Exit Time</span><span class="value">${formatDateTime(receipt.exitTime)}</span></div>
        <div class="receipt-row"><span class="label">Duration Parked</span><span class="value">${receipt.minutesParked} min</span></div>
        <div class="receipt-row"><span class="label">Billing Rule</span><span class="value">${receipt.billedHours} hr × ${formatCurrency(receipt.hourlyRate)}/hr</span></div>
        <div class="receipt-total-row">
            <span>Total Amount Paid</span>
            <strong>${formatCurrency(receipt.feeAmount)}</strong>
        </div>
        <p class="receipt-note">Slot ${escapeHtml(receipt.slotCode)} has been released and marked AVAILABLE.</p>
    `;
    document.getElementById('receipt-modal').hidden = false;
}

function closeReceiptModal() {
    document.getElementById('receipt-modal').hidden = true;
}

/* ---------- Utilities ---------- */
function parseLocalTimestamp(value) {
    if (!value) return null;
    if (Array.isArray(value)) {
        const [y, m, d, hh = 0, mm = 0, ss = 0] = value;
        return new Date(y, m - 1, d, hh, mm, ss);
    }
    return new Date(value);
}

function formatDateTime(value) {
    const dt = parseLocalTimestamp(value);
    if (!dt || Number.isNaN(dt.getTime())) return '—';
    return dt.toLocaleString([], {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatDurationShort(entryValue) {
    const entry = parseLocalTimestamp(entryValue);
    if (!entry || Number.isNaN(entry.getTime())) return '';
    const mins = Math.max(0, Math.floor((Date.now() - entry.getTime()) / 60000));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function calculateEstimatedBilling(entryValue, hourlyRate) {
    return calculateBillingBetween(entryValue, new Date(), hourlyRate);
}

function calculateBillingBetween(entryValue, exitValue, hourlyRate) {
    const entry = parseLocalTimestamp(entryValue);
    const exit = parseLocalTimestamp(exitValue) || new Date();
    if (!entry || Number.isNaN(entry.getTime()) || Number.isNaN(exit.getTime())) {
        return { minutes: 0, billedHours: 1, fee: Number(hourlyRate || 0) };
    }
    const seconds = Math.max(0, Math.floor((exit.getTime() - entry.getTime()) / 1000));
    const minutes = Math.floor(seconds / 60);
    const billedHours = Math.max(1, Math.ceil(seconds / 3600));
    return {
        minutes,
        billedHours,
        fee: billedHours * Number(hourlyRate || 0)
    };
}

function formatCurrency(amount) {
    const num = Number(amount || 0);
    return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function showInlineAlert(el, message, type) {
    el.hidden = false;
    el.textContent = message;
    el.className = `inline-alert ${type === 'success' ? 'success' : ''}`;
}

function hideInlineAlert(el) {
    el.hidden = true;
    el.textContent = '';
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span>${escapeHtml(message)}</span>
        <button type="button" class="toast-close" aria-label="Dismiss">&times;</button>
    `;
    toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
}

function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
