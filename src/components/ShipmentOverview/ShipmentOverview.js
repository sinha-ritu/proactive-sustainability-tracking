// ShipmentOverview.js
import React, { useState, useEffect, useMemo } from 'react';
import { APIProvider, Map as GoogleMap, AdvancedMarker, InfoWindow } from '@vis.gl/react-google-maps';
import {
    fetchOrders,
    fetchStoreAddress,
    calculateDistance,
    geocodeAddress
} from '../../services/AdobeCommerceService';
import './ShipmentOverview.css';

// --- HELPERS ---

// Angular + Distance-based Clustering
const createAngularClusters = (points, center, k = 4) => {
    if (!center) return points.map(p => ({ ...p, cluster: 1 }));

    const toRad = (deg) => deg * Math.PI / 180;
    const toDeg = (rad) => rad * 180 / Math.PI;

    const getBearing = (startLat, startLng, endLat, endLng) => {
        const startLatRad = toRad(startLat);
        const endLatRad = toRad(endLat);
        const deltaLng = toRad(endLng - startLng);
        const y = Math.sin(deltaLng) * Math.cos(endLatRad);
        const x =
            Math.cos(startLatRad) * Math.sin(endLatRad) -
            Math.sin(startLatRad) * Math.cos(endLatRad) * Math.cos(deltaLng);
        let brng = toDeg(Math.atan2(y, x));
        return (brng + 360) % 360;
    };

    const sectorSize = 360 / k;
    let currentCluster = 1;
    return points.map((p, idx) => {
        // Angular-based cluster (start from 1 instead of 0)
        const bearing = getBearing(center.lat, center.lng, p.position.lat, p.position.lng);
        let cluster = Math.floor(bearing / sectorSize) ;

        // Distance/time-based split (if > 60 min ≈ 60 km)
        if (idx > 0) {
            const prev = points[idx - 1];
            prev.geocode = prev.position;
            const approxMinutes = calculateDistance(prev, p.position); // assume ~1 km ≈ 1 min
            if (approxMinutes > 60) {
                currentCluster++;
            }
        }

        return { ...p, cluster: cluster + (currentCluster - 1) };
    });
};

// ETA + Anomaly Simulation
const simulateEtaAndAnomalies = (order) => {
    const baseEta = 10 + Math.random() * 120;
    const packageDelay = order.items.reduce((acc, item) => acc + item.quantity, 0) * 5;
    const isDelayed = Math.random() < 0.15;
    const trafficDelay = isDelayed ? 30 + Math.random() * 60 : 0;
    const finalEta = baseEta + packageDelay + trafficDelay;
    return {
        eta: finalEta,
        isDelayed,
        anomalyMessage: isDelayed ? `Anomaly Detected: Unusual traffic. Re-routing suggested.` : null,
    };
};

