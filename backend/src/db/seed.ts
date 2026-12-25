import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { closePool, pool } from './pool';

interface SeedProduct {
  name: string;
  slug: string;
  category: string;
  brand: string;
  sku: string;
  description: string;
  specs: Record<string, string>;
  price: number;
  mrp: number;
  stock_qty: number;
  low_stock_threshold: number;
  image_url: string;
  is_featured: boolean;
}

const sampleProducts: SeedProduct[] = [
  {
    name: '65W GaN Fast Charger (3-Port USB-C)',
    slug: '65w-gan-fast-charger-3-port',
    category: 'Chargers & Adapters',
    brand: 'VoltCraft Pro',
    sku: 'VC-CHG-065',
    description:
      'Compact GaN wall charger delivering up to 65W PD output for laptops, tablets, and smartphones with multi-layer surge and thermal protection.',
    specs: {
      'Total Output': '65W Max (PD 3.0 / PPS / QC 4+)',
      Ports: '2x USB-C, 1x USB-A',
      Input: '100-240V AC, 50/60Hz',
      Warranty: '1 Year Replacement',
    },
    price: 1899,
    mrp: 2499,
    stock_qty: 28,
    low_stock_threshold: 6,
    image_url: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
    is_featured: true,
  },
  {
    name: '1TB NVMe M.2 PCIe Gen4 SSD',
    slug: '1tb-nvme-pcie-gen4-ssd',
    category: 'Computer Parts',
    brand: 'KioxCore',
    sku: 'KC-SSD-1TB4',
    description:
      'High-speed internal NVMe solid state drive ideal for laptop upgrades, gaming builds, and rapid OS boot times.',
    specs: {
      Capacity: '1TB',
      Interface: 'PCIe Gen4 x4 NVMe 1.4',
      'Sequential Read': 'Up to 5100 MB/s',
      'Form Factor': 'M.2 2280',
      Warranty: '5 Years Manufacturer',
    },
    price: 5499,
    mrp: 6999,
    stock_qty: 14,
    low_stock_threshold: 4,
    image_url: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=800&q=80',
    is_featured: true,
  },
  {
    name: 'Wireless Mechanical Keyboard (75% Hot-Swap)',
    slug: 'wireless-mechanical-keyboard-75',
    category: 'Peripherals',
    brand: 'KeyForge',
    sku: 'KF-KB-75W',
    description:
      'Tri-mode mechanical keyboard with Bluetooth 5.1, 2.4GHz wireless, and USB-C wired connectivity featuring tactile brown switches.',
    specs: {
      Layout: '75% Compact (84 Keys)',
      Switches: 'Hot-swappable Tactile Brown',
      Battery: '4000mAh Rechargeable',
      Connectivity: 'BT 5.1 / 2.4GHz / USB-C',
    },
    price: 3999,
    mrp: 5299,
    stock_qty: 3, // Low stock item
    low_stock_threshold: 5,
    image_url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
    is_featured: true,
  },
  {
    name: '27-inch IPS QHD 165Hz Monitor',
    slug: '27-inch-ips-qhd-165hz-monitor',
    category: 'Displays',
    brand: 'ViewPeak',
    sku: 'VP-MON-27Q',
    description:
      'Color-accurate 2K IPS panel with ultra-thin bezels, 165Hz refresh rate, and anti-glare coating for productivity and gaming.',
    specs: {
      'Screen Size': '27 inches',
      Resolution: '2560 x 1440 (QHD)',
      'Refresh Rate': '165Hz, 1ms GTG',
      Ports: '2x HDMI 2.0, 1x DisplayPort 1.4',
    },
    price: 16499,
    mrp: 21999,
    stock_qty: 0, // Out of stock item
    low_stock_threshold: 3,
    image_url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80',
    is_featured: true,
  },
  {
    name: 'Active Noise Cancelling Headphones',
    slug: 'anc-over-ear-headphones',
    category: 'Audio',
    brand: 'SonicWave',
    sku: 'SW-HP-ANC2',
    description:
      'Over-ear wireless headphones with hybrid active noise cancellation, 45-hour battery life, and crisp dual-mic call clarity.',
    specs: {
      Battery: '45 Hours (ANC Off) / 32 Hours (ANC On)',
      Bluetooth: 'Version 5.3 with Multipoint',
      Drivers: '40mm Dynamic Neodymium',
      Charging: 'USB-C Fast Charge',
    },
    price: 3499,
    mrp: 4999,
    stock_qty: 19,
    low_stock_threshold: 5,
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    is_featured: true,
  },
  {
    name: 'Dual-Band Wi-Fi 6 Gigabit Router (AX3000)',
    slug: 'dual-band-wifi-6-router-ax3000',
    category: 'Networking',
    brand: 'NetPulse',
    sku: 'NP-RTR-AX3K',
    description:
      'Next-gen Wi-Fi 6 router delivering seamless whole-home coverage, low latency for video calls, and WPA3 security.',
    specs: {
      Speed: 'AX3000 (2402 + 574 Mbps)',
      Antennas: '4x High-Gain External',
      Ports: '1x Gigabit WAN, 4x Gigabit LAN',
      Coverage: 'Up to 2200 sq. ft.',
    },
    price: 3199,
    mrp: 4499,
    stock_qty: 11,
    low_stock_threshold: 4,
    image_url: 'https://images.unsplash.com/photo-1606904825846-647eb07f5be2?auto=format&fit=crop&w=800&q=80',
    is_featured: false,
  },
  {
    name: 'Braided USB-C to USB-C 100W Cable (2m)',
    slug: 'braided-usb-c-100w-cable-2m',
    category: 'Cables & Accessories',
    brand: 'VoltCraft Pro',
    sku: 'VC-CBL-100W',
    description:
      'Durable nylon-braided cable with built-in E-Marker chip supporting 100W fast charging and high-speed data transfer.',
    specs: {
      Length: '2 Meters',
      'Power Rating': '100W (20V / 5A)',
      'Data Transfer': '480 Mbps',
      Connector: 'Aluminum Alloy Shell',
    },
    price: 499,
    mrp: 799,
    stock_qty: 60,
    low_stock_threshold: 10,
    image_url: 'https://images.unsplash.com/photo-1595303526913-c7037797ebe7?auto=format&fit=crop&w=800&q=80',
    is_featured: false,
  },
  {
    name: '16GB DDR4 3200MHz Laptop RAM (SODIMM)',
    slug: '16gb-ddr4-3200mhz-laptop-ram',
    category: 'Computer Parts',
    brand: 'MemShield',
    sku: 'MS-RAM-16D4',
    description:
      'Reliable low-voltage SODIMM memory upgrade compatible with most modern Intel and AMD laptops.',
    specs: {
      Capacity: '16GB Single Stick',
      Speed: '3200MHz (CL22)',
      Type: 'DDR4 SODIMM 260-Pin',
      Voltage: '1.2V',
    },
    price: 2799,
    mrp: 3699,
    stock_qty: 16,
    low_stock_threshold: 5,
    image_url: 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=800&q=80',
    is_featured: false,
  },
  {
    name: '20000mAh 22.5W Fast Charging Power Bank',
    slug: '20000mah-fast-charging-power-bank',
    category: 'Chargers & Adapters',
    brand: 'VoltCraft Pro',
    sku: 'VC-PB-20K',
    description:
      'Airline-safe lithium-polymer power bank with LED percentage readout and triple output ports for all-day backup.',
    specs: {
      Capacity: '20000mAh (74Wh)',
      'Max Output': '22.5W PD / QC 3.0',
      Ports: '1x USB-C (In/Out), 2x USB-A',
      Weight: '410g',
    },
    price: 1599,
    mrp: 2299,
    stock_qty: 22,
    low_stock_threshold: 5,
    image_url: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=800&q=80',
    is_featured: true,
  },
  {
    name: 'Ergonomic Wireless Optical Mouse',
    slug: 'ergonomic-wireless-optical-mouse',
    category: 'Peripherals',
    brand: 'KeyForge',
    sku: 'KF-MS-ERG1',
    description:
      'Silent-click contoured mouse with adjustable DPI (800–2400) and USB nano receiver for comfortable daily work.',
    specs: {
      DPI: '800 / 1200 / 1600 / 2400',
      Connection: '2.4GHz Wireless',
      Buttons: '6 Programmable',
      Battery: '1x AA (Included)',
    },
    price: 899,
    mrp: 1299,
    stock_qty: 34,
    low_stock_threshold: 8,
    image_url: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80',
    is_featured: false,
  },
];

