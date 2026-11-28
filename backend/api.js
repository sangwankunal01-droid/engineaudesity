const url = require('url');
const crypto = require('crypto');
const db = require('./db');

// Helper to respond with JSON
function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
    'Cache-Control': 'no-cache, no-store, must-revalidate'
  });
  res.end(JSON.stringify(data));
}

// Helper to parse JSON body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) { // 5MB limit
        reject(new Error('Payload Too Large'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error('Invalid JSON format'));
      }
    });
    req.on('error', err => reject(err));
  });
}

// Router handler
async function handleApiRequest(req, res) {
  const parsedUrl = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const pathname = parsedUrl.pathname;
  const method = req.method.toUpperCase();
  const query = Object.fromEntries(parsedUrl.searchParams.entries());

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
      'Access-Control-Max-Age': '86400'
    });
    return res.end();
  }

  try {
    // 1. HEALTH CHECK
    if (pathname === '/api/health' && method === 'GET') {
      return sendJSON(res, 200, {
        status: 'online',
        service: 'Velocity Motors Atelier Engine',
        version: '2.5.0',
        environment: 'production-ready',
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString()
      });
    }

    // 2. OVERALL STATS & BENCHMARKS
    if (pathname === '/api/stats' && method === 'GET') {
      const cars = db.getCars();
      const bookings = db.getBookings();
      const inquiries = db.getInquiries();

      const totalValuation = cars.reduce((sum, c) => sum + (c.priceINR || 0), 0);
      const totalPower = cars.reduce((sum, c) => sum + (c.power || 0), 0);
      const avgPower = cars.length ? Math.round(totalPower / cars.length) : 0;
      const minAcc = cars.reduce((min, c) => Math.min(min, c.acceleration || 99), 99);
      const maxSpeed = cars.reduce((max, c) => Math.max(max, c.topSpeed || 0), 0);

      return sendJSON(res, 200, {
        totalAllocations: cars.length,
        totalValuationINR: totalValuation,
        totalValuationCr: (totalValuation / 10000000).toFixed(2),
        averageHorsepower: avgPower,
        record0to100Sprint: minAcc,
        maxTerminalVelocityKmH: maxSpeed,
        activeReservations: bookings.filter(b => b.status === 'Confirmed' || b.status === 'Chauffeur Dispatched').length,
        totalBookingsCount: bookings.length,
        pendingInquiriesCount: inquiries.length
      });
    }

    // 3. MARQUES LIST & STATS
    if (pathname === '/api/marques' && method === 'GET') {
      const cars = db.getCars();
      const marquesMap = {};
      cars.forEach(c => {
        const m = c.marque || 'Unspecified';
        if (!marquesMap[m]) {
          marquesMap[m] = { marque: m, count: 0, models: [], minPrice: c.priceINR, maxPrice: c.priceINR };
        }
        marquesMap[m].count++;
        marquesMap[m].models.push({ id: c.id, name: c.name, price: c.priceINR });
        marquesMap[m].minPrice = Math.min(marquesMap[m].minPrice, c.priceINR);
        marquesMap[m].maxPrice = Math.max(marquesMap[m].maxPrice, c.priceINR);
      });
      return sendJSON(res, 200, Object.values(marquesMap));
    }

    // 4. CARS - COLLECTION (GET & POST)
    if (pathname === '/api/cars' && method === 'GET') {
      let cars = db.getCars();

      // Search query (matches name, variant, marque, engine, chassis, features)
      if (query.search) {
        const q = query.search.toLowerCase().trim();
        cars = cars.filter(c =>
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.variant && c.variant.toLowerCase().includes(q)) ||
          (c.marque && c.marque.toLowerCase().includes(q)) ||
          (c.engine && c.engine.toLowerCase().includes(q)) ||
          (c.chassisVin && c.chassisVin.toLowerCase().includes(q)) ||
          (c.description && c.description.toLowerCase().includes(q))
        );
      }

      // Marque filter
      if (query.marque) {
        const marques = query.marque.split(',').map(m => m.trim().toLowerCase());
        cars = cars.filter(c => c.marque && marques.includes(c.marque.toLowerCase()));
      }

      // Category filter
      if (query.category && query.category !== 'all') {
        const cat = query.category.toLowerCase().trim();
        cars = cars.filter(c => c.category && c.category.toLowerCase() === cat);
      }

      // Powertrain filter
      if (query.powertrain && query.powertrain !== 'all') {
        const pwt = query.powertrain.toLowerCase().trim();
        cars = cars.filter(c => c.powertrainType && c.powertrainType.toLowerCase() === pwt);
      }

      // Price filter (in Cr or INR)
      if (query.minPriceCr) {
        const minINR = parseFloat(query.minPriceCr) * 10000000;
        cars = cars.filter(c => (c.priceINR || 0) >= minINR);
      }
      if (query.maxPriceCr) {
        const maxINR = parseFloat(query.maxPriceCr) * 10000000;
        cars = cars.filter(c => (c.priceINR || 0) <= maxINR);
      }

      // Sorting
      const sort = query.sort || 'featured';
      if (sort === 'price-asc') {
        cars.sort((a, b) => (a.priceINR || 0) - (b.priceINR || 0));
      } else if (sort === 'price-desc') {
        cars.sort((a, b) => (b.priceINR || 0) - (a.priceINR || 0));
      } else if (sort === 'power') {
        cars.sort((a, b) => (b.power || 0) - (a.power || 0));
      } else if (sort === 'accel' || sort === 'acceleration') {
        cars.sort((a, b) => (a.acceleration || 99) - (b.acceleration || 99));
      } else if (sort === 'year') {
        cars.sort((a, b) => (b.year || 0) - (a.year || 0));
      }

      // Pagination
      const total = cars.length;
      const page = parseInt(query.page, 10) || 1;
      const limit = parseInt(query.limit, 10) || (query.pageSize ? parseInt(query.pageSize, 10) : total);
      const startIndex = (page - 1) * limit;
      const paginatedCars = cars.slice(startIndex, startIndex + limit);

      return sendJSON(res, 200, {
        success: true,
        total,
        page,
        totalPages: Math.ceil(total / limit) || 1,
        limit,
        data: paginatedCars
      });
    }

    if (pathname === '/api/cars' && method === 'POST') {
      const payload = await parseBody(req);
      if (!payload.name || !payload.marque || !payload.priceINR) {
        return sendJSON(res, 400, {
          success: false,
          error: 'Missing required vehicle fields: name, marque, and priceINR are mandatory.'
        });
      }

      const id = payload.id || payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const existing = db.getCarById(id);
      if (existing) {
        return sendJSON(res, 409, { success: false, error: `Vehicle allocation with id '${id}' already exists.` });
      }

      const newCar = {
        id,
        name: payload.name,
        variant: payload.variant || 'Bespoke Atelier Edition',
        year: payload.year || new Date().getFullYear(),
        marque: payload.marque,
        marqueHouse: payload.marqueHouse || `${payload.marque} Special Operations`,
        category: payload.category || 'supercar',
        powertrainType: payload.powertrainType || 'combustion',
        priceINR: Number(payload.priceINR),
        priceDisplay: '₹ ' + (Number(payload.priceINR) / 10000000).toFixed(2) + ' Cr',
        rating: payload.rating || 5.0,
        reviewsCount: payload.reviewsCount || 1,
        status: payload.status || 'Available',
        allocation: payload.allocation || 'Exclusive Indian Allocation',
        location: payload.location || 'Mumbai BKC Atelier Suite',
        chassisVin: payload.chassisVin || 'VM-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
        engine: payload.engine || 'High-Output Performance Unit',
        displacement: payload.displacement || '3,996 cc',
        transmission: payload.transmission || 'Dual-Clutch Transmission',
        drivetrain: payload.drivetrain || 'All-Wheel Drive',
        power: Number(payload.power) || 700,
        powerUnit: 'HP',
        torque: payload.torque || '800 Nm',
        acceleration: Number(payload.acceleration) || 3.0,
        accUnit: 's (0-100)',
        topSpeed: Number(payload.topSpeed) || 330,
        speedUnit: 'km/h',
        dryWeight: Number(payload.dryWeight) || 1500,
        weightUnit: 'kg',
        powerToWeight: payload.powerToWeight || '500 HP/Tonne',
        downforce: payload.downforce || '300 kg @ 250 km/h',
        braking100To0: payload.braking100To0 || '30.0 m (Carbon Ceramic)',
        mileage: payload.mileage || 'Delivery Mileage (< 100 km)',
        fuelEconomy: payload.fuelEconomy || '12.5 L/100km',
        co2Emissions: payload.co2Emissions || '260 g/km',
        soundProfile: payload.soundProfile || 'v8-twin-turbo',
        description: payload.description || 'Rare bespoke hypercar allocation held by Velocity Motors.',
        images: payload.images || {
          exterior: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80',
          cockpit: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80',
          aero: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'
        },
        colors: payload.colors || [
          { name: 'Obsidian Black', hex: '#0a0a0c' },
          { name: 'Monaco Gilt Gold', hex: '#d4af37' }
        ],
        features: payload.features || [
          'Carbon-Ceramic Matrix Braking Suite',
          'Atelier Telemetry & Track Recording Rig',
          'Bespoke Hand-Stitched Leather & Alcantara Cockpit'
        ]
      };

      const saved = db.saveCar(newCar);
      return sendJSON(res, 201, { success: true, message: 'Vehicle allocation created successfully.', data: saved });
    }

    // 5. CARS - SINGLE ITEM BY ID (GET, PUT, DELETE)
    const carMatch = pathname.match(/^\/api\/cars\/([a-zA-Z0-9_-]+)$/);
    if (carMatch) {
      const carId = carMatch[1];

      if (method === 'GET') {
        const car = db.getCarById(carId);
        if (!car) {
          return sendJSON(res, 404, { success: false, error: `Vehicle with id '${carId}' not found.` });
        }
        return sendJSON(res, 200, { success: true, data: car });
      }

      if (method === 'PUT') {
        const payload = await parseBody(req);
        const existing = db.getCarById(carId);
        if (!existing) {
          return sendJSON(res, 404, { success: false, error: `Vehicle with id '${carId}' not found.` });
        }
        const updated = db.saveCar({ ...existing, ...payload, id: carId });
        return sendJSON(res, 200, { success: true, message: 'Vehicle updated successfully.', data: updated });
      }

      if (method === 'DELETE') {
        const deleted = db.deleteCar(carId);
        if (!deleted) {
          return sendJSON(res, 404, { success: false, error: `Vehicle with id '${carId}' not found.` });
        }
        return sendJSON(res, 200, { success: true, message: `Vehicle allocation '${carId}' was removed.` });
      }
    }

    // 6. BOOKINGS (GET, POST, PATCH, DELETE)
    if (pathname === '/api/bookings' && method === 'GET') {
      let bookings = db.getBookings();
      if (query.status) {
        bookings = bookings.filter(b => b.status && b.status.toLowerCase() === query.status.toLowerCase());
      }
      if (query.carId) {
        bookings = bookings.filter(b => b.carId === query.carId);
      }
      return sendJSON(res, 200, { success: true, count: bookings.length, data: bookings });
    }

    if (pathname === '/api/bookings' && method === 'POST') {
      const payload = await parseBody(req);
      if (!payload.clientName || !payload.carId || !payload.atelier) {
        return sendJSON(res, 400, {
          success: false,
          error: 'clientName, carId, and atelier suite are required.'
        });
      }

      const car = db.getCarById(payload.carId) || { name: 'Exclusive Hypercar', variant: 'Atelier Spec' };
      const suiteCode = (payload.atelier || 'MUM').slice(0, 3).toUpperCase();
      const randomCode = Math.floor(1000 + Math.random() * 9000);
      const bookingId = `VM-${suiteCode}-${randomCode}`;

      const newBooking = {
        id: bookingId,
        carId: payload.carId,
        carName: `${car.name} (${car.variant})`,
        clientName: payload.clientName,
        clientEmail: payload.clientEmail || 'concierge-liaison@velocitymotors.internal',
        clientPhone: payload.clientPhone || '+91 99000 00000',
        atelier: payload.atelier,
        date: payload.date || new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
        timeSlot: payload.timeSlot || 'VIP Private Circuit Appointment',
        chauffeurService: Boolean(payload.chauffeurService),
        status: 'Confirmed',
        notes: payload.notes || 'Client requested White-Glove inspection and dynamic telemetry evaluation.',
        createdAt: new Date().toISOString()
      };

      const saved = db.addBooking(newBooking);
      return sendJSON(res, 201, {
        success: true,
        message: 'VIP Test Drive reservation confirmed.',
        cipherCode: bookingId,
        data: saved
      });
    }

    const bookingMatch = pathname.match(/^\/api\/bookings\/([a-zA-Z0-9_-]+)$/);
    if (bookingMatch) {
      const bookingId = bookingMatch[1];

      if (method === 'PATCH') {
        const payload = await parseBody(req);
        const updated = db.updateBooking(bookingId, payload);
        if (!updated) {
          return sendJSON(res, 404, { success: false, error: 'Booking reservation not found.' });
        }
        return sendJSON(res, 200, { success: true, message: 'Reservation updated.', data: updated });
      }

      if (method === 'DELETE') {
        const deleted = db.deleteBooking(bookingId);
        if (!deleted) {
          return sendJSON(res, 404, { success: false, error: 'Booking reservation not found.' });
        }
        return sendJSON(res, 200, { success: true, message: 'Reservation cancelled successfully.' });
      }
    }

    // 7. INQUIRIES & TRADE-IN APPRAISALS (GET & POST)
    if (pathname === '/api/inquiries' && method === 'GET') {
      const inquiries = db.getInquiries();
      return sendJSON(res, 200, { success: true, count: inquiries.length, data: inquiries });
    }

    if (pathname === '/api/inquiries' && method === 'POST') {
      const payload = await parseBody(req);
      if (!payload.clientName || !payload.clientEmail) {
        return sendJSON(res, 400, {
          success: false,
          error: 'Client name and email or phone are required.'
        });
      }

      const inquiryId = 'INQ-' + Math.floor(1000 + Math.random() * 9000);
      const newInquiry = {
        id: inquiryId,
        type: payload.type || 'General Acquisition Inquiry',
        clientName: payload.clientName,
        clientEmail: payload.clientEmail,
        clientPhone: payload.clientPhone || 'Confidential',
        currentVehicle: payload.currentVehicle || 'None',
        mileage: payload.mileage || 'N/A',
        targetCarId: payload.targetCarId || 'Unspecified',
        targetCarName: payload.targetCarName || '',
        notes: payload.notes || '',
        status: 'Pending Atelier Review',
        createdAt: new Date().toISOString()
      };

      const saved = db.addInquiry(newInquiry);
      return sendJSON(res, 201, {
        success: true,
        message: 'Your inquiry has been submitted to the Chief Atelier Valuer.',
        inquiryId: inquiryId,
        data: saved
      });
    }

    // 8. BESPOKE CUSTOMIZATION BUILD SPEC SHEET (GET & POST)
    if (pathname === '/api/customizations' && method === 'POST') {
      const payload = await parseBody(req);
      if (!payload.carId || !payload.colorName) {
        return sendJSON(res, 400, { success: false, error: 'carId and colorName are required.' });
      }

      const specCode = 'VM-SPEC-' + crypto.randomBytes(3).toString('hex').toUpperCase();
      const saved = db.saveCustomization(specCode, payload);
      return sendJSON(res, 201, {
        success: true,
        message: 'Bespoke specification sheet recorded.',
        specCode,
        data: saved
      });
    }

    const customMatch = pathname.match(/^\/api\/customizations\/([a-zA-Z0-9_-]+)$/);
    if (customMatch && method === 'GET') {
      const specCode = customMatch[1];
      const spec = db.getCustomizationByCode(specCode);
      if (!spec) {
        return sendJSON(res, 404, { success: false, error: 'Specification sheet code not found.' });
      }
      return sendJSON(res, 200, { success: true, data: spec });
    }

    // 9. CAPITAL & EMI FINANCING AMORTIZATION ENGINE (POST)
    if (pathname === '/api/financing/calculate' && method === 'POST') {
      const payload = await parseBody(req);
      const vehiclePrice = Number(payload.vehiclePrice) || 54000000;
      const downPaymentPercent = Number(payload.downPaymentPercent) || 25;
      const tenureMonths = Number(payload.tenureMonths) || 36;
      const annualRate = Number(payload.annualRate) || 8.75; // 8.75% luxury prime rate

      const downPaymentAmount = Math.round((vehiclePrice * downPaymentPercent) / 100);
      const principal = vehiclePrice - downPaymentAmount;

      const monthlyRate = (annualRate / 12) / 100;
      // EMI = [P x R x (1+R)^N]/[(1+R)^N-1]
      const emi = Math.round(
        (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
        (Math.pow(1 + monthlyRate, tenureMonths) - 1)
      );

      const totalRepayment = emi * tenureMonths;
      const totalInterest = totalRepayment - principal;

      // Luxury Road Tax (approx 12%) and Comprehensive Supercar Insurance (approx 3%)
      const luxuryRoadTax = Math.round(vehiclePrice * 0.12);
      const annualInsurance = Math.round(vehiclePrice * 0.03);
      const initialCapitalRequired = downPaymentAmount + luxuryRoadTax + annualInsurance;

      return sendJSON(res, 200, {
        success: true,
        vehiclePrice,
        downPaymentPercent,
        downPaymentAmount,
        principalLoanAmount: principal,
        tenureMonths,
        annualInterestRatePercent: annualRate,
        monthlyEMI: emi,
        totalInterestPayable: totalInterest,
        totalObligation: totalRepayment,
        statutoryLuxuryTaxes: {
          roadTax: luxuryRoadTax,
          firstYearInsurance: annualInsurance,
          documentationFee: 150000
        },
        initialOutlayRequired: initialCapitalRequired
      });
    }

    // 10. REAL-TIME TELEMETRY & WIRE STREAM
    if (pathname === '/api/telemetry/live' && method === 'GET') {
      const trackTelemetry = {
        circuits: [
          { name: 'Pista di Fiorano (Maranello)', tempC: 22.4, trackTempC: 31.8, condition: 'Dry / Optimal Grip', lapRecordCar: 'Ferrari 296 GTB (1:21.0)' },
          { name: 'Nürburgring Nordschleife', tempC: 16.2, trackTempC: 22.0, condition: 'Clear / Sector 2 Gusts', lapRecordCar: 'Porsche 911 GT3 RS (6:49.328)' },
          { name: 'Silverstone Grand Prix', tempC: 18.5, trackTempC: 25.1, condition: 'Dry / High Downforce', lapRecordCar: 'McLaren 750S' }
        ],
        forexRates: {
          EUR_INR: 91.24,
          USD_INR: 85.80,
          GBP_INR: 109.45,
          AED_INR: 23.36
        },
        latestAtelierEvents: [
          'Ferrari 296 GTB Assetto Fiorano inspection passed with zero tolerances.',
          'Porsche 911 GT3 RS Weissach allocated to Lavelle Road Atelier suite.',
          'Lamborghini Revuelto V12 hybrid battery diagnostic confirmed 100% capacity.'
        ],
        serverTime: new Date().toISOString()
      };
      return sendJSON(res, 200, { success: true, data: trackTelemetry });
    }

    // Fallback if not handled by API
    return sendJSON(res, 404, { success: false, error: `API route not found: ${method} ${pathname}` });

  } catch (err) {
    console.error(`[API ERROR] ${method} ${pathname}:`, err);
    return sendJSON(res, 500, {
      success: false,
      error: 'Internal Atelier Server Error',
      details: err.message
    });
  }
}

module.exports = { handleApiRequest };
