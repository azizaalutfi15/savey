

const DEFAULT_SETTINGS = {
  target: 15000000,
  envelopeCount: 100,
  slotsPerEnvelope: 6
};

// Ambil pengaturan SAVEY yang tersimpan
function loadSettings() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("savey-settings")
    );

    if (
      saved &&
      Number.isInteger(saved.target) &&
      Number.isInteger(saved.envelopeCount) &&
      Number.isInteger(saved.slotsPerEnvelope) &&
      saved.target > 0 &&
      saved.envelopeCount > 0 &&
      saved.slotsPerEnvelope > 0
    ) {
      return saved;
    }
  } catch {
    // Gunakan pengaturan default jika data tidak valid
  }

  return { ...DEFAULT_SETTINGS };
}

let settings = loadSettings();

let TOTAL_ENVELOPES = settings.envelopeCount;
let TARGET = settings.target;

// Sinkronkan kolom Setup dengan pengaturan tersimpan
function syncSetupInputs() {
  const targetInput = document.getElementById("targetInput");
  const envelopeInput = document.getElementById("envelopeCountInput");
  const slotsInput = document.getElementById("slotsPerEnvelopeInput");

  if (targetInput) {
    targetInput.value = settings.target;
  }

  if (envelopeInput) {
    envelopeInput.value = settings.envelopeCount;
  }

  if (slotsInput) {
    slotsInput.value = String(settings.slotsPerEnvelope);
  }
}

syncSetupInputs();

// Pola nominal bawaan SAVEY
const patterns = [
  [10, 15, 20, 25, 30, 50],
  [12, 18, 20, 25, 35, 40],
  [8, 17, 20, 25, 30, 50],
  [15, 15, 20, 25, 35, 40],
  [10, 20, 20, 25, 25, 50],
  [5, 15, 25, 30, 35, 40]
];

// Membuat amplop berdasarkan pengaturan

function createEnvelopes(config, previousEnvelopes = [], previousData = {}) {
  const { target, envelopeCount, slotsPerEnvelope } = config;

  // Ambil nominal yang sudah ditabung dari setiap amplop
  const preserved = {};

  previousEnvelopes.forEach(envelope => {
    const selected = previousData[envelope.id] || [];

    preserved[envelope.id] = selected.map(index =>
      envelope.amounts[index]
    );
  });

  // Hitung total nominal yang sudah ditabung
  const savedTotal = Object.values(preserved)
    .flat()
    .reduce((total, amount) => total + amount, 0);

  // Cek apakah ada tabungan di amplop yang akan dihapus
  const hasSavedInRemovedEnvelope = Object.entries(preserved)
    .some(([id, amounts]) =>
      Number(id) > envelopeCount && amounts.length > 0
    );

  if (hasSavedInRemovedEnvelope) {
    throw new Error(
      "Jumlah amplop tidak boleh dikurangi karena masih ada tabungan di amplop yang akan dihapus."
    );
  }

  // Cek apakah jumlah slot baru cukup untuk setiap amplop lama
  const hasTooManySavedSlots = Object.values(preserved)
    .some(amounts => amounts.length > slotsPerEnvelope);

  if (hasTooManySavedSlots) {
    throw new Error(
      "Jumlah nominal per amplop tidak boleh dikurangi jika masih ada nominal yang sudah ditabung."
    );
  }


  // Hitung jumlah slot yang masih kosong
  const savedSlots = Object.values(preserved)
    .reduce((total, amounts) => total + amounts.length, 0);

  const totalSlots = envelopeCount * slotsPerEnvelope;
  const emptySlots = totalSlots - savedSlots;

  // Pastikan seluruh nominal lama tetap bisa dipertahankan
  if (savedSlots > totalSlots) {
    throw new Error(
      "Jumlah slot baru tidak cukup untuk mempertahankan tabungan lama."
    );
  }

  if (savedTotal > target) {
    throw new Error(
      "Target baru lebih kecil daripada total tabungan yang sudah terkumpul."
    );
  }

  const remainingTarget = target - savedTotal;

  if (
    remainingTarget % 1000 !== 0 ||
    (emptySlots > 0 && remainingTarget < emptySlots * 1000) ||
    (emptySlots === 0 && remainingTarget !== 0)
  ) {
    throw new Error(
      "Target tidak cocok dengan jumlah nominal yang masih kosong. Gunakan kelipatan Rp1.000 dan target yang cukup."
    );
  }


  // Acak pembagian sisa target ke slot yang masih kosong
  const remainingThousands = remainingTarget / 1000;

  // Setiap slot minimal berisi Rp1.000
  const extraThousands = remainingThousands - emptySlots;

  // Buat bobot acak untuk setiap slot
  const weights = Array.from(
    { length: emptySlots },
    () => Math.random() + 0.25
  );

  const totalWeight = weights.reduce(
    (sum, weight) => sum + weight,
    0
  );

  // Bagikan nominal berdasarkan bobot acak
  const allocations = weights.map(weight =>
    Math.floor(extraThousands * weight / totalWeight)
  );

  // Pastikan jumlah akhirnya tetap tepat
  let leftover = extraThousands - allocations.reduce(
    (sum, value) => sum + value,
    0
  );

  const randomOrder = allocations.map((_, index) => index);

for (let i = randomOrder.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));

  [randomOrder[i], randomOrder[j]] = [
    randomOrder[j],
    randomOrder[i]
  ];
}

  for (let i = 0; i < leftover; i++) {
    allocations[randomOrder[i]]++;
  }

