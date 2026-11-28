const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const CARS_FILE = path.join(DATA_DIR, 'cars.json');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const INQUIRIES_FILE = path.join(DATA_DIR, 'inquiries.json');
const CUSTOMIZATIONS_FILE = path.join(DATA_DIR, 'customizations.json');

// Helper to read JSON safely
function readJSON(file, fallback = []) {
  try {
    if (!fs.existsSync(file)) {
      writeJSON(file, fallback);
      return fallback;
    }
    const raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error(`[DB] Error reading ${file}:`, err.message);
    return fallback;
  }
}

// Helper to write JSON safely
function writeJSON(file, data) {
  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error(`[DB] Error writing ${file}:`, err.message);
    return false;
  }
}

// Initialize seed cars if not present
function initializeDatabase() {
  if (!fs.existsSync(CARS_FILE)) {
    try {
      const { VELOCITY_CARS } = require('../js/data.js');
      writeJSON(CARS_FILE, VELOCITY_CARS);
      console.log(`[DB] Initialized cars.json with ${VELOCITY_CARS.length} allocations.`);
    } catch (e) {
      console.warn('[DB] Could not load initial cars from data.js, starting empty:', e.message);
      writeJSON(CARS_FILE, []);
    }
  }

  if (!fs.existsSync(BOOKINGS_FILE)) {
    const seedBookings = [
      {
        id: 'VM-MUM-8921',
        carId: 'ferrari-296-gtb',
        carName: 'Ferrari 296 GTB (Assetto Fiorano)',
        clientName: 'Lord Sterling Vance',
        clientEmail: 'sterling.vance@vancetrust.co.uk',
        clientPhone: '+44 7700 900142',
        atelier: 'Mumbai BKC Suite',
        date: '2026-12-05',
        timeSlot: '14:00 - 16:00 VIP Closed Circuit',
        status: 'Confirmed',
        chauffeurService: true,
        notes: 'Chauffeur airport transfer requested from Chhatrapati Shivaji Int. Private terminal.',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
      },
      {
        id: 'VM-DIF-4190',
        carId: 'lamborghini-revuelto',
        carName: 'Lamborghini Revuelto V12 HPEV',
        clientName: 'Sheikh Tariq Al-Mansoor',
        clientEmail: 'almansoor.privateracing@difc.ae',
        clientPhone: '+971 50 123 4567',
        atelier: 'Dubai DIFC Atelier',
        date: '2026-12-08',
        timeSlot: '18:00 Sunset Telemetry Run',
        status: 'Chauffeur Dispatched',
        chauffeurService: true,
        notes: 'Client requests telemetry engineer and track-readiness diagnostic technician.',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      }
    ];
    writeJSON(BOOKINGS_FILE, seedBookings);
    console.log('[DB] Initialized bookings.json with sample reservations.');
  }

  if (!fs.existsSync(INQUIRIES_FILE)) {
    const seedInquiries = [
      {
        id: 'INQ-7801',
        type: 'Trade-In Appraisal',
        clientName: 'Vikramaditya Singhania',
        clientEmail: 'v.singhania@indocapital.in',
        clientPhone: '+91 98200 12345',
        currentVehicle: '2022 Porsche 911 GT3 (992.1 Touring)',
        mileage: '3,800 km',
        targetCarId: 'porsche-911-gt3-rs',
        notes: 'Seeking trade-in valuation against the Weissach allocation.',
        status: 'In Review by Chief Valuer',
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
      },
      {
        id: 'INQ-7802',
        type: 'Bespoke Commission',
        clientName: 'Elena Rostova',
        clientEmail: 'e.rostova@genevafamilyoffice.ch',
        clientPhone: '+41 22 700 8920',
        currentVehicle: 'None',
        mileage: 'N/A',
        targetCarId: 'rolls-royce-spectre',
        notes: 'Requesting Starlight Headliner custom constellation and Mandarin leather piping.',
        status: 'Allocated to Atelier Liaison',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
      }
    ];
    writeJSON(INQUIRIES_FILE, seedInquiries);
    console.log('[DB] Initialized inquiries.json with sample client requests.');
  }

  if (!fs.existsSync(CUSTOMIZATIONS_FILE)) {
    writeJSON(CUSTOMIZATIONS_FILE, {});
    console.log('[DB] Initialized customizations.json store.');
  }
}

