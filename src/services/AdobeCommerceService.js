// Mock data for products, customers, and orders
import mockProductsData from '../products.json';

const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY || 'your_google_maps_api_key_here';
const geocodeCache = new Map();
let storeAddressWithCoords = null;
let enrichedMockOrders = null;

// --- Core Service Functions ---

export const geocodeAddress = async (address) => {
    const addressKey = JSON.stringify(address);
    if (geocodeCache.has(addressKey)) {
        return geocodeCache.get(addressKey);
    }

    const formattedAddress = encodeURIComponent(
        `${address.street || ''} ${address.houseNumber || ''}, ${address.postcode || ''} ${address.city || ''}, ${address.country || ''}`
    );
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${formattedAddress}&key=${apiKey}`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        if (data.status === "OK" && data.results.length > 0) {
            const location = data.results[0].geometry.location; // { lat, lng }
            geocodeCache.set(addressKey, location);
            return location;
        } else {
            console.warn("Geocoding failed:", data.status, formattedAddress);
            geocodeCache.set(addressKey, null); // Cache failure to avoid retries
            return null;
        }
    } catch (err) {
        console.error("Geocoding error:", err);
        return null;
    }
};

export const calculateDistance = async (origin, destination) => {
    // Check if inputs are addresses or already geocoded coordinates
    const originCoords = (origin.geocode.lat && origin.geocode.lng) ? origin.geocode : await geocodeAddress(origin);
    const destCoords = (destination.lat && destination.lng) ? {lat: destination.lat, lng: destination.lng} : await geocodeAddress(destination);

    if (originCoords && destCoords) {
        const R = 6371; // Earth radius in km
        const dLat = (destCoords.lat - originCoords.lat) * Math.PI / 180;
        const dLon = (destCoords.lng - originCoords.lng) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(originCoords.lat * Math.PI / 180) * Math.cos(destCoords.lat * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
    return 1; // Fallback distance
};


// --- Data Fetching ---

export const fetchStoreAddress = async () => {
    if (storeAddressWithCoords) {
        return storeAddressWithCoords;
    }
    console.log("Fetching and geocoding store address for the first time...");
    const address = {
        street: 'Oosterdoksstraat',
        houseNumber: '80',
        city: 'Amsterdam',
        postcode: '1011 DK',
        country: 'NL',
    };
    const geocodeData = await geocodeAddress(address);
    storeAddressWithCoords = { ...address, geocode: geocodeData };
    return storeAddressWithCoords;
};

export const fetchOrders = async () => {
    if (enrichedMockOrders) {
        return Promise.resolve(enrichedMockOrders);
    }
    console.log("Enriching mock orders for the first time...");
    const storeAddress = await fetchStoreAddress();
    enrichedMockOrders = await Promise.all(mockOrders.map(async (order) => {
        const customer = mockCustomers.find(c => c.id === order.customerId);
        const position = await geocodeAddress(order.shipping_address);
        const distance = await calculateDistance(storeAddress, position);

        return {
            ...order,
            customerName: customer ? customer.name : 'Unknown Customer',
            position: position,
            distance: distance,
        };
    }));


    return Promise.resolve(enrichedMockOrders);
};

export const fetchOrderById = async (orderId) => {
    console.log(`Fetching mock order by ID: ${orderId}`);
    if (!enrichedMockOrders) {
        await fetchOrders();
    }
    const order = enrichedMockOrders.find(o => o.id === orderId);
    return Promise.resolve(order);
};


export const fetchCustomers = async () => {
  console.log("Fetching mock customers...");
  return Promise.resolve(mockCustomers);
};

export const fetchProducts = async () => {
  console.log("Fetching mock products...");
  return Promise.resolve([...mockProductsData, offsetProduct]);
};

// --- Mock Options for Forms ---

export const fetchMaterialOptions = async () => {
  return Promise.resolve([ { label: 'Cotton', value: 'cotton' }, { label: 'Plastic', value: 'plastic' } ]);
};
export const fetchPackagingOptions = async () => {
  return Promise.resolve([ { label: 'Standard Box', value: 'box' }, { label: 'Polybag', value: 'polybag' } ]);
};
export const fetchPackagingFactorOptions = async () => {
  return Promise.resolve([ { label: 'Standard', value: '1.0' }, { label: 'Minimal', value: '0.8' } ]);
};
export const fetchCategoryOptions = async () => {
  return Promise.resolve([ { label: 'Fashion', value: 'fashion' }, { label: 'Electronics', value: 'electronics' } ]);
};


// --- Mock Data Definitions ---

const offsetProduct =  {
    "id": 1, "sku": "CARBON-OFFSET-2EUR", "name": "Carbon Offset Contribution",
    "short_description": "Make your order carbon neutral with a €2 contribution.",
    "description": "Support certified projects to offset the carbon footprint of your purchase.",
    "image": "https://picsum.photos/seed/CARBON-OFFSET-2EUR/400/400", "eco_friendly": true, "category": "Donation",
    "price": 2.00, "currency": "EUR", "weight": 0, "packaging": "none", "packaging_factors": 0,
    "packaging_dimensions": { "length": 0, "width": 0, "height": 0 }, "material_label": "N/A",
    "packaging_label": "None", "packaging_factors_label": "None",
    "price_range": { "maximum_price": { "final_price": { "value": 2.00, "currency": "EUR" } } }
};

const mockProducts = mockProductsData;

const mockCustomers = [
    { id: 'CUST-001', name: 'Ritu Sinha', address: { street: 'Genkersteenweg', houseNumber: '76/3', postcode: '3500', city: 'Hasselt', country: 'BE' } },
    { id: 'CUST-002', name: 'Nicky T', address: { street: 'C-mine', houseNumber: '1/B13', postcode: '3600', city: 'Genk', country: 'BE' } },
    { id: 'CUST-003', name: 'Pieter van den Berg', address: { street: 'Kerkstraat', houseNumber: '101', postcode: '1017 GC', city: 'Amsterdam', country: 'NL' } },
    { id: 'CUST-004', name: 'Sophie Dubois', address: { street: 'Coolsingel', houseNumber: '40', postcode: '3011 AD', city: 'Rotterdam', country: 'NL' } },
    { id: 'CUST-005', name: 'Lucas Peeters', address: { street: 'Grote Markt', houseNumber: '5', postcode: '1000', city: 'Brussel', country: 'BE' } },
    { id: 'CUST-006', name: 'Emma de Vries', address: { street: 'Nieuwe Binnenweg', houseNumber: '15', postcode: '3014 GA', city: 'Rotterdam', country: 'NL' } },
    { id: 'CUST-007', name: 'Louis Martin', address: { street: 'Place Royale', houseNumber: '1', postcode: '1000', city: 'Bruxelles', country: 'BE' } },
    { id: 'CUST-008', name: 'Fleur Jacobs', address: { street: 'Meir', houseNumber: '50', postcode: '2000', city: 'Antwerpen', country: 'BE' } },
    { id: 'CUST-009', name: 'Daan Bakker', address: { street: 'Oudegracht', houseNumber: '187', postcode: '3511 NE', city: 'Utrecht', country: 'NL' } },
    { id: 'CUST-010', name: 'Camille Lefevre', address: { street: 'Graslei', houseNumber: '1', postcode: '9000', city: 'Gent', country: 'BE' } },
    { id: 'CUST-011', name: 'Thomas Mertens', address: { street: 'Korenmarkt', houseNumber: '10', postcode: '9000', city: 'Gent', country: 'BE' } },
    { id: 'CUST-012', name: 'Lotte Jansen', address: { street: 'Spui', houseNumber: '1', postcode: '2511 AA', city: 'Den Haag', country: 'NL' } },
    { id: 'CUST-013', name: 'Alexandre Moreau', address: { street: 'Vredenburg', houseNumber: '40', postcode: '3511 BD', city: 'Utrecht', country: 'NL' } },
    { id: 'CUST-014', name: 'Eva Willems', address: { street: 'Vismarkt', houseNumber: '1', postcode: '8000', city: 'Brugge', country: 'BE' } },
    { id: 'CUST-015', name: 'Thijs Dijkstra', address: { street: 'Grote Markt', houseNumber: '22', postcode: '6511 KB', city: 'Nijmegen', country: 'NL' } },
    { id: 'CUST-016', name: 'Chloé Rousseau', address: { street: 'Damrak', houseNumber: '70', postcode: '1012 LM', city: 'Amsterdam', country: 'NL' } },
    { id: 'CUST-017', name: 'Stijn de Haan', address: { street: 'Westerkade', houseNumber: '1', postcode: '3511 HB', city: 'Utrecht', country: 'NL' } },
    { id: 'CUST-018', name: 'Manon Garcia', address: { street: 'Grand Place', houseNumber: '1', postcode: '1000', city: 'Bruxelles', country: 'BE' } },
    { id: 'CUST-019', name: 'Lars de Wit', address: { street: 'Rue Neuve', houseNumber: '100', postcode: '1000', city: 'Bruxelles', country: 'BE' } },
    { id: 'CUST-020', name: 'Juliette Bernard', address: { street: 'Markthal', houseNumber: '1', postcode: '3011 PA', city: 'Rotterdam', country: 'NL' } },
];

const mockOrders = [
    {
        id: 'ORD-001',
        customerId: 'CUST-001',
        order_date: '2024-05-20T10:00:00Z',
        shipping_address: mockCustomers[0].address,
        shipping_method: 'express',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-001'), quantity: 1 },
            { ...mockProducts.find(p => p.sku === 'PROD-005'), quantity: 1 }
        ]
    },
    {
        id: 'ORD-002',
        customerId: 'CUST-002',
        order_date: '2024-05-19T14:30:00Z',
        shipping_address: mockCustomers[1].address,
        shipping_method: 'eco',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-007'), quantity: 2 },
        ]
    },
    {
        id: 'ORD-003',
        customerId: 'CUST-003',
        order_date: '2024-05-18T09:00:00Z',
        shipping_address: mockCustomers[2].address,
        shipping_method: 'standard',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-015'), quantity: 1 },
            { ...mockProducts.find(p => p.sku === 'PROD-010'), quantity: 1 },
            { ...offsetProduct, quantity: 1 }
        ]
    },
    {
        id: 'ORD-004',
        customerId: 'CUST-004',
        order_date: '2024-05-21T11:00:00Z',
        shipping_address: mockCustomers[3].address,
        shipping_method: 'standard',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-002'), quantity: 1 },
        ]
    },
    {
        id: 'ORD-005',
        customerId: 'CUST-005',
        order_date: '2024-05-20T18:00:00Z',
        shipping_address: mockCustomers[4].address,
        shipping_method: 'eco',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-006'), quantity: 1 },
            { ...mockProducts.find(p => p.sku === 'PROD-008'), quantity: 3 },
        ]
    },
    {
        id: 'ORD-006',
        customerId: 'CUST-001',
        order_date: '2024-05-22T08:00:00Z',
        shipping_address: mockCustomers[0].address,
        shipping_method: 'standard',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-012'), quantity: 5 },
        ]
    },
    {
        id: 'ORD-007',
        customerId: 'CUST-003',
        order_date: '2024-05-21T15:00:00Z',
        shipping_address: mockCustomers[2].address,
        shipping_method: 'express',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-020'), quantity: 1 },
        ]
    },
    {
        id: 'ORD-008',
        customerId: 'CUST-004',
        order_date: '2024-05-20T12:00:00Z',
        shipping_address: mockCustomers[3].address,
        shipping_method: 'eco',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-011'), quantity: 1 },
            { ...offsetProduct, quantity: 1 }
        ]
    },
    {
        id: 'ORD-009',
        customerId: 'CUST-002',
        order_date: '2024-05-19T10:00:00Z',
        shipping_address: mockCustomers[1].address,
        shipping_method: 'standard',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-003'), quantity: 1 },
        ]
    },
    {
        id: 'ORD-010',
        customerId: 'CUST-005',
        order_date: '2024-05-18T16:00:00Z',
        shipping_address: mockCustomers[4].address,
        shipping_method: 'express',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-018'), quantity: 1 },
        ]
    },
    {
        id: 'ORD-011',
        customerId: 'CUST-001',
        order_date: '2024-05-23T11:00:00Z',
        shipping_address: mockCustomers[0].address,
        shipping_method: 'eco',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-006'), quantity: 2 },
        ]
    },
    {
        id: 'ORD-012',
        customerId: 'CUST-002',
        order_date: '2024-05-22T13:00:00Z',
        shipping_address: mockCustomers[1].address,
        shipping_method: 'standard',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-014'), quantity: 1 },
        ]
    },
    {
        id: 'ORD-013',
        customerId: 'CUST-003',
        order_date: '2024-05-21T18:00:00Z',
        shipping_address: mockCustomers[2].address,
        shipping_method: 'express',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-004'), quantity: 1 },
            { ...offsetProduct, quantity: 1 }
        ]
    },
    {
        id: 'ORD-014',
        customerId: 'CUST-004',
        order_date: '2024-05-20T09:00:00Z',
        shipping_address: mockCustomers[3].address,
        shipping_method: 'eco',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-013'), quantity: 1 },
        ]
    },
    {
        id: 'ORD-015',
        customerId: 'CUST-005',
        order_date: '2024-05-19T11:00:00Z',
        shipping_address: mockCustomers[4].address,
        shipping_method: 'standard',
        items: [
            { ...mockProducts.find(p => p.sku === 'PROD-016'), quantity: 1 },
        ]
    }
];
