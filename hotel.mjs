// Single source of truth for Harborview Hotel's rooms, surroundings, and guest information.
// Both the web UI (/api/catalog) and the MCP concierge tools (/api/mcp) read from this module
// so the website and AI answers never drift out of sync.

export const HOTEL_INFO = {
  name: 'Harborview Hotel',
  tagline: 'Coastal calm, timeless hospitality since 1960.',
  founded: 1960,
  totalRooms: 30,
  summary:
    'Harborview Hotel blends warm hospitality with serene coastal comfort. Originally welcoming travelers since 1960, the property offers 30 air-conditioned rooms and villas, on-site parking, a restaurant, spa services, and quick access to the beach, temple, and botanical park.',
  highlights: [
    'Welcoming guests since 1960',
    '30 fully air-conditioned rooms, suites, and villas',
    'Complimentary on-site parking for guests',
    'Restaurant, spa, and private event spaces',
    '5-minute drive to Harborview Beach and 4 minutes to Old Town Temple',
  ],
  amenities: [
    'Air conditioning in every room',
    'Free Wi-Fi throughout the property',
    'On-site car parking',
    'All-day dining restaurant',
    'Rejuvenating spa & wellness',
    'Swimming pool with sun deck',
    'Versatile event & celebration spaces',
    '24-hour front desk and concierge',
  ],
  policies: {
    checkIn: '14:00',
    checkOut: '11:00',
    parking: 'Complimentary on-site parking available for all guests.',
    cancellation: 'Free cancellation up to 48 hours before arrival (demo policy).',
    breakfast: 'Breakfast buffet served daily from 07:00 to 10:00.',
  },
  contact: {
    phone: '+91 00000 00000 (demo)',
    email: 'concierge@harborview.example',
    address: 'Beachfront Road, near Old Town Temple (demo address)',
    hours: 'Front desk open 24/7',
  },
};

export const ROOMS = [
  {
    id: 'deluxe-suite',
    name: 'Deluxe Suite',
    category: 'suite',
    pricePerNightUsd: 120,
    maxGuests: 3,
    sizeSqm: 38,
    bedType: 'King or Twin beds',
    view: 'Ocean view',
    image: 'img/deluxe-suite.png',
    amenities: ['ocean view', 'air conditioning', 'wifi', 'breakfast', 'balcony'],
    description:
      'Sun-lit suite with floor-to-ceiling sea views, warm timber accents, plush bedding, and a calm sitting corner.',
  },
  {
    id: 'tropical-villa',
    name: 'Tropical Villa',
    category: 'villa',
    pricePerNightUsd: 240,
    maxGuests: 4,
    sizeSqm: 85,
    bedType: 'King bed + lounge daybed',
    view: 'Beachfront & private deck',
    image: 'img/tropical-villa.png',
    amenities: ['private pool', 'beachfront', 'deck', 'air conditioning', 'wifi', 'breakfast', 'parking'],
    description:
      'Standalone beachfront villa featuring a private timber deck, plunge pool, open-air lounge, and direct palm-lined views.',
  },
  {
    id: 'pool-view-room',
    name: 'Pool View Room',
    category: 'pool',
    pricePerNightUsd: 95,
    maxGuests: 2,
    sizeSqm: 30,
    bedType: 'Queen bed',
    view: 'Pool & palm garden',
    image: 'img/pool-view.png',
    amenities: ['pool view', 'air conditioning', 'wifi', 'parking', 'garden access'],
    description:
      'Relaxed coastal room overlooking the turquoise pool and coconut palms, ideal for couples seeking easy poolside mornings.',
  },
  {
    id: 'heritage-family-room',
    name: 'Heritage Family Room',
    category: 'family',
    pricePerNightUsd: 150,
    maxGuests: 4,
    sizeSqm: 48,
    bedType: 'Two double beds',
    view: 'Evening courtyard',
    image: 'img/evening-hero.png',
    amenities: ['family friendly', 'air conditioning', 'wifi', 'breakfast', 'parking', 'seating area'],
    description:
      'Spacious multi-bed room inspired by Harborview Hotel’s 1960 heritage wing, designed for families traveling together.',
  },
];

export const SURROUNDINGS = [
  {
    id: 'harborview-beach',
    name: 'Harborview Beach',
    type: 'beach',
    distanceKm: 2.0,
    travelTime: '5 min drive',
    image: 'img/beach.png',
    description: 'Clean white shoreline and calm turquoise water, perfect for morning walks and sunset views.',
  },
  {
    id: 'old-town-temple',
    name: 'Old Town Temple',
    type: 'temple',
    distanceKm: 1.5,
    travelTime: '4 min drive',
    image: 'img/temple.png',
    description: 'Historic temple and cultural landmark known for its colorful architecture and peaceful morning rituals.',
  },
  {
    id: 'central-botanical-park',
    name: 'Central Botanical Park',
    type: 'park',
    distanceKm: 0.8,
    travelTime: '12 min walk',
    image: 'img/pool-view.png',
    description: 'Quiet landscaped gardens and shaded walking trails just a short stroll from the hotel.',
  },
];

