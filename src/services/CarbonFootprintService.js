const API_BASE_URL = 'https://preview.api.climatiq.io/classifications/v2-preview1';
const API_KEY = process.env.REACT_APP_CLIMATIQ_API_KEY;

const headers = {
    'Authorization': `Bearer ${API_KEY}`,
    'Content-Type': 'application/json'
};

// Fallback emission factors (example values, can be expanded)
const diyEmissionFactors = {
    shipping: {
        // kg CO2e per ton-km
        road: 0.18,
        air: 0.6,
        sea: 0.02,
    },
    packaging: {
        // kg CO2e per kg of material
        cardboard: 0.8,
        plastic: 2.5,
    },
    product: {
        // kg CO2e per kg of product (generic)
        electronics: 5.0,
        clothing: 10.0,
        default: 2.0
    }
};

// --- DIY Calculation Functions ---
const diyCalculateShippingImpact = (distance, mode, weight) => {
    const factor = diyEmissionFactors.shipping[mode] || diyEmissionFactors.shipping.road;
    const weightInTons = weight / 1000;
    // Formula: distance (km) * weight (tons) * factor (kgCO2e/ton-km)
    return distance * weightInTons * factor;
};

const diyCalculatePackagingImpact = (material, weight) => {
    const factor = diyEmissionFactors.packaging[material] || 1.0; // Default factor
    // Formula: weight (kg) * factor (kgCO2e/kg)
    return weight * factor;
};

const diyCalculateProductImpact = (category, weight) => {
    const factor = diyEmissionFactors.product[category] || diyEmissionFactors.product.default;
    // Formula: weight (kg) * factor (kgCO2e/kg)
    return weight * factor;
};


// --- Main Calculation Functions with Fallback ---
export const calculateShippingImpact = async (distance, mode, weight) => {
    try {
        if (!API_KEY) throw new Error('API key not set');
        const response = await fetch(`${API_BASE_URL}/estimate`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                // emission_factor: "freight_vehicle-vehicle_type_hgv-fuel_source_na-engine_size_na-vehicle_age_na-vehicle_weight_na",
                parameters: { distance: distance, weight: weight }
            })
        });
        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({ message: response.statusText }));
            throw new Error(`API Error: ${errorBody.message || 'Unknown error'}`);
        }
        const data = await response.json();
        return data.co2e;
    } catch (error) {
        console.warn(`Climatiq API failed for shipping. Using fallback calculation. Reason: ${error.message}`);
        return diyCalculateShippingImpact(distance, mode, weight);
    }
};

export const calculatePackagingImpact = async (material, weight) => {
    try {
        if (!API_KEY) throw new Error('API key not set');
        const response = await fetch(`${API_BASE_URL}/estimate`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                emission_factor: "packaging-type_carton-material_paper",
                parameters: { weight: weight }
            })
        });
        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({ message: response.statusText }));
            throw new Error(`API Error: ${errorBody.message || 'Unknown error'}`);
        }
        const data = await response.json();
        return data.co2e;
    } catch (error) {
        console.warn(`Climatiq API failed for packaging. Using fallback calculation. Reason: ${error.message}`);
        return diyCalculatePackagingImpact(material, weight);
    }
};

export const calculateProductImpact = async (category, weight) => {
    // For product impact, we'll just use the DIY method for now as it's highly dependent on internal data.
    return diyCalculateProductImpact(category, weight);
};
