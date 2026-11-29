/* =========================================================================
   Meridian Row Residential: site data
   -------------------------------------------------------------------------
   Everything a client would normally edit lives in this file:
   currency, neighbourhoods, listings and agents.
   Loaded with a plain <script> tag (no fetch), so it works from file:// too.
   ========================================================================= */

/* Currency and locale: change once, every price on the page follows. */
const CURRENCY = '$';
const LOCALE = 'en-US';

/* -------------------------------------------------------------------------
   NEIGHBOURHOODS
   pin: position on the stylised map, in percent of its width / height.
   ppsf: price per sq ft, used by the home valuation estimator.
   ------------------------------------------------------------------------- */
const AREAS = [
  {
    id: 'harbour',
    name: 'Harbour Quay',
    vibe: 'Waterfront living with a ferry at the end of the street. Glass-fronted apartments, a Saturday fish market and a promenade that fills up at sunset.',
    avgPrice: 1080000,
    ppsf: 700,
    commute: 8,
    walk: 92,
    highlights: ['Marina and ferry', 'Waterfront dining', 'Dog-friendly promenade'],
    pin: { x: 20, y: 72 }
  },
  {
    id: 'oldmill',
    name: 'Old Mill',
    vibe: 'Brick foundries turned into lofts, roasters and studios. The most creative postcode in Alderbrook, with a street market every weekend.',
    avgPrice: 610000,
    ppsf: 420,
    commute: 12,
    walk: 88,
    highlights: ['Loft conversions', 'Independent cafes', 'Riverside cycle path'],
    pin: { x: 29, y: 41 }
  },
  {
    id: 'elmpark',
    name: 'Elm Park',
    vibe: 'Tree-lined streets, outstanding primary schools and neighbours who actually wave. Detached family homes with proper back gardens.',
    avgPrice: 890000,
    ppsf: 360,
    commute: 18,
    walk: 74,
    highlights: ['Top-rated schools', 'Elm Park and playground', 'Weekend farmers market'],
    pin: { x: 56, y: 27 }
  },
  {
    id: 'highcrest',
    name: 'Highcrest',
    vibe: 'Hilltop architecture, big lots and views across the whole bay. Quiet, private and a short drive from everything.',
    avgPrice: 1950000,
    ppsf: 520,
    commute: 24,
    walk: 41,
    highlights: ['Panoramic bay views', 'Large private lots', 'Hillside trail network'],
    pin: { x: 80, y: 23 }
  },
  {
    id: 'eastgate',
    name: 'Eastgate',
    vibe: 'The value pick. New-build apartments and mews homes around a fast rail link, with a new market hall opening this year.',
    avgPrice: 520000,
    ppsf: 420,
    commute: 20,
    walk: 66,
    highlights: ['Direct rail to centre', 'New-build homes', 'Market hall opening soon'],
    pin: { x: 78, y: 69 }
  }
];

/* -------------------------------------------------------------------------
   LISTINGS
   status: 'sale' | 'rent' (rent prices are per month)
   type:   'House' | 'Apartment' | 'Villa' | 'Townhouse'
   days:   days on market (used by the "Newest" sort)
   art:    parameters for the SVG illustration generator in script.js.
           style: modern | gabled | villa | townhouse | apartment | loft
           sky:   day | dawn | dusk | night | overcast
   To use real photos, see "Swapping images" in README.md.
   ------------------------------------------------------------------------- */
