// ================= ADMIN AUTHENTICATION GUARD =================
(async function verifyAdminAccess() {
    try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        const user = data && data.user;
        const email = user && (user.email || '').toLowerCase().trim();
        const isAdminEmail = email === 'admin@carnow.com' || email.endsWith('@carnow.com');
        const isAdminRole  = user && user.role === 'admin';

        if (!isAdminRole || !isAdminEmail) {
            window.location.replace('/?error=unauthorized');
            return;
        }

        // Populate sidebar admin user info dynamically
        const adminUserInfo = document.querySelector('.admin-user-info');
        const adminAvatar = document.querySelector('.admin-avatar');
        if (adminUserInfo && user) {
            adminUserInfo.innerHTML = `
                <strong>${escapeHtml(user.name || 'Admin')}</strong>
                <span>${escapeHtml(user.email || 'admin@carnow.com')}</span>
            `;
        }
        if (adminAvatar && user.name) {
            adminAvatar.textContent = user.name.charAt(0).toUpperCase();
        }

        // Authorized: Reveal page smoothly
        document.body.style.opacity = '1';
    } catch (err) {
        window.location.replace('/?error=unauthorized');
    }
})();

// ================= DOM ELEMENTS: CARS =================
const carModal = document.getElementById('carModal');
const openAddModalBtn = document.getElementById('openAddModalBtn');
const closeCarModal = document.getElementById('closeCarModal');
const carForm = document.getElementById('carForm');
const rentalTableBody = document.getElementById('rentalTableBody');
const modalTitle = document.getElementById('modalTitle');
const modalSubtitle = document.getElementById('modalSubtitle');

const carIdInput = document.getElementById('carId');
const carTitleInput = document.getElementById('carTitle');
const carTypeInput = document.getElementById('carType');
const carTransmissionInput = document.getElementById('carTransmission');
const carPriceInput = document.getElementById('carPrice');
const carImageInput = document.getElementById('carImage');
const carImageFileInput = document.getElementById('carImageFile');
const uploadStatusText = document.getElementById('uploadStatusText');
const imagePreviewBox = document.getElementById('imagePreviewBox');
const imagePreviewImg = document.getElementById('imagePreviewImg');

const totalCarsCount = document.getElementById('totalCarsCount');
const avgPrice = document.getElementById('avgPrice');
const rentalStatusCount = document.getElementById('rentalStatusCount');
const carsTabCount = document.getElementById('carsTabCount');

// ================= DOM ELEMENTS: BOOKINGS =================
const tabBtnCars = document.getElementById('tabBtnCars');
const tabBtnBookings = document.getElementById('tabBtnBookings');
const sectionCars = document.getElementById('sectionCars');
const sectionBookings = document.getElementById('sectionBookings');
const pendingBookingsBadge = document.getElementById('pendingBookingsBadge');

const pendingAttentionBanner = document.getElementById('pendingAttentionBanner');
const pendingBannerCount = document.getElementById('pendingBannerCount');

const statPendingCount = document.getElementById('statPendingCount');
const statConfirmedCount = document.getElementById('statConfirmedCount');
const statTotalCount = document.getElementById('statTotalCount');
const statRevenue = document.getElementById('statRevenue');
const bookingsStatusCount = document.getElementById('bookingsStatusCount');
const bookingsTableBody = document.getElementById('bookingsTableBody');

const cancelBookingModal = document.getElementById('cancelBookingModal');
const closeCancelModal = document.getElementById('closeCancelModal');
const cancelBookingForm = document.getElementById('cancelBookingForm');
const cancelBookingId = document.getElementById('cancelBookingId');
const cancelReasonInput = document.getElementById('cancelReasonInput');
const cancelModalSubtitle = document.getElementById('cancelModalSubtitle');
const toastContainer = document.getElementById('toastContainer');

let rentalsList = [];
let currentCategoryFilter = 'all';

let bookingsList = [];
let currentBookingFilter = 'all';