for (let i = allocations.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));

  [allocations[i], allocations[j]] = [
    allocations[j],
    allocations[i]
  ];
}

  const randomAmounts = allocations.map(
    amount => (amount + 1) * 1000
  );

  const generatedTotal = randomAmounts.reduce(
  (sum, amount) => sum + amount,
  0
);

if (generatedTotal !== remainingTarget) {
  alert("Terjadi kesalahan saat membuat nominal tabungan. Silakan coba lagi.");
  return null;
}

  let emptyIndex = 0;
  const newSavedData = {};

  const newEnvelopes = Array.from(
    { length: envelopeCount },
    (_, index) => {
      const id = index + 1;
      const oldAmounts = preserved[id] || [];

      const amounts = [...oldAmounts];

      while (amounts.length < slotsPerEnvelope) {
        amounts.push(randomAmounts[emptyIndex]);
        emptyIndex++;
      }

      if (oldAmounts.length > 0) {
        newSavedData[id] = oldAmounts.map(
          (_, savedIndex) => savedIndex
        );
      }

      return { id, amounts };
    }
  );

  return {
    envelopes: newEnvelopes,
    savedData: newSavedData
  };
}


// Ambil data tabungan yang tersimpan
let savedData = {};

let historyData = [];

try {
  historyData = JSON.parse(
    localStorage.getItem("savey-history")
  ) || [];
} catch {
  historyData = [];
}

function saveHistory() {
  localStorage.setItem(
    "savey-history",
    JSON.stringify(historyData)
  );
}


try {
  savedData = JSON.parse(localStorage.getItem("savey-data")) || {};
} catch {
  savedData = {};
}

// Memuat susunan amplop yang pernah disimpan
let envelopes = [];

try {
  const storedEnvelopes = JSON.parse(
    localStorage.getItem("savey-envelopes")
  );

  if (Array.isArray(storedEnvelopes) && storedEnvelopes.length > 0) {
    envelopes = storedEnvelopes;
  }
} catch {
  envelopes = [];
}

// Jika belum ada susunan tersimpan, buat susunan awal
if (envelopes.length === 0) {
  const isDefault =
    settings.target === 15000000 &&
    settings.envelopeCount === 100 &&
    settings.slotsPerEnvelope === 6;

  if (isDefault) {
    // Pertahankan pola nominal SAVEY versi awal
    envelopes = Array.from(
      { length: settings.envelopeCount },
      (_, index) => {
        const pattern = patterns[index % patterns.length];

        const rotated = pattern.map((_, i) =>
          pattern[(i + index) % pattern.length]
        );

        return {
          id: index + 1,
          amounts: rotated.map(value => value * 1000)
        };
      }
    );
  } else {
    const result = createEnvelopes(settings);
    envelopes = result.envelopes;
    savedData = result.savedData;
  }

  localStorage.setItem(
    "savey-envelopes",
    JSON.stringify(envelopes)
  );

  saveData();
}

// Saldo dari challenge sebelumnya
let carriedOverAmount = 0;

try {
  carriedOverAmount = Number(
    localStorage.getItem("savey-carried-over")
  ) || 0;
} catch {
  carriedOverAmount = 0;
}

// Simpan saldo yang dibawa ke challenge baru
function saveCarriedOverAmount() {
  localStorage.setItem(
    "savey-carried-over",
    String(carriedOverAmount)
  );
}

function saveData() {
  localStorage.setItem("savey-data", JSON.stringify(savedData));
}

function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(amount);
}


function getSavedAmount() {
  const currentSaved = Object.entries(savedData).reduce(
    (total, [id, selected]) => {
      const envelope = envelopes.find(
        item => item.id === Number(id)
      );

      if (!envelope || !Array.isArray(selected)) {
        return total;
      }

      const envelopeTotal = selected.reduce((sum, index) => {
        return sum + (envelope.amounts[index] || 0);
      }, 0);

      return total + envelopeTotal;
    },
    0
  );

  return carriedOverAmount + currentSaved;
}


function getCompletedCount() {
  return envelopes.filter(envelope => {
    const selected = savedData[envelope.id] || [];

    return selected.length === settings.slotsPerEnvelope;
  }).length;
}