const LISTINGS = [
  {
    id: 'L-001',
    title: 'Larkin Ridge Residence',
    address: '14 Larkin Ridge Road',
    area: 'highcrest',
    type: 'House',
    status: 'sale',
    price: 1850000,
    beds: 4, baths: 3.5, sqft: 3420, year: 2021, parking: 2, lot: '0.42 acre',
    days: 3,
    agent: 'daniela',
    desc: 'A cantilevered two-storey home on the southern slope of Highcrest. Floor-to-ceiling glass opens the living level to a heated plunge pool and a view that runs all the way to the bay. The upper floor holds three bedrooms and a quiet study; the principal suite has its own terrace.',
    amenities: ['Heated plunge pool', 'Floor-to-ceiling glazing', 'Home office', 'Smart lighting', 'EV charger', 'Double garage'],
    art: { style: 'modern', sky: 'dusk', wall: '#ddd8cc', roof: '#1f2d3d', accent: '#a8794b', trees: 3, treeKind: 'cypress', seed: 11 }
  },
  {
    id: 'L-002',
    title: 'The Sycamore Colonial',
    address: '27 Sycamore Lane',
    area: 'elmpark',
    type: 'House',
    status: 'sale',
    price: 925000,
    beds: 4, baths: 2.5, sqft: 2640, year: 1998, parking: 2, lot: '0.22 acre',
    days: 9,
    agent: 'tom',
    desc: 'Classic proportions, completely rebuilt inside in 2022. A new kitchen with a ten-foot island, refinished oak floors throughout and a mud room that has solved every school-morning problem. Walk to Elm Park, the primary school and the Saturday market.',
    amenities: ['Renovated kitchen', 'Oak floors', 'Mud room', 'Fenced garden', 'Finished basement', 'Near top-rated school'],
    art: { style: 'gabled', sky: 'day', wall: '#f1ece1', roof: '#4a5662', accent: '#2f5d62', trees: 3, treeKind: 'round', seed: 23 }
  },
  {
    id: 'L-003',
    title: 'Villa Marisol',
    address: '6 Cormorant Walk',
    area: 'harbour',
    type: 'Villa',
    status: 'sale',
    price: 2390000,
    beds: 5, baths: 4.5, sqft: 5180, year: 2016, parking: 3, lot: '0.61 acre',
    days: 17,
    agent: 'daniela',
    desc: 'A Mediterranean-style villa a two-minute walk from the quay. Arched loggias frame the courtyard pool, the kitchen opens to an outdoor dining terrace, and the tower room is a studio with a harbour view. Five bedrooms, each with its own bathroom.',
    amenities: ['Courtyard pool', 'Outdoor kitchen', 'Tower studio', 'Wine room', 'Three-car garage', 'Walk to the marina'],
    art: { style: 'villa', sky: 'dawn', wall: '#f0e2cc', roof: '#b4553a', trees: 4, treeKind: 'palm', seed: 5 }
  },
  {
    id: 'L-004',
    title: 'Brewhouse Row Townhome',
    address: '9 Tannery Row',
    area: 'oldmill',
    type: 'Townhouse',
    status: 'sale',
    price: 689000,
    beds: 3, baths: 2.5, sqft: 1880, year: 2019, parking: 1, lot: 'Freehold',
    days: 6,
    agent: 'samir',
    desc: 'Three storeys of well-planned space in a terrace of eight, built on the site of the old brewhouse. A roof terrace looks down Tannery Row, the ground floor has a flexible room that works as an office or guest suite, and the cafes are at the end of the street.',
    amenities: ['Roof terrace', 'Ground-floor flex room', 'Bike storage', 'Underfloor heating', 'Freehold', 'Walk to cafes'],
    art: { style: 'townhouse', sky: 'overcast', wall: '#b9684e', roof: '#2b3a4a', accent: '#c8993f', trees: 2, treeKind: 'round', seed: 31 }
  },
  {
    id: 'L-005',
    title: 'Quay Tower Penthouse',
    address: 'PH2, 1 Regatta Square',
    area: 'harbour',
    type: 'Apartment',
    status: 'sale',
    price: 1240000,
    beds: 3, baths: 2, sqft: 1720, year: 2020, parking: 2, lot: 'Condo',
    days: 12,
    agent: 'daniela',
    desc: 'The top two floors of Quay Tower. A wrap-around terrace faces the marina on one side and the city lights on the other. Concierge, residents gym and two secured parking spaces are included. Move in the week you complete.',
    amenities: ['Wrap-around terrace', 'Concierge', 'Residents gym', 'Two parking spaces', 'Marina views', 'Storage locker'],
    art: { style: 'apartment', sky: 'night', wall: '#c9d3dc', roof: '#233446', accent: '#c8993f', trees: 3, treeKind: 'round', seed: 41, floors: 9 }
  },
  {
    id: 'L-006',
    title: 'Foundry Loft 4C',
    address: '4C, 22 Cooper Street',
    area: 'oldmill',
    type: 'Apartment',
    status: 'sale',
    price: 545000,
    beds: 1, baths: 1, sqft: 1150, year: 1912, parking: 1, lot: 'Condo',
    days: 21,
    agent: 'samir',
    desc: 'Fourteen-foot ceilings, original cast-iron columns and arched factory windows that fill a one-bedroom loft with light. A converted foundry with a roof garden, secure bike room and the best coffee in town downstairs.',
    amenities: ['14 ft ceilings', 'Original brick walls', 'Roof garden', 'Bike room', 'Pet friendly', 'Parking included'],
    art: { style: 'loft', sky: 'day', wall: '#a5543f', roof: '#2a3441', accent: '#c8993f', trees: 2, treeKind: 'round', seed: 17 }
  },
  {
    id: 'L-007',
    title: 'Platform Road Flat',
    address: 'Flat 8, 31 Platform Road',
    area: 'eastgate',
    type: 'Apartment',
    status: 'sale',
    price: 389000,
    beds: 2, baths: 1, sqft: 920, year: 2023, parking: 1, lot: 'Condo',
    days: 2,
    agent: 'samir',
    desc: 'A bright new-build two-bedroom four minutes from the Eastgate rail platform. Balcony, integrated appliances and a ten-year structural warranty. A sensible first home with a short commute and low running costs.',
    amenities: ['Private balcony', 'Ten-year warranty', 'Low energy bills', 'Rail link nearby', 'Parking included', 'Lift access'],
    art: { style: 'apartment', sky: 'dawn', wall: '#e6dccd', roof: '#34495e', accent: '#2f5d62', trees: 2, treeKind: 'round', seed: 53, floors: 6 }
  },
  {
    id: 'L-008',
    title: 'Juniper Crest Villa',
    address: '3 Juniper Crest',
    area: 'highcrest',
    type: 'Villa',
    status: 'rent',
    price: 6200,
    beds: 4, baths: 3.5, sqft: 3980, year: 2012, parking: 3, lot: '0.5 acre',
    days: 5,
    agent: 'priya',
    desc: 'A sun-drenched hilltop villa available on a twelve-month lease. Terraced gardens, a saltwater pool, a fully equipped kitchen and four en-suite bedrooms. Garden care and pool maintenance are included in the rent.',
    amenities: ['Saltwater pool', 'Garden care included', 'Four en-suite bedrooms', 'Three-car garage', 'Bay views', 'Furnished option'],
    art: { style: 'villa', sky: 'day', wall: '#f4ead8', roof: '#a8492f', trees: 4, treeKind: 'palm', seed: 61 }
  },
  {
    id: 'L-009',
    title: 'Wren Street Family House',
    address: '52 Wren Street',
    area: 'elmpark',
    type: 'House',
    status: 'rent',
    price: 3400,
    beds: 3, baths: 2, sqft: 1980, year: 2004, parking: 2, lot: '0.18 acre',
    days: 8,
    agent: 'priya',
    desc: 'A warm, well-kept three-bedroom house with a big back garden, two streets from Elm Park. Pets considered. Available now on an annual lease with the option to extend.',
    amenities: ['Large back garden', 'Pets considered', 'Dishwasher and laundry', 'Garage', 'Near Elm Park', 'Available now'],
    art: { style: 'gabled', sky: 'dawn', wall: '#cfd8dc', roof: '#5a4a42', accent: '#b4553a', trees: 3, treeKind: 'round', seed: 71 }
  },
  {
    id: 'L-010',
    title: 'Regatta Square Apartment',
    address: '12B, 1 Regatta Square',
    area: 'harbour',
    type: 'Apartment',
    status: 'rent',
    price: 2650,
    beds: 2, baths: 2, sqft: 1150, year: 2020, parking: 1, lot: 'Condo',
    days: 4,
    agent: 'priya',
    desc: 'A twelfth-floor two-bedroom with a harbour view from the kitchen. Both bedrooms are en-suite, the building has a gym and 24-hour concierge, and the ferry is a four-minute walk.',
    amenities: ['Harbour view', 'Two en-suite bedrooms', 'Gym and concierge', 'Parking space', 'Ferry nearby', 'Air conditioning'],
    art: { style: 'apartment', sky: 'dusk', wall: '#d3dae0', roof: '#2d3f52', accent: '#c8993f', trees: 3, treeKind: 'round', seed: 83, floors: 7 }
  },
  {
    id: 'L-011',
    title: 'Signal Mews Townhouse',
    address: '4 Signal Mews',
    area: 'eastgate',
    type: 'Townhouse',
    status: 'rent',
    price: 3050,
    beds: 3, baths: 2.5, sqft: 1620, year: 2022, parking: 1, lot: 'Freehold',
    days: 14,
    agent: 'priya',
    desc: 'A new three-storey mews house with a private courtyard, open-plan kitchen and a rooftop deck. Quiet cobbled street, three minutes to the rail platform. Energy rated A.',
    amenities: ['Private courtyard', 'Rooftop deck', 'Energy rating A', 'Open-plan kitchen', 'Rail link nearby', 'Pets considered'],
    art: { style: 'townhouse', sky: 'day', wall: '#d9a441', roof: '#34495e', accent: '#2f5d62', trees: 2, treeKind: 'round', seed: 97 }
  },
  {
    id: 'L-012',
    title: 'Cooper Street Loft Studio',
    address: '2A, 22 Cooper Street',
    area: 'oldmill',
    type: 'Apartment',
    status: 'rent',
    price: 2200,
    beds: 1, baths: 1, sqft: 840, year: 1912, parking: 0, lot: 'Condo',
    days: 1,
    agent: 'priya',
    desc: 'An open-plan loft in the Foundry building with exposed brick, tall arched windows and a separate sleeping platform. Bills are not included. Residents roof garden and bike room.',
    amenities: ['Exposed brick', 'Arched windows', 'Roof garden', 'Bike room', 'Pet friendly', 'Washer dryer'],
    art: { style: 'loft', sky: 'dusk', wall: '#8f4a3a', roof: '#2a3441', accent: '#c8993f', trees: 2, treeKind: 'round', seed: 107 }
  }
];

