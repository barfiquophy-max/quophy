/* ============================================================================
   K-AUTO MOTORS & GENUINE PARTS — SITE CONFIG & INVENTORY DATA
   Edit SITE_CONFIG below to customize business name, phone, WhatsApp, & currency.
   ============================================================================ */

const SITE_CONFIG = {
  brandName: "K-AUTO",
  brandSub: "MOTORS & PARTS",
  tagline: "Direct Korean Vehicles, Commercial Buses & Genuine OEM Auto Parts",
  phoneDisplay: "+233 24 000 0000",
  phoneHref: "+233240000000",
  whatsappNumber: "233240000000", // Digits only (country code + number)
  email: "sales@kautomotors.example",
  address: "Plot 42 Motorway Industrial Hub, Auto District",
  hours: "Mon – Sat: 8:00 AM – 6:30 PM",
  defaultCurrency: "USD",
  currencies: {
    USD: { code: "USD", symbol: "$", rate: 1, label: "USD ($)" },
    GHS: { code: "GHS", symbol: "₵", rate: 15.5, label: "GHS (₵)" },
    NGN: { code: "NGN", symbol: "₦", rate: 1600, label: "NGN (₦)" },
    KRW: { code: "KRW", symbol: "₩", rate: 1380, label: "KRW (₩)" }
  },
  paymentMethods: [
    {
      id: "whatsapp",
      title: "WhatsApp Direct Deal",
      badge: "Fastest",
      desc: "Send your order summary directly to our sales desk on WhatsApp to confirm availability, negotiate bulk pricing, and arrange payment."
    },
    {
      id: "showroom",
      title: "Showroom Inspection & Pay In Person",
      badge: "Zero Risk",
      desc: "Reserve your vehicle or parts for 48 hours. Inspect at our yard with your mechanic and pay by cash or in-person POS."
    },
    {
      id: "bank-invoice",
      title: "Bank Transfer / Proforma Invoice",
      badge: "Fleet & Corporate",
      desc: "Receive an official proforma invoice with verified company bank details and pay via wire or local bank transfer."
    },
    {
      id: "delivery-cod",
      title: "Pay on Delivery / Freight Arrangement",
      badge: "Nationwide",
      desc: "Schedule workshop delivery or port/waybill dispatch with agreed payment terms upon verification."
    },
    {
      id: "phone-callback",
      title: "Phone Call Arrangement",
      badge: "Personal Desk",
      desc: "Submit your list and our parts & vehicle specialist will call you within 15 minutes to finalize payment how you prefer."
    }
  ]
};

const CATEGORIES = [
  { id: "all", name: "All Inventory", short: "All", icon: "grid" },
  { id: "korean-cars", name: "Korean Cars", short: "Korean Cars", icon: "car" },
  { id: "buses", name: "Buses & Coaches", short: "Buses", icon: "bus" },
  { id: "engines", name: "Car Engines", short: "Engines", icon: "engine" },
  { id: "doors", name: "Car Doors & Panels", short: "Doors", icon: "door" },
  { id: "bumpers", name: "Car Bumpers", short: "Bumpers", icon: "bumper" },
  { id: "accessories", name: "Car Accessories", short: "Accessories", icon: "spark" }
];