// ================= TOAST NOTIFICATION =================
function showToast(message, type = 'success') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `admin-toast ${type}`;
    const icon = type === 'success' ? 'bx-check-circle' : 'bx-error-circle';
    toast.innerHTML = `<i class="bx ${icon}"></i> <span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3200);
}

// ================= SIDEBAR & TOPBAR NAVIGATION =================
const adminSidebar = document.getElementById('adminSidebar');
const sidebarToggleBtn = document.getElementById('sidebarToggleBtn');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const sidebarAddCarBtn = document.getElementById('sidebarAddCarBtn');
const topbarPageTitle = document.getElementById('topbarPageTitle');

function closeMobileSidebar() {
    if (adminSidebar) adminSidebar.classList.remove('open');
    if (sidebarOverlay) sidebarOverlay.classList.remove('active');
}

if (sidebarToggleBtn) {
    sidebarToggleBtn.addEventListener('click', () => {
        adminSidebar.classList.toggle('open');
        sidebarOverlay.classList.toggle('active');
    });
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', closeMobileSidebar);
}

tabBtnCars.addEventListener('click', () => {
    tabBtnCars.classList.add('active');
    tabBtnBookings.classList.remove('active');
    sectionCars.style.display = 'block';
    sectionBookings.style.display = 'none';
    if (topbarPageTitle) topbarPageTitle.textContent = 'Fleet Vehicles Management';
    closeMobileSidebar();
});

tabBtnBookings.addEventListener('click', () => {
    tabBtnBookings.classList.add('active');
    tabBtnCars.classList.remove('active');
    sectionCars.style.display = 'none';
    sectionBookings.style.display = 'block';
    if (topbarPageTitle) topbarPageTitle.textContent = 'Customer Bookings & Reservations';
    closeMobileSidebar();
    loadBookings();
});

if (sidebarAddCarBtn) {
    sidebarAddCarBtn.addEventListener('click', () => {
        tabBtnCars.click();
        openAddModalBtn.click();
    });
}

// ================= REFRESH BUTTONS =================
const adminRefreshBtn = document.getElementById('adminRefreshBtn');
const refreshBookingsBtn = document.getElementById('refreshBookingsBtn');

async function triggerRefresh(btn) {
    if (!btn) return;
    const icon = btn.querySelector('i');
    if (icon) icon.classList.add('bx-spin');
    btn.disabled = true;

    try {
        await Promise.all([loadRentals(), loadBookings()]);
        showToast('All bookings & fleet data refreshed!');
    } catch (err) {
        showToast('Failed to refresh data. Check server connection.', 'error');
    } finally {
        setTimeout(() => {
            if (icon) icon.classList.remove('bx-spin');
            btn.disabled = false;
        }, 500);
    }
}

if (adminRefreshBtn) {
    adminRefreshBtn.addEventListener('click', () => triggerRefresh(adminRefreshBtn));
}

if (refreshBookingsBtn) {
    refreshBookingsBtn.addEventListener('click', () => triggerRefresh(refreshBookingsBtn));
}

// Setup Category Filter buttons for Cars
document.querySelectorAll('.cat-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.cat-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategoryFilter = btn.getAttribute('data-filter');
        renderTable();
    });
});

// Setup Booking Filter buttons
document.querySelectorAll('.booking-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.booking-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentBookingFilter = btn.getAttribute('data-filter');
        renderBookingsTable();
    });
});

// Setup Reason Chips
document.querySelectorAll('.reason-chip').forEach(chip => {
    chip.addEventListener('click', () => {
        document.querySelectorAll('.reason-chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        cancelReasonInput.value = chip.getAttribute('data-reason');
    });
});

// ================= CAR IMAGE PREVIEWS =================
carImageFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        uploadStatusText.textContent = file.name;
        const reader = new FileReader();
        reader.onload = function(evt) {
            imagePreviewImg.src = evt.target.result;
            imagePreviewBox.style.display = 'block';
        };
        reader.readAsDataURL(file);
    } else {
        uploadStatusText.textContent = 'Choose image from device';
        imagePreviewBox.style.display = 'none';
    }
});

carImageInput.addEventListener('input', () => {
    if (carImageInput.value.trim() && !carImageFileInput.files.length) {
        imagePreviewImg.src = carImageInput.value.trim();
        imagePreviewBox.style.display = 'block';
    } else if (!carImageFileInput.files.length) {
        imagePreviewBox.style.display = 'none';
    }
});

// ================= RENTALS API & RENDERING =================
async function loadRentals() {
    try {
        const response = await fetch('/api/rentals');
        rentalsList = await response.json();
        renderTable();
        updateStats();
    } catch (err) {
        console.error('Failed to load rentals:', err);
    }
}

function renderTable() {
    const filteredList = currentCategoryFilter === 'all' 
        ? rentalsList 
        : rentalsList.filter(car => (car.type || '').toLowerCase() === currentCategoryFilter.toLowerCase());

    if (!filteredList.length) {
        rentalTableBody.innerHTML = `
            <tr>
                <td colspan="6">
                    <div class="empty-state">
                        <i class="bx bx-car"></i>
                        <p>No rental cars found.</p>
                    </div>
                </td>
            </tr>
        `;
        rentalStatusCount.textContent = `Showing 0 of ${rentalsList.length} cars`;
        return;
    }

    rentalStatusCount.textContent = currentCategoryFilter === 'all'
        ? `Showing ${rentalsList.length} cars`
        : `Showing ${filteredList.length} of ${rentalsList.length} cars (${currentCategoryFilter})`;

    rentalTableBody.innerHTML = filteredList.map(car => `
        <tr>
            <td class="car-title-cell">${escapeHtml(car.title)}</td>
            <td><span class="car-type-badge">${escapeHtml(car.type)}</span></td>
            <td>${escapeHtml(car.transmission)}</td>
            <td class="price-cell">$${car.price} / day</td>
            <td>
                <img src="${car.image}" alt="${escapeHtml(car.title)}" class="img-preview" onerror="this.src='images/rental-1.png'">
            </td>
            <td>
                <div class="action-btns">
                    <button class="edit-btn" onclick="openEditModal(${car.id})" title="Edit Car">
                        <i class="bx bx-edit"></i>
                    </button>
                    <button class="delete-btn" onclick="deleteCar(${car.id})" title="Delete Car">
                        <i class="bx bx-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function updateStats() {
    totalCarsCount.textContent = rentalsList.length;
    if (carsTabCount) carsTabCount.textContent = rentalsList.length;

    if (rentalsList.length > 0) {
        const sum = rentalsList.reduce((acc, car) => acc + Number(car.price), 0);
        const avg = Math.round(sum / rentalsList.length);
        avgPrice.textContent = `$${avg}`;
    } else {
        avgPrice.textContent = '$0';
    }
}