/* -------------------------------------------------------------------------
   AGENTS
   avatar: parameters for the SVG portrait generator in script.js.
   ------------------------------------------------------------------------- */
const AGENTS = [
  {
    id: 'daniela',
    name: 'Daniela Marchetti',
    role: 'Principal broker',
    areas: 'Highcrest and Harbour Quay',
    specialties: ['Luxury homes', 'Waterfront', 'Relocation'],
    languages: ['English', 'Italian'],
    sold: 312, rating: 4.9, years: 18,
    avatar: { bg1: '#c9d9e8', bg2: '#8fb0cf', skin: '#e8b998', hair: '#2b1d17', hairStyle: 'long', shirt: '#0b1b2b', glasses: false }
  },
  {
    id: 'samir',
    name: 'Samir Haddad',
    role: 'Senior sales agent',
    areas: 'Old Mill and Eastgate',
    specialties: ['First-time buyers', 'Lofts', 'New builds'],
    languages: ['English', 'Arabic', 'French'],
    sold: 187, rating: 4.9, years: 9,
    avatar: { bg1: '#f0dcb8', bg2: '#d1a95e', skin: '#b9825c', hair: '#171210', hairStyle: 'short', shirt: '#2f5d62', glasses: true }
  },
  {
    id: 'priya',
    name: 'Priya Nair',
    role: 'Head of lettings',
    areas: 'All neighbourhoods',
    specialties: ['Rentals', 'Landlord services', 'Corporate lets'],
    languages: ['English', 'Hindi', 'Malayalam'],
    sold: 264, rating: 4.8, years: 11,
    avatar: { bg1: '#dde6ea', bg2: '#9db4bf', skin: '#9d6b4a', hair: '#120c0a', hairStyle: 'bun', shirt: '#b4553a', glasses: false }
  },
  {
    id: 'tom',
    name: 'Tom Whitaker',
    role: 'Family homes specialist',
    areas: 'Elm Park',
    specialties: ['Family homes', 'Valuations', 'Downsizing'],
    languages: ['English', 'Spanish'],
    sold: 241, rating: 4.9, years: 14,
    avatar: { bg1: '#d8e4d6', bg2: '#8fae93', skin: '#f0c7a6', hair: '#8a5a32', hairStyle: 'fade', shirt: '#233446', glasses: true }
  }
];
