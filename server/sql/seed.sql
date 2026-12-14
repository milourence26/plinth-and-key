-- Plinth & Key Idempotent PostgreSQL Seed Data
-- 5 categories, 12 original workspace products, 3 sample historical orders

INSERT INTO categories (slug, name, description, sort_order) VALUES
  ('keyboards', 'Keyboards', 'Machined mechanical boards, numpads, and tactile desk companions.', 1),
  ('desk-lighting', 'Desk Lighting', 'Glare-free architectural lamps and monitor light bars with high CRI.', 2),
  ('monitor-risers', 'Monitor Risers', 'Solid hardwood shelves and anodized aluminum risers for ergonomic setups.', 3),
  ('desk-mats', 'Desk Mats', 'Merino wool and full-grain leather surfaces that anchor your workspace.', 4),
  ('audio-accessories', 'Audio & Accessories', 'Desktop DACs, cable anchors, and weighted daily tools.', 5)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;

INSERT INTO products (category_id, sku, slug, name, tagline, description, specs_json, price_cents, stock_qty, image_url, featured)
VALUES
  (
    (SELECT id FROM categories WHERE slug = 'keyboards'),
    'PK-KBD-001',
    'plinth-75-mechanical-keyboard',
    'Plinth 75 Mechanical Keyboard',
    'CNC-milled 75% gasket-mount keyboard with warm alabaster finish.',
    'Built around a bead-blasted 6063 aluminum chassis and silicone leaf-spring gasket mount, the Plinth 75 delivers a muted, resonant typing signature right out of the box. Hot-swappable south-facing PCB, PBT dye-sub keycaps, and tri-mode USB-C/wireless connectivity keep your desk clean and responsive.',
    jsonb_build_object('Layout', '75% (82 keys)', 'Chassis', '6063 CNC Aluminum', 'Switches', 'Hot-swappable Tactile 55g', 'Connectivity', 'USB-C / 2.4GHz / Bluetooth 5.3', 'Weight', '1.62 kg'),
    18900,
    14,
    '/images/products/plinth-75-mechanical-keyboard.jpg',
    TRUE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'keyboards'),
    'PK-KBD-002',
    'brass-weight-numpad-20',
    'Brass Weight Numpad 20',
    'Compact 20-key wireless numpad anchored by a solid sandblasted brass base.',
    'Designed for spreadsheets, CAD shortcuts, and macro layers without crowding compact keyboards. Features a brushed brass internal weight, programmable QMK/VIA firmware, and a knurled aluminum rotary encoder for effortless scrolling or volume control.',
    jsonb_build_object('Keys', '20 keys + Rotary Encoder', 'Base Material', 'Sandblasted Solid Brass', 'Firmware', 'QMK / VIA Programmable', 'Battery', '1800 mAh (up to 6 weeks)', 'Weight', '540 g'),
    8400,
    3,
    '/images/products/brass-weight-numpad-20.jpg',
    TRUE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'keyboards'),
    'PK-KBD-003',
    'monolith-walnut-wrist-rest',
    'Monolith Walnut Wrist Rest',
    'Hand-oiled American black walnut palm support shaped for 75% boards.',
    'Milled from a single kiln-dried slab of FSC-certified American black walnut and finished with matte plant-based hardwax oil. Its gentle 6-degree incline relieves wrist extension during long coding and writing sessions while micro-suction cork feet prevent slipping.',
    jsonb_build_object('Timber', 'FSC American Black Walnut', 'Dimensions', '325 x 82 x 19 mm', 'Angle', '6-degree ergonomic bevel', 'Finish', 'Matte natural hardwax oil', 'Feet', 'Recessed cork grips'),
    5200,
    18,
    '/images/products/monolith-walnut-wrist-rest.jpg',
    FALSE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'desk-lighting'),
    'PK-LGT-001',
    'arc-halo-monitor-light-bar',
    'Arc Halo Monitor Light Bar',
    'Asymmetric optical LED bar with wireless puck dimmer and CRI 97+.',
    'Projects even, zero-glare illumination across your desk surface without reflecting off glossy monitors. Includes a weighted anodized aluminum desk dial to sweep smoothly from crisp 5500K daylight to warm 2700K evening tones.',
    jsonb_build_object('Color Rendering', 'CRI 97+ Ra', 'Color Temp', '2700K - 5500K stepless', 'Mount', 'Counterweighted clamp (5-45 mm)', 'Controller', 'Wireless aluminum desk dial', 'Power', 'USB-C 5V / 1.5A'),
    11800,
    16,
    '/images/products/arc-halo-monitor-light-bar.jpg',
    TRUE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'desk-lighting'),
    'PK-LGT-002',
    'foundry-architect-task-lamp',
    'Foundry Architect Task Lamp',
    'Counterbalanced matte-charcoal desk lamp with precision brass joints.',
    'Inspired by mid-century drafting lamps and updated with a flicker-free warm-dimming LED array. Friction-tuned brass pivot joints hold exact height and angle effortlessly over notebooks, sketches, or reference books.',
    jsonb_build_object('Luminous Flux', '850 Lumens (dimmable)', 'Materials', 'Powder-coated steel & brass', 'Reach', '560 mm articulated arm', 'Dimming', 'Touch-capacitive base ring', 'Cord', '2.0 m braided charcoal linen'),
    16400,
    9,
    '/images/products/foundry-architect-task-lamp.jpg',
    TRUE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'monitor-risers'),
    'PK-RSR-001',
    'walnut-plinth-dual-monitor-shelf',
    'Walnut Plinth Dual Monitor Shelf',
    'Full-span walnut desk shelf with concealed aluminum storage tray.',
    'Elevates dual displays or an ultrawide monitor to healthy eye level while reclaiming clean under-shelf storage for keyboards, notebooks, and audio interfaces. Constructed with a 15-ply birch core wrapped in hand-matched walnut veneer and matte steel legs.',
    jsonb_build_object('Width', '1120 x 235 x 110 mm', 'Load Rating', 'Up to 35 kg distributed', 'Materials', 'Walnut veneer & powder-coated steel', 'Under-Shelf', 'Integrated felt-lined steel tray', 'Assembly', 'Tool-free in 2 minutes'),
    22900,
    7,
    '/images/products/walnut-plinth-dual-monitor-shelf.jpg',
    TRUE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'monitor-risers'),
    'PK-RSR-002',
    'anodized-single-display-riser',
    'Anodized Single Display Riser',
    'Bent 5 mm aerospace aluminum riser built for minimalist single-screen desks.',
    'Formed from a single sheet of 5 mm bead-blasted aluminum for rock-solid rigidity with zero wobble. Designed with a rear cable pass-through channel and cork-lined underside feet that protect hardwood tabletops.',
    jsonb_build_object('Dimensions', '540 x 220 x 92 mm', 'Thickness', '5 mm 5052 anodized aluminum', 'Load Rating', 'Up to 22 kg', 'Finish', 'Warm stone-silver bead blast', 'Protection', 'Natural cork base pads'),
    13800,
    0,
    '/images/products/anodized-single-display-riser.jpg',
    FALSE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'monitor-risers'),
    'PK-RSR-003',
    'vertical-machined-laptop-dock',
    'Vertical Machined Laptop Dock',
    'Weighted dual-slot vertical stand for clamshell laptop setups.',
    'Keeps your laptop upright and thermally ventilated while docked to an external display. Silicone-lined inner jaws adjust smoothly from 12 mm ultrabooks to 24 mm workstation laptops without scratching aluminum enclosures.',
    jsonb_build_object('Slot Width', 'Adjustable 12 - 24 mm', 'Body', 'Bead-blasted aluminum + silicone', 'Weight', '780 g tip-resistant base', 'Footprint', '150 x 95 mm', 'Tool Included', '2.5 mm hex key'),
    6800,
    22,
    '/images/products/vertical-machined-laptop-dock.jpg',
    FALSE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'desk-mats'),
    'PK-MAT-001',
    'merino-wool-desk-pad-large',
    'Merino Wool Desk Pad — Large',
    'Soft 4 mm architectural felt pad with natural rubber anti-slip backing.',
    'Defines your working zone while warming cold surfaces and dampening keyboard acoustics. Crafted from dense 100% Australian merino wool felt bonded to a subtle natural rubber base that lays completely flat from day one.',
    jsonb_build_object('Size', '900 x 400 x 4 mm', 'Surface', '100% Merino wool felt', 'Backing', 'Natural latex anti-slip grid', 'Color', 'Heathered Warm Ash', 'Care', 'Spot clean with damp cloth'),
    6400,
    24,
    '/images/products/merino-wool-desk-pad-large.jpg',
    TRUE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'desk-mats'),
    'PK-MAT-002',
    'full-grain-saddle-desk-mat',
    'Full-Grain Saddle Desk Mat',
    'Vegetable-tanned leather mat that develops a rich personal patina.',
    'Cut from ethically sourced European vegetable-tanned leather with hand-burnished edges and a micro-suede underside. Provides effortless optical mouse tracking and a tactile writing surface for fountain pens and notebooks.',
    jsonb_build_object('Size', '800 x 350 x 3 mm', 'Leather', 'Full-grain vegetable-tanned', 'Underside', 'Micro-suede protective backing', 'Color', 'Terracotta Saddle', 'Edges', 'Waxed & hand-burnished'),
    9600,
    11,
    '/images/products/full-grain-saddle-desk-mat.jpg',
    FALSE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'audio-accessories'),
    'PK-AUD-001',
    'studio-reference-desktop-dac',
    'Studio Reference Desktop DAC',
    'Balanced USB-C headphone amplifier and DAC with stepped volume wheel.',
    'Brings studio-grade clarity to open-back headphones and nearfield desk monitors. Housed in a compact CNC-milled enclosure with dual 6.35 mm and 4.4 mm balanced outputs plus rear RCA line-out for active speakers.',
    jsonb_build_object('DAC Chip', '32-bit / 384kHz PCM & DSD256', 'Outputs', '6.35 mm SE, 4.4 mm Balanced, RCA', 'Output Power', '1400 mW @ 32 Ohms', 'Input', 'USB-C & Optical TOSLINK', 'Chassis', 'Anodized charcoal aluminum'),
    24900,
    8,
    '/images/products/studio-reference-desktop-dac.jpg',
    TRUE
  ),
  (
    (SELECT id FROM categories WHERE slug = 'audio-accessories'),
    'PK-AUD-002',
    'weighted-cable-anchor-tray',
    'Weighted Cable Anchor & Tray',
    'Solid matte-steel catchall tray with three magnetic cable channels.',
    'Stops USB-C charging cables from slipping behind your desk while corralling keys, SD cards, and earbuds in a recessed cork-lined dish. Machined from solid steel with a high-friction base that stays put during one-handed unplugging.',
    jsonb_build_object('Channels', '3 slots (up to 5 mm cables)', 'Materials', 'Weighted steel & natural cork', 'Dimensions', '142 x 74 x 18 mm', 'Weight', '410 g', 'Finish', 'Matte obsidian powder coat'),
    3800,
    25,
    '/images/products/weighted-cable-anchor-tray.jpg',
    FALSE
  )
