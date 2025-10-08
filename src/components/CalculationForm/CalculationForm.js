import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { fetchProducts, fetchStoreAddress, calculateDistance } from '../../services/AdobeCommerceService';


// Debounce function to delay execution
function debounce(fn, ms) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            fn(...args);
        }, ms);
    };
}

const CalculationForm = ({ onSubmit }) => {
    // Product and selection state
    const [products, setProducts] = useState([]);
    const [selectedProductSkus, setSelectedProductSkus] = useState([]);
    const [productQuantities, setProductQuantities] = useState({});
    const [productsConfirmed, setProductsConfirmed] = useState(false);
    const [confirmedProductsDetails, setConfirmedProductsDetails] = useState([]); // Holds { product, base_co2_kg }

    // Input state
    const [shippingMethod, setShippingMethod] = useState('');
    const [shippingAddress, setShippingAddress] = useState({ street: '', houseNumber: '', city: '', postcode: '', country: '' });
    const [addCarbonOffset, setAddCarbonOffset] = useState(false);

    // Data and UI state
    const [storeAddress, setStoreAddress] = useState(null);
    const [totalCo2, setTotalCo2] = useState(null);
    const [finalNudge, setFinalNudge] = useState("");
    const [loading, setLoading] = useState(true);
    const [isCalculating, setIsCalculating] = useState(false);
    const [isCalculated, setIsCalculated] = useState(false);
    const [countries, setCountries] = useState([]);

    // --- DATA LOADING ---
    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [items, address, countriesData] = await Promise.all([
                    fetchProducts(),
                    fetchStoreAddress(),
                    fetch('https://restcountries.com/v3.1/all?fields=name').then(res => res.json())
                ]);
                setProducts(items);
                setStoreAddress(address);
                setCountries(countriesData.map(c => c.name.common).sort());
            } catch (error) { console.error("Failed to load initial data:", error); }
            setLoading(false);
        };
        loadData();
    }, []);

    // --- ON-THE-FLY CO2 CALCULATION ---
    const getBaseProductFootprint = useCallback(async (product, distance, method) => {
        if (!product || !distance || !method) return { product, base_co2_kg: 0 };
        if (product.sku === 'CARBON-OFFSET-2EUR') return { product, base_co2_kg: -2.0 };

        try {
            const queryParams = new URLSearchParams({
                method: method,
                weight: product.weight || 1,
                material: product.material_label || 'cardboard',
                category: product.category ?? 'fashion',
                packaging: product.packaging_label || 'box',
                packaging_factors: product.packaging_factors_label || 'standard',
                distance: distance
            });
            const res = await fetch(`${process.env.REACT_APP_URL}/calculate?${queryParams}`);
            const data = await res.json();
            return { product, base_co2_kg: data.co2_kg };
        } catch (err) {
            console.error(`Error fetching CO₂ data for ${product.sku}`, err);
            return { product, base_co2_kg: 0 };
        }
    }, []);

    const calculateAllBaseFootprints = useCallback(async () => {
        if (!productsConfirmed || !shippingMethod || !shippingAddress.city) {
            // Clear details if required info is missing
            if (confirmedProductsDetails.length > 0) setConfirmedProductsDetails([]);
            return;
        }
        setIsCalculating(true);
        const distance = await calculateDistance(storeAddress, shippingAddress);
        const skusToProcess = Object.keys(productQuantities);

        const footprintPromises = skusToProcess.map(sku => {
            const product = products.find(p => p.sku === sku);
            return getBaseProductFootprint(product, distance, shippingMethod);
        });

        const results = await Promise.all(footprintPromises);
        setConfirmedProductsDetails(results);
        setIsCalculating(false);
        setIsCalculated(true);
    }, [products, productQuantities, productsConfirmed, shippingMethod, shippingAddress, storeAddress, getBaseProductFootprint, confirmedProductsDetails.length]);

    // Debounced version of the calculation
    const debouncedCalculateFootprints = useMemo(() => debounce(calculateAllBaseFootprints, 1000), [calculateAllBaseFootprints]);

    // This effect triggers the on-the-fly calculations
    useEffect(() => {
        debouncedCalculateFootprints();
    }, [productQuantities, shippingMethod, shippingAddress, debouncedCalculateFootprints]);


    // --- EVENT HANDLERS ---
    const handleProductSelection = (e) => {
        const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
        setSelectedProductSkus(selectedOptions);
    };

    const handleConfirmClick = () => {
        if (selectedProductSkus.length === 0) {
            alert('Please select at least one product.');
            return;
        }
        const initialQuantities = selectedProductSkus.reduce((acc, sku) => {
            acc[sku] = 1; // Default quantity to 1
            return acc;
        }, {});
        setProductQuantities(initialQuantities);
        setProductsConfirmed(true);
    };

    const handleQuantityChange = (sku, quantity) => {
        const numQuantity = parseInt(quantity, 10) || 1;
        setProductQuantities(prev => ({ ...prev, [sku]: numQuantity }));
    };

    const handleChangeSelectionClick = () => {
        setProductsConfirmed(false);
        // Keep selectedProductSkus to pre-select items
        setProductQuantities({});
        setConfirmedProductsDetails([]);
        setTotalCo2(null);
        setFinalNudge('');
    };

    const handleAddressChange = (e) => {
        setShippingAddress(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const calculateFinalFootprint = async (e) => {
        e.preventDefault();
        setFinalNudge('🧠 Generating AI-powered summary...'); // Set a loading message

        let total = confirmedProductsDetails.reduce((acc, item) => {
            const quantity = productQuantities[item.product.sku] || 1;
            return acc + (item.base_co2_kg * quantity);
        }, 0);

        if (addCarbonOffset) {
            total -= 2.0; // Subtract 2kg for the offset
        }

        setTotalCo2(total);

        // --- START AI NUDGE GENERATION ---
        const totalWeight = confirmedProductsDetails.reduce((acc, item) => {
            const quantity = productQuantities[item.product.sku] || 1;
            return acc + ((item.product.weight || 0) * quantity);
        }, 0);

        const ecoFriendlyItemCount = Object.keys(productQuantities).filter(sku => {
            const product = products.find(p => p.sku === sku);
            return product && product.eco_friendly;
        }).length;

        // Have to recalculate distance here or pass it down through state
        const distance = await calculateDistance(storeAddress, shippingAddress);

        const orderSummary = {
            total_co2: total,
            total_weight: totalWeight,
            item_count: Object.keys(productQuantities).length,
            eco_friendly_item_count: ecoFriendlyItemCount,
            shipping_method: shippingMethod,
            has_carbon_offset: addCarbonOffset,
            distance: distance
        };

        try {
            const response = await fetch(`${process.env.REACT_APP_URL}/generate-final-nudge`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderSummary),
            });
            const nudgeData = await response.json();
            setFinalNudge(nudgeData.nudge);
        } catch (error) {
            console.error("Failed to generate final nudge:", error);
            setFinalNudge("Could not generate an AI summary, but your total footprint is calculated.");
        }
        // --- END AI NUDGE GENERATION ---

        if (onSubmit) { /* ... existing onSubmit logic ... */ }
    };

    return (
        <div className="container mt-5">
            <div className="card-content">
                <h3>Carbon Footprint Calculator</h3>
                <form onSubmit={calculateFinalFootprint}>
                    {!productsConfirmed ? (
                        <>
                            <div className="mb-3">
                                <label htmlFor="product-select" className="form-label text-[#E6FF00] pt-6">Select Products</label>
                                {loading ? <p>Loading products...</p> : (
                                    <select multiple value={selectedProductSkus} onChange={handleProductSelection} className="form-select" id="product-select" style={{ height: '200px' }}>
                                        {products.filter(p => p.sku !== 'CARBON-OFFSET-2EUR').map(p => (
                                            <option key={p.sku} value={p.sku}>{`${p.name} - ${p.price_range.maximum_price.final_price.value} ${p.price_range.maximum_price.final_price.currency}`}</option>
                                        ))}
                                    </select>
                                )}
                            </div>
                            <button type="button" className="ml-auto bg-[#002F29] text-[#F3EEE4] px-4 py-2 rounded hover:bg-[#E6FF00] hover:text-[#002F29] transition" onClick={handleConfirmClick}>Confirm Products</button>
                        </>
                    ) : (
                        <>
                            <button type="button" className="ml-auto text-[#E6FF00] px-4 py-2 hover:text-[#E6FF00] transition" onClick={handleChangeSelectionClick}>&larr; Change Selection</button>
                            <div className="flex mb-4">
                                <div className="checkout-left rounded-md flex-1 mr-3 p-4 bg-[#F3EEE4]">
                                    <h5 className="text-[#002F29] mt-0">Selected Items</h5>
                                    <table className="table">
                                        <thead>
                                            <tr>
                                                <th>Product</th>
                                                <th>Quantity</th>
                                                <th>Carbon Impact {isCalculating && "(Calculating...)"}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {Object.keys(productQuantities).map(sku => {
                                                const product = products.find(p => p.sku === sku);
                                                const details = confirmedProductsDetails.find(d => d.product.sku === sku);
                                                const base_co2_kg = details ? details.base_co2_kg : 0;
                                                const quantity = productQuantities[sku] || 1;
                                                const dynamic_co2 = base_co2_kg * quantity;

                                                return (
                                                    <tr key={sku}>
                                                        <td>{product.name}</td>
                                                        <td>
                                                            <input type="number" min="1" value={quantity} onChange={(e) => handleQuantityChange(sku, e.target.value)} className="form-control" style={{ maxWidth: '80px' }} />
                                                        </td>
                                                        <td>
                                                            {product.eco_friendly ? (
                                                                <span className="text-success">🌱 Eco-friendly Choice!</span>
                                                            ) : (
                                                                <span>
                                                                    {!isCalculated || isCalculating ? (
                                                                        <span
                                                                        className="skeleton-text"
                                                                        style={{
                                                                            width: '100px',
                                                                            height: '1em',
                                                                            display: 'inline-block',
                                                                            verticalAlign: 'middle',
                                                                            borderRadius: '4px',
                                                                        }}
                                                                        />
                                                                    ) : (
                                                                        `${dynamic_co2.toFixed(3)} kg CO₂`
                                                                    )}
                                                                </span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                                <div class="checkout-right rounded-md flex-1 ml-3 p-4 bg-[#F3EEE4]">
                                    <div className="mb-3">
                                        <h5 className='text-[#002F29] mt-0'>Shipping Address</h5>
                                        <div className="row">
                                            <div className="col-md-6 mb-2"><input type="text" name="street" placeholder="Street" className="form-control" onChange={handleAddressChange} value={shippingAddress.street} /></div>
                                            <div className="col-md-6 mb-2"><input type="text" name="houseNumber" placeholder="House Number" className="form-control" onChange={handleAddressChange} value={shippingAddress.houseNumber} /></div>
                                            <div className="col-md-6 mb-2"><input type="text" name="city" placeholder="City" className="form-control" onChange={handleAddressChange} value={shippingAddress.city} /></div>
                                            <div className="col-md-6 mb-2"><input type="text" name="postcode" placeholder="Postcode" className="form-control" onChange={handleAddressChange} value={shippingAddress.postcode} /></div>
                                            <div className="col-md-12"><select name="country" className="form-select" onChange={handleAddressChange} value={shippingAddress.country}><option value="">Select Country</option>{countries.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                                        </div>
                                    </div>

                                    <div className="mb-3">
                                        <h5 className='text-[#002F29] mt-0'>Shipping Method</h5>
                                        <div className="d-flex">
                                            {['express', 'eco', 'overnight', 'standard'].map(method => (
                                                <div className="form-check me-3" key={method}>
                                                    <input className="form-check-input" type="radio" name="shippingMethod" id={method} value={method} checked={shippingMethod === method} onChange={() => setShippingMethod(method)} />
                                                    <label className="form-check-label" htmlFor={method}>{method.charAt(0).toUpperCase() + method.slice(1)}</label>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="mb-3 form-check">
                                        <input type="checkbox" className="form-check-input" id="carbon-offset" checked={addCarbonOffset} onChange={(e) => setAddCarbonOffset(e.target.checked)} />
                                        <label className="form-check-label" htmlFor="carbon-offset">Add €2.00 to offset the carbon footprint of your order.</label>
                                    </div>
                                </div>
                            </div>
                            <button type="submit" className="ml-auto bg-[#002F29] text-[#F3EEE4] px-4 py-2 rounded hover:bg-[#E6FF00] hover:text-[#002F29] transition disabled:opacity-50" disabled={!shippingMethod || !shippingAddress.city}>Calculate Total Footprint</button>
                        </>
                    )}

                    {totalCo2 !== null && (
                        <div className={`alert mt-4 ${totalCo2 > 0 ? 'alert-info' : 'alert-success-tw'}`} role="alert">
                            <h4 className="alert-heading">Total Order Impact: {totalCo2.toFixed(3)} kg CO₂</h4>
                            <p>{finalNudge}</p>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
};

export default CalculationForm;