const PRODUCTS = [
  /* ===================== KOREAN CARS ===================== */
  {
    id: "kc-01",
    sku: "KA-HYU-TUC24",
    name: "2024 Hyundai Tucson NX4 Hybrid",
    category: "korean-cars",
    brand: "Hyundai",
    year: 2024,
    condition: "Korean Import",
    price: 26800,
    oldPrice: 28900,
    stock: 3,
    badge: "Hot Import",
    featured: true,
    image: "assets/img/hyundai-tucson.jpg",
    shortDesc: "1.6T Smartstream Hybrid, panoramic sunroof, 360 camera, full duty cleared.",
    description: "Freshly imported direct from Seoul, Korea. Clean inspection sheet, original paint, Smartstream 1.6L Turbo Hybrid powertrain, dual 10.25-inch displays, ventilated leather seats, and Hyundai SmartSense safety suite.",
    specs: {
      "Engine": "1.6L Turbo Hybrid (226 HP)",
      "Transmission": "6-Speed Automatic",
      "Mileage": "18,400 km",
      "Drive Type": "HTRAC AWD",
      "Origin": "South Korea (Direct)",
      "Inspection": "150-Point Certified"
    },
    compatibleModels: "Complete Vehicle — Ready for Road Registration"
  },
  {
    id: "kc-02",
    sku: "KA-KIA-SPT23",
    name: "2023 Kia Sportage NQ5 Signature",
    category: "korean-cars",
    brand: "Kia",
    year: 2023,
    condition: "Korean Import",
    price: 24500,
    oldPrice: 26200,
    stock: 4,
    badge: "Best Seller",
    featured: true,
    image: "assets/img/kia-sportage.jpg",
    shortDesc: "Curved panoramic display, LED boomerang DRLs, push-start, leather interior.",
    description: "Executive-grade Kia Sportage NQ5 imported directly from Korea. Features shift-by-wire dial, blind-spot view monitor, heated & cooled seats, smart power tailgate, and spotless engine bay.",
    specs: {
      "Engine": "1.6T GDI / Hybrid",
      "Transmission": "Automatic",
      "Mileage": "24,100 km",
      "Fuel": "Petrol / Hybrid",
      "Origin": "South Korea",
      "Warranty": "6-Month Engine & Gear"
    },
    compatibleModels: "Complete Vehicle — Test Drive Available"
  },
  {
    id: "kc-03",
    sku: "KA-HYU-ELN21",
    name: "2021 Hyundai Elantra (Avante) CN7 Limited",
    category: "korean-cars",
    brand: "Hyundai",
    year: 2021,
    condition: "Korean Import",
    price: 15900,
    oldPrice: 17400,
    stock: 5,
    badge: "Fuel Saver",
    featured: true,
    image: "assets/img/hyundai-elantra.jpg",
    shortDesc: "2.0L Smartstream MPI, Quartz White, Bose audio, wireless CarPlay.",
    description: "Ultra-reliable Korean sedan ideal for executive commuting or fleet use. Extremely economical fuel consumption, digital cluster, lane-keeping assist, and accident-free Korean history report.",
    specs: {
      "Engine": "2.0L Smartstream 4-Cyl",
      "Transmission": "IVT Automatic",
      "Mileage": "39,200 km",
      "Color": "Quartz White Pearl",
      "Origin": "South Korea",
      "Duty Status": "Cleared & Ready"
    },
    compatibleModels: "Complete Vehicle — Fleet Discount Available"
  },
  {
    id: "kc-04",
    sku: "KA-GEN-G8022",
    name: "2022 Genesis G80 RG3 Executive",
    category: "korean-cars",
    brand: "Genesis",
    year: 2022,
    condition: "Korean Import",
    price: 38900,
    oldPrice: 41500,
    stock: 2,
    badge: "Luxury Flagship",
    featured: true,
    image: "assets/img/genesis-g80.jpg",
    shortDesc: "2.5T GDI 300HP, Nappa leather, Lexicon sound, soft-close doors.",
    description: "Korea's flagship luxury executive saloon. Quad LED lamps, 14.5-inch widescreen navigation, adaptive suspension with road preview, and immaculate VIP rear seating.",
    specs: {
      "Engine": "2.5L Turbo GDI (300 HP)",
      "Transmission": "8-Speed Automatic",
      "Mileage": "21,800 km",
      "Interior": "Quilted Nappa Leather",
      "Origin": "South Korea",
      "Inspection": "VIP Certified"
    },
    compatibleModels: "Complete Vehicle — Private Viewing by Appointment"
  },

  /* ===================== BUSES & COACHES ===================== */
  {
    id: "bs-01",
    sku: "KA-BUS-UNI45",
    name: "Hyundai Universe Space Luxury 45-Seater Coach",
    category: "buses",
    brand: "Hyundai",
    year: 2020,
    condition: "Commercial Grade",
    price: 68500,
    oldPrice: 73000,
    stock: 2,
    badge: "Heavy Duty",
    featured: true,
    image: "assets/img/hyundai-universe-bus.jpg",
    shortDesc: "45-passenger intercity luxury coach, full AC, air suspension, D6CB diesel.",
    description: "Built for long-distance intercity transport, tour operators, and corporate shuttles. Equipped with reclining VIP seats, overhead luggage racks, underfloor cargo bays, roof-mounted heavy-duty AC, and Hyundai Powertec diesel engine.",
    specs: {
      "Seating": "45 + 1 Driver",
      "Engine": "D6CB 12.3L Turbo Diesel",
      "Transmission": "6-Speed Manual / ZF",
      "Suspension": "Full Air Suspension",
      "AC System": "Dual Roof Heavy-Duty AC",
      "Cargo Bay": "Pass-Through Underfloor"
    },
    compatibleModels: "Intercity Transport, Tourism, Church & Corporate Fleet"
  },
  {
    id: "bs-02",
    sku: "KA-BUS-CTY29",
    name: "Hyundai County 29-Seater Shuttle Bus",
    category: "buses",
    brand: "Hyundai",
    year: 2021,
    condition: "Commercial Grade",
    price: 36500,
    oldPrice: 39000,
    stock: 4,
    badge: "Fleet Favorite",
    featured: true,
    image: "assets/img/hyundai-county-bus.jpg",
    shortDesc: "29-seater midi bus, D4DD 3.9L diesel, automatic folding door, school/staff ready.",
    description: "The #1 trusted commercial midi-bus for schools, hotels, staff shuttles, and commercial transit. Easy maintenance, abundant spare parts in stock, strong chassis, and ice-cold passenger AC.",
    specs: {
      "Seating": "29 Passengers",
      "Engine": "D4DD 3.9L CRDi Diesel",
      "Transmission": "5-Speed Manual",
      "Door": "Electric Folding Door",
      "Fuel Tank": "95 Liters",
      "Spare Parts": "100% In Stock Here"
    },
    compatibleModels: "Schools, Staff Transport, Hotels, Commercial Routes"
  },
  {
    id: "bs-03",
    sku: "KA-BUS-GRB47",
    name: "Kia Granbird Silkroad 47-Seater VIP Coach",
    category: "buses",
    brand: "Kia",
    year: 2021,
    condition: "Commercial Grade",
    price: 74000,
    oldPrice: null,
    stock: 2,
    badge: "VIP Coach",
    featured: false,
    image: "assets/img/kia-granbird-bus.jpg",
    shortDesc: "High-deck 47-seater flagship coach, retarder brake, PA & TV system.",
    description: "High-deck Kia Granbird Premium Silkroad built for maximum passenger comfort and durability. Features retarder braking system, individual reading lamps, USB charging ports, and low-mileage Korean highway history.",
    specs: {
      "Seating": "47 Passengers",
      "Engine": "Hyundai/Kia 12.7L Diesel",
      "Brakes": "Full Air + Retarder",
      "Deck": "High-Deck Panoramic",
      "Amenities": "PA, Dual Monitors, USB",
      "Origin": "South Korea"
    },
    compatibleModels: "Executive Intercity & Tour Bus Operations"
  },

  /* ===================== CAR ENGINES ===================== */
  {
    id: "en-01",
    sku: "OEM-G4FJ-16T",
    name: "Hyundai / Kia 1.6L Turbo GDI Complete Engine (G4FJ)",
    category: "engines",
    brand: "Hyundai / Kia",
    year: 2022,
    condition: "Certified Tested",
    price: 2450,
    oldPrice: 2750,
    stock: 7,
    badge: "Compression Tested",
    featured: true,
    image: "assets/img/engine-gdi.jpg",
    shortDesc: "Low-mileage complete G4FJ 1.6T GDI engine with turbocharger & manifold.",
    description: "Direct Korean pull-out engine with verified low mileage. Every cylinder compression-tested and borescope-inspected prior to crating. Supplied complete with turbocharger, injectors, and intake manifold.",
    specs: {
      "Engine Code": "G4FJ (1.6L T-GDI)",
      "Mileage": "< 45,000 km",
      "Fuel System": "Direct Injection Turbo",
      "Includes": "Turbo, Rails, Coils",
      "Test Result": "100% Compression Pass",
      "Warranty": "90-Day Start-Up Warranty"
    },
    compatibleModels: "Hyundai Tucson, Kona, Elantra Sport, Kia Sportage, Seltos, K5"
  },
  {
    id: "en-02",
    sku: "OEM-D4HB-22D",
    name: "2.2L CRDi Diesel Engine Assembly (D4HB / R-Engine)",
    category: "engines",
    brand: "Hyundai / Kia",
    year: 2021,
    condition: "Certified Tested",
    price: 2890,
    oldPrice: 3200,
    stock: 5,
    badge: "Heavy Torque",
    featured: false,
    image: "assets/img/engine-diesel.jpg",
    shortDesc: "Complete 2.2L CRDi turbo diesel assembly for Santa Fe, Sorento & Carnival.",
    description: "High-torque R-Series 2.2L CRDi diesel engine sourced from low-mileage Korean donor vehicles. Clean oil pan, zero blow-by, high-pressure fuel pump and common-rail injectors included.",
    specs: {
      "Engine Code": "D4HB (2.2L CRDi)",
      "Output": "197–202 HP / 440 Nm",
      "Fuel Type": "Turbo Diesel",
      "Includes": "HPFP, Injectors, Turbo",
      "Condition": "Tested & Sealed",
      "Warranty": "90-Day Replacement"
    },
    compatibleModels: "Hyundai Santa Fe, Palisade, Kia Sorento, Carnival, Staria"
  },
  {
    id: "en-03",
    sku: "OEM-G6DH-33V",
    name: "3.3L Lambda II V6 GDI Complete Engine (G6DH)",
    category: "engines",
    brand: "Hyundai / Kia",
    year: 2020,
    condition: "Certified Tested",
    price: 3450,
    oldPrice: 3800,
    stock: 3,
    badge: "V6 Power",
    featured: false,
    image: "assets/img/engine-v6.jpg",
    shortDesc: "Smooth 3.3L V6 GDI engine block & heads for Azera, Cadenza, Sorento & Santa Fe.",
    description: "Factory-assembled Lambda II 3.3L V6 engine with timing chain verified and pressure-tested cooling passages. Ready for drop-in installation by your workshop.",
    specs: {
      "Engine Code": "G6DH (Lambda II V6)",
      "Displacement": "3,342 cc",
      "Output": "290 HP",
      "Configuration": "60° V6 DOHC 24V",
      "Test Status": "Dyno & Leak Checked",
      "Warranty": "90-Day Warranty"
    },
    compatibleModels: "Hyundai Santa Fe XL, Azera, Kia Sorento V6, Cadenza, Sedona"
  },

  /* ===================== CAR DOORS & PANELS ===================== */
  {
    id: "dr-01",
    sku: "OEM-76003-L100",
    name: "OEM Complete Front Door Assembly (Left / Right)",
    category: "doors",
    brand: "Hyundai / Kia",
    year: 2023,
    condition: "OEM Genuine",
    price: 420,
    oldPrice: 490,
    stock: 14,
    badge: "Zero Dent",
    featured: true,
    image: "assets/img/car-door-oem.jpg",
    shortDesc: "Complete door shell with factory glass, window regulator, lock actuator & harness.",
    description: "Genuine factory-stamped steel door panel available for left or right front fitment. Zero rust, zero body filler, supplied complete with tempered OEM glass, power window motor, and wiring harness.",
    specs: {
      "Side Options": "Front Left / Front Right",
      "Material": "OEM Galvanized Steel",
      "Includes": "Glass, Regulator, Harness",
      "Finish": "Factory Paint / Primer",
      "Fitment": "Direct Bolt-On",
      "Availability": "Multiple Colors In Stock"
    },
    compatibleModels: "Hyundai Elantra (2017–2024), Sonata, Tucson, Kia K5, Sportage"
  },
  {
    id: "dr-02",
    sku: "OEM-73700-N900",
    name: "SUV Power Rear Tailgate / Liftgate Door Assembly",
    category: "doors",
    brand: "Hyundai / Kia",
    year: 2023,
    condition: "OEM Genuine",
    price: 680,
    oldPrice: 760,
    stock: 8,
    badge: "Complete Unit",
    featured: false,
    image: "assets/img/rear-bumper.jpg",
    shortDesc: "Complete rear liftgate with heated glass, backup camera housing & spoiler.",
    description: "Original Korean OEM rear tailgate door assembly for SUVs. Includes factory tinted rear glass with defroster grid, wiper motor mount, rear camera bracket, and inner trim clips.",
    specs: {
      "Type": "Power / Manual Liftgate",
      "Glass": "Factory Heated Privacy Glass",
      "Camera Cutout": "OEM Backup Camera Ready",
      "Condition": "Straight, No Repairs",
      "Origin": "Genuine Mobis Korea",
      "Installation": "Direct Hinge Fit"
    },
    compatibleModels: "Hyundai Tucson NX4/TL, Santa Fe, Kia Sportage NQ5/QL, Sorento"
  },

  /* ===================== CAR BUMPERS ===================== */
  {
    id: "bp-01",
    sku: "OEM-86511-C200",
    name: "Front Sport Bumper & Chrome Grille Complete Kit",
    category: "bumpers",
    brand: "Hyundai",
    year: 2023,
    condition: "Brand New",
    price: 340,
    oldPrice: 395,
    stock: 19,
    badge: "Ready to Paint",
    featured: true,
    image: "assets/img/front-bumper.jpg",
    shortDesc: "PP-OEM impact-grade front bumper cover with upper/lower grille & fog bezels.",
    description: "Exact factory-tolerance front bumper assembly molded from flexible automotive-grade polypropylene. Includes radiator grille, lower valance, tow-hook cover, and parking sensor cutouts.",
    specs: {
      "Material": "OEM Polypropylene (PP)",
      "Finish": "Primed / Paint-Ready",
      "Includes": "Grille, Fog Bezels, Tow Cap",
      "Sensor Holes": "4-Sensor / 6-Sensor Options",
      "Fitment": "100% Gap-Matched",
      "Packaging": "Foam-Wrapped Export Box"
    },
    compatibleModels: "Hyundai Sonata, Elantra, Tucson, Santa Fe, Kia K5, Cerato"
  },
  {
    id: "bp-02",
    sku: "OEM-86611-P100",
    name: "Rear Bumper Assembly with Sport Diffuser & Reflectors",
    category: "bumpers",
    brand: "Kia / Hyundai",
    year: 2023,
    condition: "Brand New",
    price: 295,
    oldPrice: 350,
    stock: 16,
    badge: "OEM Fitment",
    featured: false,
    image: "assets/img/rear-bumper.jpg",
    shortDesc: "Complete rear bumper cover with gloss-black lower diffuser & LED reflector slots.",
    description: "Direct replacement rear bumper assembly engineered to factory specs. Supplied with lower aerodynamic diffuser trim, dual exhaust tips cutout, and rear parking sensor mounts.",
    specs: {
      "Material": "High-Impact PP/ABS",
      "Diffuser": "Gloss Black / Matte Skid",
      "PDC Sensors": "Pre-Marked / Cut",
      "Reflectors": "Left & Right Included",
      "Condition": "Brand New OEM Spec",
      "Bulk Pricing": "Available for Body Shops"
    },
    compatibleModels: "Kia Sportage, Sorento, K5, Hyundai Tucson, Elantra, Kona"
  },

  /* ===================== CAR ACCESSORIES ===================== */
  {
    id: "ac-01",
    sku: "KA-WHL-19FG",
    name: "19-Inch Diamond-Cut Forged Alloy Wheel Set (4 Pcs)",
    category: "accessories",
    brand: "K-Sport",
    year: 2024,
    condition: "Brand New",
    price: 780,
    oldPrice: 890,
    stock: 11,
    badge: "Set of 4",
    featured: true,
    image: "assets/img/alloy-wheel.jpg",
    shortDesc: "5x114.3 PCD lightweight alloy rims for Korean sedans & SUVs, JWL/VIA certified.",
    description: "Upgrade your stance and handling with precision-machined 19-inch alloy wheels. Built to 5x114.3 bolt pattern fitting virtually all Hyundai, Kia, and Genesis models. Supplied as a complete set of 4 with center caps.",
    specs: {
      "Size": "19 x 8.5J",
      "Bolt Pattern": "5 x 114.3 mm",
      "Offset": "+38 mm",
      "Certification": "JWL / VIA Load Rated",
      "Finish": "Machined Face / Gunmetal",
      "Quantity": "Complete Set of 4 Rims"
    },
    compatibleModels: "Hyundai Sonata, Elantra, Tucson, Santa Fe, Kia K5, Sportage, Genesis"
  },
  {
    id: "ac-02",
    sku: "KA-LED-6000M",
    name: "Bi-LED Matrix Projector Headlight Pair (6000K)",
    category: "accessories",
    brand: "Mobis Style",
    year: 2024,
    condition: "Brand New",
    price: 460,
    oldPrice: 540,
    stock: 15,
    badge: "Plug & Play",
    featured: true,
    image: "assets/img/led-headlight.svg",
    shortDesc: "Ultra-bright 6000K Bi-LED headlights with sequential amber turn signal & DRL.",
    description: "Crystal-clear polycarbonate lens with dual Bi-LED projector optics for 300% brighter night visibility. Direct factory harness plug-and-play with zero dashboard error codes.",
    specs: {
      "Color Temp": "6000K Pure White",
      "Turn Signal": "Sequential Amber LED",
      "Waterproof": "IP67 Sealed Housing",
      "Voltage": "12V CANBUS Error-Free",
      "Includes": "Left + Right Pair",
      "Warranty": "12-Month Warranty"
    },
    compatibleModels: "Hyundai Elantra, Sonata, Tucson, Kia Sportage, K5, Cerato"
  },
  {
    id: "ac-03",
    sku: "KA-NAV-1025Q",
    name: "10.25\" QLED Android Multimedia & Wireless CarPlay Unit",
    category: "accessories",
    brand: "K-Tech Audio",
    year: 2024,
    condition: "Brand New",
    price: 320,
    oldPrice: 380,
    stock: 22,
    badge: "CarPlay + 360°",
    featured: false,
    image: "assets/img/infotainment-screen.svg",
    shortDesc: "8GB RAM + 128GB, Wireless Apple CarPlay/Android Auto, 32-Band DSP, reverse cam.",
    description: "Modernize any Korean car or bus cabin with our ultra-responsive 10.25-inch QLED touchscreen head unit. Retains steering wheel controls, factory backup camera, and supports 4G SIM + GPS navigation.",
    specs: {
      "Display": "10.25\" QLED 1920x720",
      "Memory": "8GB RAM / 128GB Storage",
      "Connectivity": "Wireless CarPlay & Android Auto",
      "Audio": "32-Band DSP + Subwoofer Out",
      "Camera": "AHD Reverse & 360° Ready",
      "Fitment": "Includes OEM Fascia & Harness"
    },
    compatibleModels: "All Hyundai, Kia, Genesis Cars & Commercial Buses"
  },
  {
    id: "ac-04",
    sku: "KA-BRK-6P355",
    name: "Heavy-Duty Ventilated Disc Brake & Ceramic Pad Kit",
    category: "accessories",
    brand: "K-Sport Brakes",
    year: 2024,
    condition: "Brand New",
    price: 265,
    oldPrice: 310,
    stock: 20,
    badge: "High Safety",
    featured: false,
    image: "assets/img/brake-caliper.svg",
    shortDesc: "Cross-drilled ventilated rotors + low-dust ceramic brake pads & red performance calipers.",
    description: "Engineered for superior heat dissipation and shorter stopping distances in heavy city traffic and highway driving. Quiet, low-dust ceramic pads paired with rust-coated cross-drilled rotors.",
    specs: {
      "Rotor Type": "Cross-Drilled & Slotted",
      "Pad Compound": "Carbon-Ceramic (Low Dust)",
      "Coating": "Anti-Rust Geomet Coated",
      "Kit Includes": "2 Rotors + 4 Pads + Hardware",
      "Noise Rating": "Shim-Damped Silent Stop",
      "Fitment": "Front & Rear Kits Available"
    },
    compatibleModels: "Hyundai Tucson, Santa Fe, Sonata, Kia Sportage, Sorento, K5"
  }
];
