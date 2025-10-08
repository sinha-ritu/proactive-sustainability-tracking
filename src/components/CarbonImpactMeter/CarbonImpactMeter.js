import React, { useState, useEffect } from 'react';
import { calculateShippingImpact, calculatePackagingImpact, calculateProductImpact } from '../../services/CarbonFootprintService';
import './CarbonImpactMeter.css';

const CarbonImpactMeter = ({ shippingInfo, packagingInfo, productInfo }) => {
    const [totalFootprint, setTotalFootprint] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        const calculateTotalFootprint = async () => {
            if (!shippingInfo || !packagingInfo || !productInfo) {
                return;
            }

            setLoading(true);
            setError(null);
            try {
                const shipping = await calculateShippingImpact(shippingInfo.distance, shippingInfo.mode, shippingInfo.weight);
                const packaging = await calculatePackagingImpact(packagingInfo.material, packagingInfo.weight);
                const product = await calculateProductImpact(productInfo.category, productInfo.weight);

                setTotalFootprint(shipping + packaging + product);
            } catch (err) {
                setError(err.message);
                console.error(err);
            }
            setLoading(false);
        };

        calculateTotalFootprint();
    }, [shippingInfo, packagingInfo, productInfo]);

    if (error) {
        return (
            <div className="carbon-impact-meter">
                <h3>Carbon Impact</h3>
                <p className="error">{error}</p>
            </div>
        );
    }

    return (
        <div className="carbon-impact-meter">
            <h3>Carbon Impact</h3>
            {loading ? (
                <p>Calculating...</p>
            ) : (
                <p>{totalFootprint.toFixed(2)} kgCO2e</p>
            )}
        </div>
    );
};

export default CarbonImpactMeter;