// --- MAIN COMPONENT ---
const ShipmentOverview = () => {
    const [loading, setLoading] = useState(true);
    const [shipments, setShipments] = useState([]);
    const [warehousePosition, setWarehousePosition] = useState(null);
    const [selectedShipment, setSelectedShipment] = useState(null);
    const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
    const clusterColors = ['#FF5733', '#3357FF', '#33FF57', '#FF33A1', '#A133FF'];

    useEffect(() => {
        const loadAndProcessData = async () => {
            setLoading(true);
            const [orders, storeAddress] = await Promise.all([
                fetchOrders(),
                fetchStoreAddress()
            ]);

            // Geocode warehouse
            const warehousePos = storeAddress.geocode || await geocodeAddress(storeAddress);
            setWarehousePosition(warehousePos);

            // Cluster orders
            const clusteredOrders = createAngularClusters(orders, warehousePos, 4);

            // Add ETA + anomalies
            const finalShipments = clusteredOrders.map(order => ({
                ...order,
                ...simulateEtaAndAnomalies(order),
            }));

            setShipments(finalShipments);
            setLoading(false);
        };

        loadAndProcessData();
    }, [apiKey]);

    // Optimize order sequencing within each cluster
    const shipmentsByCluster = useMemo(() => {
        const createOptimizedRoute = (cluster) => {
            if (cluster.length < 2) return cluster;
            const stops = new Map();
            for (const shipment of cluster) {
                const addressKey = `${shipment.shipping_address.street}-${shipment.shipping_address.city}`;
                if (!stops.has(addressKey)) {
                    stops.set(addressKey, { position: shipment.position, shipments: [] });
                }
                stops.get(addressKey).shipments.push(shipment);
            }
            const uniqueStops = Array.from(stops.values());
            const sortedStops = [];
            let remainingStops = [...uniqueStops];
            let currentStop = remainingStops.splice(0, 1)[0];
            sortedStops.push(currentStop);
            while (remainingStops.length > 0) {
                let lastStopPos = currentStop.position;
                let nearestIndex = -1;
                let minDistance = Infinity;
                for (let i = 0; i < remainingStops.length; i++) {
                    const stop = remainingStops[i];
                    stop.geocode = stop.position;
                    const distance = calculateDistance(stop, lastStopPos);
                    if (distance < minDistance) {
                        minDistance = distance;
                        nearestIndex = i;
                    }
                }
                currentStop = remainingStops.splice(nearestIndex, 1)[0];
                sortedStops.push(currentStop);
            }
            return sortedStops.flatMap(stop => stop.shipments);
        };

        const clusters = shipments.reduce((acc, shipment) => {
            const clusterId = shipment.cluster ?? 'N/A';
            if (!acc[clusterId]) acc[clusterId] = [];
            acc[clusterId].push(shipment);
            return acc;
        }, {});

        for (const clusterId in clusters) {
            clusters[clusterId] = createOptimizedRoute(clusters[clusterId]);
        }
        return clusters;
    }, [shipments]);

    const formatAddress = (address) => {
        if (!address) return 'Address not available';
        return `${address.street || ''} ${address.houseNumber || ''}, ${address.postcode || ''} ${address.city || ''}, ${address.country || ''}`;
    };

    if (loading) {
        return <div className="shipment-overview-container"><h2>Processing Shipment Data...</h2></div>;
    }

    if (!apiKey || apiKey === "YOUR_API_KEY_HERE") {
        return <div className="shipment-overview-container"><h2>Google Maps API Key is missing.</h2><p>Please add your key to the .env file to view the map.</p></div>;
    }

    return (
        <div className='container'>
            <h1>Most efficient routes</h1>
            <div className="shipment-overview-container pt-12 rounded-5xl">
                <div className="shipment-sidebar">
                    <h3>AI-Suggested Routes</h3>
                    {Object.entries(shipmentsByCluster).map(([clusterId, clusterShipments]) => (
                        <div key={clusterId} className="cluster-group">
                            <h5 style={{ borderLeftColor: clusterColors[clusterId % clusterColors.length] }}>
                                Route Cluster {clusterId}
                            </h5>
                            <ul>
                                {clusterShipments.map(shipment => (
                                    <li key={shipment.id}
                                        onClick={() => setSelectedShipment(shipment)}
                                        className={shipment.isDelayed ? 'delayed' : ''}>
                                        <span>{shipment.id} - {shipment.customerName}</span>
                                        <span className="eta">ETA: {shipment.eta.toFixed(0)} min</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
                <div className="shipment-map-container">
                    <APIProvider apiKey={apiKey}>
                        <GoogleMap center={warehousePosition || { lat: 52.37, lng: 4.89 }} zoom={7} mapId="SHIPMENT_MAP">
                            {warehousePosition && (
                                <AdvancedMarker position={warehousePosition}>
                                    <div className="marker warehouse-marker">W</div>
                                </AdvancedMarker>
                            )}
                            {shipments.map(shipment => (
                                <AdvancedMarker key={shipment.id}
                                                position={shipment.position}
                                                onClick={() => setSelectedShipment(shipment)}>
                                    <div className="marker" style={{ backgroundColor: clusterColors[shipment.cluster % clusterColors.length] }}>
                                        {shipment.isDelayed && <span className="anomaly-icon">!</span>}
                                    </div>
                                </AdvancedMarker>
                            ))}
                            {selectedShipment && (
                                <InfoWindow position={selectedShipment.position} onCloseClick={() => setSelectedShipment(null)}>
                                    <div className="info-window">
                                        <h4>{selectedShipment.id}</h4>
                                        <p>{selectedShipment.customerName}</p>
                                        <p>{formatAddress(selectedShipment.shipping_address)}</p>
                                        <p><b>ETA:</b> {selectedShipment.eta.toFixed(0)} minutes</p>
                                        {selectedShipment.isDelayed && (
                                            <p className="anomaly-message"><b>Alert:</b> {selectedShipment.anomalyMessage}</p>
                                        )}
                                    </div>
                                </InfoWindow>
                            )}
                        </GoogleMap>
                    </APIProvider>
                </div>
            </div>
        </div>
    );
};

export default ShipmentOverview;