async function seed(): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Seed Admin User
    const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
    await client.query(
      `INSERT INTO admins (email, name, password_hash, role)
       VALUES ($1, $2, $3, 'SUPER_ADMIN')
       ON CONFLICT (email) DO UPDATE
         SET name = EXCLUDED.name,
             password_hash = EXCLUDED.password_hash,
             is_active = TRUE`,
      [env.ADMIN_EMAIL.toLowerCase(), env.ADMIN_NAME, passwordHash]
    );
    console.log(`Admin seeded: ${env.ADMIN_EMAIL.toLowerCase()}`);

    // 2. Seed Products
    const productIds = new Map<string, { id: string; name: string; price: number }>();
    for (const p of sampleProducts) {
      const res = await client.query<{ id: string; name: string; price: string }>(
        `INSERT INTO products (
           name, slug, category, brand, sku, description, specs,
           price, mrp, stock_qty, low_stock_threshold, image_url, is_featured, is_active
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,$13,TRUE)
         ON CONFLICT (slug) DO UPDATE
           SET name = EXCLUDED.name,
               category = EXCLUDED.category,
               brand = EXCLUDED.brand,
               description = EXCLUDED.description,
               specs = EXCLUDED.specs,
               price = EXCLUDED.price,
               mrp = EXCLUDED.mrp,
               stock_qty = EXCLUDED.stock_qty,
               low_stock_threshold = EXCLUDED.low_stock_threshold,
               image_url = EXCLUDED.image_url,
               is_featured = EXCLUDED.is_featured
         RETURNING id, name, price`,
        [
          p.name,
          p.slug,
          p.category,
          p.brand,
          p.sku,
          p.description,
          JSON.stringify(p.specs),
          p.price,
          p.mrp,
          p.stock_qty,
          p.low_stock_threshold,
          p.image_url,
          p.is_featured,
        ]
      );
      productIds.set(p.slug, {
        id: res.rows[0].id,
        name: res.rows[0].name,
        price: Number(res.rows[0].price),
      });
    }
    console.log(`Products seeded: ${productIds.size}`);

    // 3. Seed 2 Sample Orders (idempotent via order_code)
    const charger = productIds.get('65w-gan-fast-charger-3-port');
    const cable = productIds.get('braided-usb-c-100w-cable-2m');
    const ssd = productIds.get('1tb-nvme-pcie-gen4-ssd');

    if (charger && cable && ssd) {
      // Order 1: Paid & Confirmed
      const order1Subtotal = charger.price + cable.price;
      const order1Delivery = order1Subtotal >= env.FREE_DELIVERY_THRESHOLD ? 0 : env.DELIVERY_FEE;
      const order1Total = order1Subtotal + order1Delivery;

      const ord1 = await client.query<{ id: string }>(
        `INSERT INTO orders (
           order_code, customer_name, customer_phone, customer_email,
           address_line, city, pincode, subtotal, delivery_fee, total_amount,
           payment_status, order_status, paytm_order_id, paytm_txn_id, admin_note
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (order_code) DO NOTHING
         RETURNING id`,
        [
          'ORD-2026-1001',
          'Aarav Sharma',
          '9876543210',
          'aarav.sharma@example.com',
          'Flat 302, Green Park Enclave, Near Metro Gate 2',
          'New Delhi',
          '110001',
          order1Subtotal,
          order1Delivery,
          order1Total,
          'PAID',
          'PACKED',
          'PTM-SEED-1001',
          'TXN-MOCK-202612201001',
          'Packed with bubble wrap. Ready for evening rider.',
        ]
      );

      if (ord1.rowCount && ord1.rowCount > 0) {
        const orderId = ord1.rows[0].id;
        await client.query(
          `INSERT INTO order_items (order_id, product_id, product_name_snapshot, unit_price_snapshot, quantity, line_total)
           VALUES ($1,$2,$3,$4,$5,$6), ($1,$7,$8,$9,$10,$11)`,
          [
            orderId,
            charger.id,
            charger.name,
            charger.price,
            1,
            charger.price,
            cable.id,
            cable.name,
            cable.price,
            1,
            cable.price,
          ]
        );
        await client.query(
          `INSERT INTO payments (
             order_id, gateway, paytm_order_id, paytm_txn_id, amount,
             status, response_code, response_message, raw_response
           )
           VALUES ($1,'PAYTM',$2,$3,$4,'SUCCESS','01','Txn Success (Seed)',$5::jsonb)`,
          [
            orderId,
            'PTM-SEED-1001',
            'TXN-MOCK-202612201001',
            order1Total,
            JSON.stringify({ seed: true, STATUS: 'TXN_SUCCESS', RESPCODE: '01' }),
          ]
        );
      }

      // Order 2: Paid & Out for Delivery
      const order2Subtotal = ssd.price;
      const order2Delivery = 0;
      const order2Total = order2Subtotal + order2Delivery;

      const ord2 = await client.query<{ id: string }>(
        `INSERT INTO orders (
           order_code, customer_name, customer_phone, customer_email,
           address_line, city, pincode, subtotal, delivery_fee, total_amount,
           payment_status, order_status, paytm_order_id, paytm_txn_id, admin_note
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (order_code) DO NOTHING
         RETURNING id`,
        [
          'ORD-2026-1002',
          'Priya Nair',
          '9811223344',
          'priya.nair@example.com',
          'House 14, Sector 2 Market Road',
          'New Delhi',
          '110002',
          order2Subtotal,
          order2Delivery,
          order2Total,
          'PAID',
          'OUT_FOR_DELIVERY',
          'PTM-SEED-1002',
          'TXN-MOCK-202612201002',
          'Dispatched with local courier.',
        ]
      );

      if (ord2.rowCount && ord2.rowCount > 0) {
        const orderId = ord2.rows[0].id;
        await client.query(
          `INSERT INTO order_items (order_id, product_id, product_name_snapshot, unit_price_snapshot, quantity, line_total)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [orderId, ssd.id, ssd.name, ssd.price, 1, ssd.price]
        );
        await client.query(
          `INSERT INTO payments (
             order_id, gateway, paytm_order_id, paytm_txn_id, amount,
             status, response_code, response_message, raw_response
           )
           VALUES ($1,'PAYTM',$2,$3,$4,'SUCCESS','01','Txn Success (Seed)',$5::jsonb)`,
          [
            orderId,
            'PTM-SEED-1002',
            'TXN-MOCK-202612201002',
            order2Total,
            JSON.stringify({ seed: true, STATUS: 'TXN_SUCCESS', RESPCODE: '01' }),
          ]
        );
      }
      console.log('Sample orders seeded (ORD-2026-1001, ORD-2026-1002).');
    }

    // 4. Seed 2 Sample Repair Tickets (idempotent via ticket_code)
    await client.query(
      `INSERT INTO service_bookings (
         ticket_code, customer_name, customer_phone, device_type, brand_model,
         issue_description, service_mode, pickup_address, pincode,
         status, estimated_cost, admin_note
       )
       VALUES
         ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12),
         ($13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
       ON CONFLICT (ticket_code) DO NOTHING`,
      [
        'REP-2026-2001',
        'Rohan Verma',
        '9876501234',
        'Laptop',
        'Dell Inspiron 15 5520',
        'Laptop powers on with fan noise but screen remains blank after accidental drop.',
        'PICKUP',
        '22B, Connaught Outer Circle, Block D',
        '110001',
        'DIAGNOSING',
        3200,
        'Display flex cable checked; testing panel output with external monitor.',
        'REP-2026-2002',
        'Sneha Kapoor',
        '9899001122',
        'Smartphone',
        'Samsung Galaxy S23',
        'Battery drains rapidly from 100% to 20% in under 3 hours and charging port feels loose.',
        'DROP_OFF',
        null,
        null,
        'READY',
        2450,
        'Battery replaced and Type-C charging port cleaned & tested. Ready for pickup.',
      ]
    );
    console.log('Sample repair tickets seeded (REP-2026-2001, REP-2026-2002).');

    await client.query('COMMIT');
    console.log('Database seeding completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seeding failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await closePool();
  }
}

seed();