// Membuat tampilan 100 amplop
const envelopeGrid = document.getElementById("envelopeGrid");

function renderEnvelopes() {
  envelopeGrid.innerHTML = "";

  envelopes.forEach(envelope => {
    const selected = savedData[envelope.id] || [];
    const completed =
      selected.length === settings.slotsPerEnvelope;

    const card = document.createElement("div");
    card.className = "envelope";

    card.innerHTML = `
      <div class="envelope-icon">✉️</div>
      <h3>Envelope ${envelope.id}</h3>
      <p>
        ${completed
          ? "COMPLETED ✓"
          : `${selected.length}/${settings.slotsPerEnvelope} saved`}
      </p>
    `;

    card.addEventListener("click", () => openEnvelope(envelope.id));
    envelopeGrid.appendChild(card);
  });
}

// Membuat popup amplop
const modal = document.createElement("div");
modal.id = "envelopeModal";
modal.className = "modal hidden";
document.body.appendChild(modal);

let activeEnvelope = null;

function openEnvelope(id) {
  activeEnvelope = envelopes.find(item => item.id === id);
  renderModal();
  modal.classList.remove("hidden");
}

function closeEnvelope() {
  modal.classList.add("hidden");
  activeEnvelope = null;
}

function renderModal() {
  if (!activeEnvelope) return;

  const selected = savedData[activeEnvelope.id] || [];
  const completed = selected.length === settings.slotsPerEnvelope

  modal.innerHTML = `
    <div class="modal-content">
      <button class="close-modal" id="closeModal">×</button>

      <div class="modal-icon">💌</div>
      <h2>Envelope ${activeEnvelope.id}</h2>
      <p class="modal-subtitle">Choose your savings amount!</p>

      ${completed ? '<div class="completed-stamp">COMPLETED ✓</div>' : ""}

      <div class="amount-grid">
        ${activeEnvelope.amounts.map((amount, index) => `
          <button
            class="amount-button ${selected.includes(index) ? "selected" : ""}"
            data-index="${index}"
          >
            ${formatRupiah(amount)}
            <span>${selected.includes(index) ? "✓" : "+"}</span>
          </button>
        `).join("")}
      </div>

      <div class="modal-total">
        <span>Saved in this envelope</span>
        <strong>${formatRupiah(
          activeEnvelope.amounts.reduce((sum, amount, index) =>
            sum + (selected.includes(index) ? amount : 0), 0)
        )}</strong>
      </div>

      <p class="modal-hint">Tap again to uncheck a saved amount ♡</p>
    </div>
  `;

  document.getElementById("closeModal")
    .addEventListener("click", closeEnvelope);

  modal.querySelectorAll(".amount-button").forEach(button => {
    button.addEventListener("click", () => {
      toggleAmount(Number(button.dataset.index));
    });
  });
}

function toggleAmount(index) {
  if (!activeEnvelope) return;

  const id = activeEnvelope.id;
  const selected = savedData[id] || [];
  const amount = activeEnvelope.amounts[index];

  const isSelected = selected.includes(index);

  if (isSelected) {
    savedData[id] = selected.filter(item => item !== index);
  } else {
    savedData[id] = [...selected, index];
  }

  historyData.unshift({
    envelope: id,
    amount: amount,
    action: isSelected ? "Removed" : "Added",
    time: new Date().toISOString()
  });

  saveData();
  saveHistory();
  renderModal();
  renderEnvelopes();
  updateDashboard();
  renderHistory();
}


// Tutup popup jika area luar diklik
modal.addEventListener("click", event => {
  if (event.target === modal) closeEnvelope();
});

// Update dashboard
function updateDashboard() {
  const saved = getSavedAmount();
  const completed = getCompletedCount();
  const remaining = TARGET - saved;
  const percentage = (saved / TARGET) * 100;

  document.getElementById("savedAmount").textContent =
    formatRupiah(saved);

  document.getElementById("completedCount").textContent =
  `${completed}/${TOTAL_ENVELOPES}`;

  document.getElementById("remainingAmount").textContent =
    formatRupiah(remaining);

  document.getElementById("goalTarget").textContent =
    formatRupiah(TARGET);

  document.getElementById("progressFill").style.width =
    `${percentage}%`;

  document.getElementById("progressText").textContent =
    `${percentage.toFixed(1)}% tercapai`;
}