// Modal Car Add/Edit
openAddModalBtn.addEventListener('click', () => {
    carForm.reset();
    carIdInput.value = '';
    uploadStatusText.textContent = 'Choose image from device';
    imagePreviewBox.style.display = 'none';
    modalTitle.innerHTML = 'Add <span>Car</span>';
    modalSubtitle.textContent = 'Add a new car to the rental database';
    carModal.classList.add('active');
});

closeCarModal.addEventListener('click', () => carModal.classList.remove('active'));
carModal.addEventListener('click', (e) => {
    if (e.target === carModal) carModal.classList.remove('active');
});

window.openEditModal = function(id) {
    const car = rentalsList.find(c => c.id === id);
    if (!car) return;

    carForm.reset();
    carIdInput.value = car.id;
    carTitleInput.value = car.title;
    carTypeInput.value = car.type;
    carTransmissionInput.value = car.transmission;
    carPriceInput.value = car.price;
    carImageInput.value = car.image;

    uploadStatusText.textContent = 'Choose new image (optional)';
    imagePreviewImg.src = car.image;
    imagePreviewBox.style.display = 'block';

    modalTitle.innerHTML = 'Edit <span>Car</span>';
    modalSubtitle.textContent = `Update details for ${car.title}`;
    carModal.classList.add('active');
};

window.deleteCar = async function(id) {
    if (!confirm('Are you sure you want to remove this car?')) return;

    try {
        const response = await fetch(`/api/rentals/${id}`, { method: 'DELETE' });
        if (response.ok) {
            showToast('Vehicle deleted successfully');
            loadRentals();
        } else {
            showToast('Failed to delete car', 'error');
        }
    } catch (err) {
        showToast('Network error while deleting car', 'error');
    }
};

carForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const isEdit = Boolean(carIdInput.value);
    const formData = new FormData();

    formData.append('title', carTitleInput.value.trim());
    formData.append('type', carTypeInput.value.trim());
    formData.append('transmission', carTransmissionInput.value.trim());
    formData.append('price', carPriceInput.value);
    formData.append('image', carImageInput.value.trim());

    if (carImageFileInput.files.length > 0) {
        formData.append('imageFile', carImageFileInput.files[0]);
    } else if (!isEdit && !carImageInput.value.trim()) {
        showToast('Please choose an image file or provide an image path/URL.', 'error');
        return;
    }

    const url = isEdit ? `/api/rentals/${carIdInput.value}` : '/api/rentals';
    const method = isEdit ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method,
            body: formData
        });

        if (response.ok) {
            carModal.classList.remove('active');
            carForm.reset();
            showToast(isEdit ? 'Vehicle updated successfully!' : 'New vehicle added to fleet!');
            loadRentals();
        } else {
            const err = await response.json();
            showToast(err.error || 'Failed to save car', 'error');
        }
    } catch (err) {
        showToast('Network error while saving car', 'error');
    }
});

// ================= BOOKINGS API & RENDERING =================
async function loadBookings() {
    try {
        const response = await fetch('/api/bookings');
        bookingsList = await response.json();
        updateBookingsStats();
        renderBookingsTable();
    } catch (err) {
        console.error('Failed to load bookings:', err);
    }
}

function updateBookingsStats() {
    const pending = bookingsList.filter(b => b.status === 'pending').length;
    const confirmed = bookingsList.filter(b => b.status === 'confirmed').length;
    const total = bookingsList.length;

    const confirmedRevenue = bookingsList
        .filter(b => b.status === 'confirmed')
        .reduce((sum, b) => sum + Number(b.total_price), 0);

    statPendingCount.textContent = pending;
    statConfirmedCount.textContent = confirmed;
    statTotalCount.textContent = total;
    statRevenue.textContent = `$${confirmedRevenue}`;

    if (pending > 0) {
        pendingBookingsBadge.style.display = 'inline-block';
        pendingBookingsBadge.textContent = pending;
        if (pendingAttentionBanner) {
            pendingAttentionBanner.style.display = 'flex';
            pendingBannerCount.textContent = `${pending} Pending Reservation${pending > 1 ? 's' : ''}`;
        }
    } else {
        pendingBookingsBadge.style.display = 'none';
        if (pendingAttentionBanner) {
            pendingAttentionBanner.style.display = 'none';
        }
    }
}