export const ROOM_CATEGORIES = [...new Set(ROOMS.map((room) => room.category))].sort();
export const ATTRACTION_TYPES = [...new Set(SURROUNDINGS.map((place) => place.type))].sort();
export const INFO_TOPICS = ['all', 'about', 'amenities', 'policies', 'contact'];

export const HOTEL_TOOLS = [
  {
    name: 'search_rooms',
    description:
      'Search Harborview Hotel rooms by category, maximum nightly price (USD), minimum guest capacity, or amenity keyword. With no arguments, returns all available room types.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ROOM_CATEGORIES,
          description: 'Filter by room category. Leave out for any category.',
        },
        maxPriceUsd: {
          type: 'number',
          exclusiveMinimum: 0,
          description: 'Maximum nightly rate in USD. Leave out for any budget.',
        },
        guests: {
          type: 'number',
          minimum: 1,
          description: 'Minimum number of guests the room must sleep.',
        },
        amenity: {
          type: 'string',
          description: 'Optional amenity keyword such as "ocean view", "private pool", "breakfast", or "parking".',
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_surroundings',
    description:
      'List nearby attractions around Harborview Hotel, optionally filtered by type or maximum distance in kilometers. With no arguments, returns all attractions.',
    inputSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ATTRACTION_TYPES,
          description: 'Filter by attraction type: beach, temple, or park.',
        },
        maxDistanceKm: {
          type: 'number',
          exclusiveMinimum: 0,
          description: 'Maximum distance from the hotel in kilometers.',
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_hotel_info',
    description:
      'Return official details about Harborview Hotel including heritage story, amenities, check-in/out policies, and contact info.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          enum: INFO_TOPICS,
          description: 'Which section of hotel info to return. Defaults to "all".',
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

function parseOptionalPositiveNumber(value, name) {
  if (value === undefined || value === null || value === '') {
    return { value: null };
  }
  const num = typeof value === 'string' ? Number(value.trim()) : value;
  if (typeof num === 'number' && Number.isFinite(num) && num > 0) {
    return { value: num };
  }
  return { error: `${name} must be a positive number, or left out. Received ${JSON.stringify(value)}.` };
}

export function searchRooms(args = {}) {
  const maxPrice = parseOptionalPositiveNumber(args.maxPriceUsd, 'maxPriceUsd');
  if ('error' in maxPrice) {
    return maxPrice;
  }
  const guests = parseOptionalPositiveNumber(args.guests, 'guests');
  if ('error' in guests) {
    return guests;
  }

  const category = typeof args.category === 'string' ? args.category.trim().toLowerCase() : null;
  const amenity = typeof args.amenity === 'string' ? args.amenity.trim().toLowerCase() : null;

  const matches = ROOMS.filter((room) => {
    if (category && room.category !== category) {
      return false;
    }
    if (maxPrice.value !== null && room.pricePerNightUsd > maxPrice.value) {
      return false;
    }
    if (guests.value !== null && room.maxGuests < guests.value) {
      return false;
    }
    if (amenity && !room.amenities.some((item) => item.toLowerCase().includes(amenity))) {
      return false;
    }
    return true;
  });

  return { rooms: matches };
}

export function getSurroundings(args = {}) {
  const maxDistance = parseOptionalPositiveNumber(args.maxDistanceKm, 'maxDistanceKm');
  if ('error' in maxDistance) {
    return maxDistance;
  }
  const type = typeof args.type === 'string' ? args.type.trim().toLowerCase() : null;

  const matches = SURROUNDINGS.filter((place) => {
    if (type && place.type !== type) {
      return false;
    }
    if (maxDistance.value !== null && place.distanceKm > maxDistance.value) {
      return false;
    }
    return true;
  });

  return { attractions: matches };
}

export function getHotelInfo(args = {}) {
  const topic = typeof args.topic === 'string' ? args.topic.trim().toLowerCase() : 'all';
  if (!INFO_TOPICS.includes(topic)) {
    return { error: `topic must be one of ${INFO_TOPICS.join(', ')}. Received ${JSON.stringify(args.topic)}.` };
  }
  if (topic === 'about') {
    return {
      name: HOTEL_INFO.name,
      tagline: HOTEL_INFO.tagline,
      founded: HOTEL_INFO.founded,
      totalRooms: HOTEL_INFO.totalRooms,
      summary: HOTEL_INFO.summary,
      highlights: HOTEL_INFO.highlights,
    };
  }
  if (topic === 'amenities') {
    return { amenities: HOTEL_INFO.amenities };
  }
  if (topic === 'policies') {
    return { policies: HOTEL_INFO.policies };
  }
  if (topic === 'contact') {
    return { contact: HOTEL_INFO.contact };
  }
  return { ...HOTEL_INFO };
}