function renderHistory() {
  const savedList = document.getElementById("savedHistoryList");
  const cancelledList = document.getElementById("cancelledHistoryList");

  if (!savedList || !cancelledList) return;

  // Membuat tampilan setiap transaksi
  function createHistoryItems(items) {
    if (items.length === 0) {
      return `
        <div class="empty-history">
          <span>🧸</span>
          <p>No activity yet!</p>
          <small>Your activity will appear here.</small>
        </div>
      `;
    }

    return items.map(item => {
      const date = new Date(item.time);

      return `
        <div class="history-item">
          <div class="history-icon">
            ${item.action === "Added" ? "💰" : "↩️"}
          </div>

          <div class="history-info">
            <h4>Envelope ${item.envelope}</h4>
            <p>
              ${date.toLocaleDateString("id-ID")}
              ·
              ${date.toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit"
              })}
            </p>
          </div>

          <div class="history-amount ${item.action.toLowerCase()}">
            <strong>
              ${item.action === "Added" ? "+" : "-"}
              ${formatRupiah(item.amount)}
            </strong>
            <small>${item.action}</small>
          </div>
        </div>
      `;
    }).join("");
  }

  // Pisahkan transaksi berdasarkan aktivitas
  const savedItems = historyData.filter(
    item => item.action === "Added"
  );

  const cancelledItems = historyData.filter(
    item => item.action === "Removed"
  );

  savedList.innerHTML = createHistoryItems(savedItems);
  cancelledList.innerHTML = createHistoryItems(cancelledItems);
}



// NAVIGATION ANTAR HALAMAN

const navButtons = document.querySelectorAll(".nav-button");
const pages = document.querySelectorAll(".page");

navButtons.forEach(button => {
  button.addEventListener("click", () => {
    const targetPage = button.dataset.page;

    // Ganti tombol aktif
    navButtons.forEach(nav => {
      nav.classList.remove("active");
    });

    button.classList.add("active");

    // Ganti halaman
    pages.forEach(page => {
      page.classList.remove("active");
    });

    document.getElementById(targetPage).classList.add("active");

    // Refresh isi halaman
    if (targetPage === "history") {
      renderHistory();
      const clearButton = document.getElementById("clearCancelledHistory");

if (clearButton) {
  clearButton.onclick = resetCancelledHistory;
}
    }

    if (targetPage === "home") {
      updateDashboard();
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  });
});


renderEnvelopes();
updateDashboard();
renderHistory();


function resetCancelledHistory() {
  const confirmed = confirm(
    "Yakin ingin menghapus semua riwayat Cancelled Savings?"
  );

  if (!confirmed) return;

  // Hapus hanya riwayat yang dibatalkan
  historyData = historyData.filter(
    item => item.action !== "Removed"
  );

  saveHistory();
  renderHistory();
}

// ================================
// SAVEY FLEXIBLE - GENERATE PLAN
// ================================

const generateButton = document.getElementById(
  "generateSavingsButton"
);

if (generateButton) {
  generateButton.addEventListener("click", () => {
    const newTarget = Number(
      document.getElementById("targetInput").value
    );

    const newEnvelopeCount = Number(
      document.getElementById("envelopeCountInput").value
    );

    const newSlotsPerEnvelope = Number(
      document.getElementById("slotsPerEnvelopeInput").value
    );

    // Validasi pengaturan
    if (
      !Number.isInteger(newTarget) ||
      newTarget < 1000 ||
      newTarget % 1000 !== 0
    ) {
      alert("Target harus berupa kelipatan Rp1.000.");
      return;
    }

    if (
      !Number.isInteger(newEnvelopeCount) ||
      newEnvelopeCount < 1 ||
      newEnvelopeCount > 500
    ) {
      alert("Jumlah amplop harus antara 1 sampai 500.");
      return;
    }

    if (![3, 6, 10].includes(newSlotsPerEnvelope)) {
      alert("Pilih 3, 6, atau 10 nominal per amplop.");
      return;
    }

    const newSettings = {
      target: newTarget,
      envelopeCount: newEnvelopeCount,
      slotsPerEnvelope: newSlotsPerEnvelope
    };

    try {
      // Buat susunan baru sambil mempertahankan nominal lama
      const result = createEnvelopes(
        newSettings,
        envelopes,
        savedData
      );
      if (!result) {
  return;
}

      // Terapkan pengaturan baru
      settings = newSettings;
      TARGET = newTarget;
      TOTAL_ENVELOPES = newEnvelopeCount;

      envelopes = result.envelopes;
      savedData = result.savedData;

      // Simpan seluruh perubahan
      localStorage.setItem(
        "savey-settings",
        JSON.stringify(settings)
      );

      localStorage.setItem(
        "savey-envelopes",
        JSON.stringify(envelopes)
      );

      saveData();

      // Perbarui tampilan
      closeEnvelope();
      renderEnvelopes();
      updateDashboard();
      renderHistory();

      alert("Yeay! Your new SAVEY plan is ready! 💗");

      // Kembali ke halaman Dashboard
      const homeButton = document.querySelector(
        '.nav-button[data-page="home"]'
      );

      if (homeButton) homeButton.click();

    } catch (error) {
      alert(error.message);
    }
  });
}