// Database API operations
const db = {
  // Cars
  getCars: () => readJSON(CARS_FILE, []),
  getCarById: (id) => {
    const cars = readJSON(CARS_FILE, []);
    return cars.find(c => c.id === id) || null;
  },
  saveCar: (newCar) => {
    const cars = readJSON(CARS_FILE, []);
    const idx = cars.findIndex(c => c.id === newCar.id);
    if (idx >= 0) {
      cars[idx] = { ...cars[idx], ...newCar, updatedAt: new Date().toISOString() };
    } else {
      cars.unshift({ ...newCar, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    writeJSON(CARS_FILE, cars);
    return newCar;
  },
  deleteCar: (id) => {
    const cars = readJSON(CARS_FILE, []);
    const filtered = cars.filter(c => c.id !== id);
    if (filtered.length !== cars.length) {
      writeJSON(CARS_FILE, filtered);
      return true;
    }
    return false;
  },

  // Bookings
  getBookings: () => readJSON(BOOKINGS_FILE, []),
  getBookingById: (id) => {
    const bookings = readJSON(BOOKINGS_FILE, []);
    return bookings.find(b => b.id === id) || null;
  },
  addBooking: (booking) => {
    const bookings = readJSON(BOOKINGS_FILE, []);
    bookings.unshift(booking);
    writeJSON(BOOKINGS_FILE, bookings);
    return booking;
  },
  updateBooking: (id, updates) => {
    const bookings = readJSON(BOOKINGS_FILE, []);
    const idx = bookings.findIndex(b => b.id === id);
    if (idx >= 0) {
      bookings[idx] = { ...bookings[idx], ...updates, updatedAt: new Date().toISOString() };
      writeJSON(BOOKINGS_FILE, bookings);
      return bookings[idx];
    }
    return null;
  },
  deleteBooking: (id) => {
    const bookings = readJSON(BOOKINGS_FILE, []);
    const filtered = bookings.filter(b => b.id !== id);
    if (filtered.length !== bookings.length) {
      writeJSON(BOOKINGS_FILE, filtered);
      return true;
    }
    return false;
  },

  // Inquiries
  getInquiries: () => readJSON(INQUIRIES_FILE, []),
  addInquiry: (inquiry) => {
    const inquiries = readJSON(INQUIRIES_FILE, []);
    inquiries.unshift(inquiry);
    writeJSON(INQUIRIES_FILE, inquiries);
    return inquiry;
  },
  updateInquiry: (id, updates) => {
    const inquiries = readJSON(INQUIRIES_FILE, []);
    const idx = inquiries.findIndex(i => i.id === id);
    if (idx >= 0) {
      inquiries[idx] = { ...inquiries[idx], ...updates, updatedAt: new Date().toISOString() };
      writeJSON(INQUIRIES_FILE, inquiries);
      return inquiries[idx];
    }
    return null;
  },

  // Customizations
  getCustomizations: () => readJSON(CUSTOMIZATIONS_FILE, {}),
  getCustomizationByCode: (code) => {
    const specs = readJSON(CUSTOMIZATIONS_FILE, {});
    return specs[code] || null;
  },
  saveCustomization: (specCode, specData) => {
    const specs = readJSON(CUSTOMIZATIONS_FILE, {});
    specs[specCode] = {
      ...specData,
      specCode,
      createdAt: new Date().toISOString()
    };
    writeJSON(CUSTOMIZATIONS_FILE, specs);
    return specs[specCode];
  }
};

initializeDatabase();

module.exports = db;