ON CONFLICT (sku) DO UPDATE SET
  category_id = EXCLUDED.category_id,
  name = EXCLUDED.name,
  tagline = EXCLUDED.tagline,
  description = EXCLUDED.description,
  specs_json = EXCLUDED.specs_json,
  price_cents = EXCLUDED.price_cents,
  image_url = EXCLUDED.image_url,
  featured = EXCLUDED.featured;

-- Sample historical orders for immediate Order Management demonstration
INSERT INTO orders (
  order_number, customer_name, customer_email, shipping_address, shipping_city,
  shipping_postal_code, shipping_country, payment_method,
  subtotal_cents, shipping_cents, tax_cents, total_cents, status, notes, created_at
) VALUES
  (
    'PK-20261210-1001',
    'Hannah Reyes',
    'hannah.reyes@example.com',
    '418 Cedar Ridge Ave, Apt 4B',
    'Portland',
    '97205',
    'United States',
    'Simulated Card (•••• 4242)',
    25300, 0, 2024, 27324,
    'delivered',
    'Leave package inside front lobby.',
    '2026-12-10T10:15:00Z'
  ),
  (
    'PK-20261212-1002',
    'Devon Park',
    'devon.park@example.com',
    '920 Harborview Blvd',
    'Seattle',
    '98101',
    'United States',
    'Simulated Card (•••• 4242)',
    22900, 0, 1832, 24732,
    'processing',
    NULL,
    '2026-12-12T14:40:00Z'
  ),
  (
    'PK-20261214-1003',
    'Camila Ortiz',
    'camila.ortiz@example.com',
    '75 Linden Street, Suite 200',
    'Austin',
    '78701',
    'United States',
    'Simulated Bank Transfer (Demo)',
    12200, 1200, 976, 14376,
    'pending',
    'Weekday delivery preferred.',
    '2026-12-14T09:05:00Z'
  )
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO order_items (
  order_id, product_id, product_name_snapshot, product_sku_snapshot,
  unit_price_cents_snapshot, quantity, line_total_cents
)
SELECT o.id, p.id, p.name, p.sku, p.price_cents, 1, p.price_cents
FROM orders o
JOIN products p ON p.sku = 'PK-KBD-001'
WHERE o.order_number = 'PK-20261210-1001'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_id = p.id);