function renderBookingsTable() {
    const filtered = currentBookingFilter === 'all'
        ? bookingsList
        : bookingsList.filter(b => b.status === currentBookingFilter);

    bookingsStatusCount.textContent = currentBookingFilter === 'all'
        ? `Showing ${bookingsList.length} bookings`
        : `Showing ${filtered.length} of ${bookingsList.length} bookings (${currentBookingFilter})`;

    if (!filtered.length) {
        bookingsTableBody.innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <i class="bx bx-calendar"></i>
                        <p>No bookings found in this category.</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    bookingsTableBody.innerHTML = filtered.map(b => {
        let statusBadge = `<span class="admin-status-badge pending"><i class="bx bx-time-five"></i> Pending</span>`;
        if (b.status === 'confirmed') {
            statusBadge = `<span class="admin-status-badge confirmed"><i class="bx bx-check"></i> Confirmed</span>`;
        } else if (b.status === 'cancelled') {
            statusBadge = `
                <div>
                    <span class="admin-status-badge cancelled"><i class="bx bx-x"></i> Cancelled</span>
                    ${b.admin_reason ? `<small class="admin-reason-text" title="${escapeHtml(b.admin_reason)}">Reason: ${escapeHtml(b.admin_reason)}</small>` : ''}
                </div>
            `;
        }

        const pickup = new Date(b.pickup_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        const ret = new Date(b.return_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        const isPendingRow = b.status === 'pending' ? 'booking-row-pending' : '';

        return `
            <tr class="${isPendingRow}">
                <td><strong>#${b.id}</strong></td>
                <td>
                    <div class="customer-cell">
                        <span class="customer-name">${escapeHtml(b.user_name || 'Customer')}</span>
                        <span class="customer-email">${escapeHtml(b.user_email || '')}</span>
                    </div>
                </td>
                <td>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <img src="${b.car_image}" alt="${escapeHtml(b.car_title)}" class="img-preview" onerror="this.src='images/rental-1.png'">
                        <div>
                            <strong>${escapeHtml(b.car_title)}</strong><br>
                            <small style="color: var(--container-color);">${escapeHtml(b.car_type || '')}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <div>
                        <span>${pickup} &rarr; ${ret}</span><br>
                        <small style="color: var(--container-color);">${b.total_days} day${b.total_days > 1 ? 's' : ''} &bull; ${escapeHtml(b.location || 'Main Office')}</small>
                    </div>
                </td>
                <td><strong class="price-cell">$${b.total_price}</strong></td>
                <td>${statusBadge}</td>
                <td>
                    <div class="action-btns">
                        ${b.status === 'pending' ? `
                            <button class="confirm-btn" onclick="confirmBooking(${b.id})" title="Confirm Booking">
                                <i class="bx bx-check"></i>
                            </button>
                        ` : ''}
                        ${b.status !== 'cancelled' ? `
                            <button class="cancel-action-btn" onclick="openCancelModal(${b.id}, '${escapeHtml(b.car_title)}', '${escapeHtml(b.user_name || 'Customer')}')" title="Cancel Booking with Reason">
                                <i class="bx bx-x"></i>
                            </button>
                        ` : ''}
                        <button class="delete-btn" onclick="deleteBooking(${b.id})" title="Delete Record">
                            <i class="bx bx-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Booking Actions
window.confirmBooking = async function(id) {
    try {
        const res = await fetch(`/api/bookings/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'confirmed' })
        });

        if (res.ok) {
            showToast(`Booking #${id} successfully confirmed!`);
            loadBookings();
        } else {
            showToast('Failed to confirm booking.', 'error');
        }
    } catch (err) {
        showToast('Network error while confirming booking.', 'error');
    }
};

window.openCancelModal = function(id, carTitle, userName) {
    cancelBookingId.value = id;
    cancelReasonInput.value = '';
    document.querySelectorAll('.reason-chip').forEach(c => c.classList.remove('selected'));
    cancelModalSubtitle.textContent = `Cancellation for Booking #${id} (${carTitle} for ${userName})`;
    cancelBookingModal.classList.add('active');
};

closeCancelModal.addEventListener('click', () => cancelBookingModal.classList.remove('active'));
cancelBookingModal.addEventListener('click', (e) => {
    if (e.target === cancelBookingModal) cancelBookingModal.classList.remove('active');
});

cancelBookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = cancelBookingId.value;
    const reason = cancelReasonInput.value.trim();

    try {
        const res = await fetch(`/api/bookings/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'cancelled', admin_reason: reason })
        });

        if (res.ok) {
            cancelBookingModal.classList.remove('active');
            showToast(`Booking #${id} cancelled.`);
            loadBookings();
        } else {
            showToast('Failed to cancel booking.', 'error');
        }
    } catch (err) {
        showToast('Network error while cancelling booking.', 'error');
    }
});

window.deleteBooking = async function(id) {
    if (!confirm(`Permanently delete booking record #${id}?`)) return;

    try {
        const res = await fetch(`/api/bookings/${id}`, { method: 'DELETE' });
        if (res.ok) {
            showToast(`Booking record #${id} deleted.`);
            loadBookings();
        } else {
            showToast('Failed to delete booking.', 'error');
        }
    } catch (err) {
        showToast('Network error while deleting booking.', 'error');
    }
};

// ================= LOGOUT & ESCAPE KEY =================
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        carModal.classList.remove('active');
        cancelBookingModal.classList.remove('active');
    }
});

const adminLogoutBtn = document.getElementById('adminLogoutBtn');
if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/';
    });
}

function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.toString().replace(/[&<>"']/g, m => map[m]);
}

// Initial loads
loadRentals();
loadBookings();