INSERT INTO order_items (
  order_id, product_id, product_name_snapshot, product_sku_snapshot,
  unit_price_cents_snapshot, quantity, line_total_cents
)
SELECT o.id, p.id, p.name, p.sku, p.price_cents, 1, p.price_cents
FROM orders o
JOIN products p ON p.sku = 'PK-MAT-001'
WHERE o.order_number = 'PK-20261210-1001'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_id = p.id);

INSERT INTO order_items (
  order_id, product_id, product_name_snapshot, product_sku_snapshot,
  unit_price_cents_snapshot, quantity, line_total_cents
)
SELECT o.id, p.id, p.name, p.sku, p.price_cents, 1, p.price_cents
FROM orders o
JOIN products p ON p.sku = 'PK-RSR-001'
WHERE o.order_number = 'PK-20261212-1002'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_id = p.id);

INSERT INTO order_items (
  order_id, product_id, product_name_snapshot, product_sku_snapshot,
  unit_price_cents_snapshot, quantity, line_total_cents
)
SELECT o.id, p.id, p.name, p.sku, p.price_cents, 1, p.price_cents
FROM orders o
JOIN products p ON p.sku = 'PK-KBD-002'
WHERE o.order_number = 'PK-20261214-1003'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_id = p.id);

INSERT INTO order_items (
  order_id, product_id, product_name_snapshot, product_sku_snapshot,
  unit_price_cents_snapshot, quantity, line_total_cents
)
SELECT o.id, p.id, p.name, p.sku, p.price_cents, 1, p.price_cents
FROM orders o
JOIN products p ON p.sku = 'PK-AUD-002'
WHERE o.order_number = 'PK-20261214-1003'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.product_id = p.id);
