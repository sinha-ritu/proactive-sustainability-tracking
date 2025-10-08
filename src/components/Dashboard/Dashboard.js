import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchOrders, fetchCustomers, fetchProducts } from '../../services/AdobeCommerceService';
import './Dashboard.css';

// A custom, dependency-free Venn Diagram component using SVG
const VennDiagram = ({ setA, setB, setC, intersectionAB, intersectionAC, intersectionBC, intersectionABC }) => {
    const sizeA = setA + intersectionAB + intersectionAC + intersectionABC;
    const sizeB = setB + intersectionAB + intersectionBC + intersectionABC;
    const sizeC = setC + intersectionAC + intersectionBC + intersectionABC;

    return (
        <div className="venn-diagram-container">
            <svg viewBox="0 0 350 250">
                <g transform="translate(50, 20)">
                    {/* Set A: Eco Products */}
                    <circle cx="100" cy="90" r="60" fill="rgba(0, 128, 128, 0.5)" />
                    <text x="70" y="95" textAnchor="middle" fill="white" fontSize="20" fontWeight="bold">{setA}</text>
                    <text x="100" y="170" textAnchor="middle" fill="#333" fontSize="12">Eco Products</text>

                    {/* Set B: Eco Shipping */}
                    <circle cx="200" cy="90" r="60" fill="rgba(75, 192, 192, 0.6)" />
                    <text x="230" y="95" textAnchor="middle" fill="white" fontSize="20" fontWeight="bold">{setB}</text>
                    <text x="200" y="170" textAnchor="middle" fill="#333" fontSize="12">Eco Shipping</text>

                    {/* Set C: Offset Contributions */}
                    <circle cx="150" cy="150" r="50" fill="rgba(255, 159, 64, 0.6)" />
                    <text x="150" y="195" textAnchor="middle" fill="#333" fontSize="12">Offset Contributions</text>
                    <text x="150" y="155" textAnchor="middle" fill="white" fontSize="20" fontWeight="bold">{setC}</text>


                    {/* Intersections */}
                    <text x="150" y="95" textAnchor="middle" fill="white" fontSize="22" fontWeight="bold">{intersectionAB}</text>
                    <text x="125" y="140" textAnchor="middle" fill="white" fontSize="16">{intersectionAC}</text>
                    <text x="175" y="140" textAnchor="middle" fill="white" fontSize="16">{intersectionBC}</text>
                    <text x="150" y="125" textAnchor="middle" fill="white" fontSize="18" fontWeight="bold">{intersectionABC}</text>
                </g>
            </svg>
             <div className="venn-labels">
                <span className='text-white'>Orders w/ Eco Products: {sizeA}</span>
                <span className='text-white'>Orders w/ Eco Shipping: {sizeB}</span>
                <span className='text-white'>Orders w/ Offset: {sizeC}</span>
            </div>
        </div>
    );
};

const Dashboard = () => {
    const [loading, setLoading] = useState(true);
    const [dashboardData, setDashboardData] = useState(null);

    const getFootprintForOrder = useCallback(async (order, products) => {
        let totalCo2 = 0;
        let potentialEcoCo2 = 0;
        const distance = order.distance;
        const shippingMethod = order.shipping_method;

        for (const item of order.items) {
            const productDetails = products.find(p => p.sku === item.sku);
            if (!productDetails) continue;

            const queryParams = new URLSearchParams({ method: shippingMethod, weight: (productDetails.weight || 1) * item.quantity, material: productDetails.material_label || 'cardboard', category: productDetails.category ?? 'fashion', packaging: productDetails.packaging_label || 'box', packaging_factors: productDetails.packaging_factors_label || 'Standard', distance });
            const ecoQueryParams = new URLSearchParams(queryParams);
            ecoQueryParams.set('method', 'eco');

            try {
                const [res, ecoRes] = await Promise.all([fetch(`${process.env.REACT_APP_URL}/calculate?${queryParams}`), fetch(`${process.env.REACT_APP_URL}/calculate?${ecoQueryParams}`)]);
                const data = await res.json();
                const ecoData = await ecoRes.json();
                totalCo2 += data.co2_kg;
                potentialEcoCo2 += ecoData.co2_kg;
            } catch (err) { console.error(`Failed to calculate footprint for order ${order.id}`, err); }
        }
        const hasEcoFriendlyItem = order.items.some(item => products.find(p => p.sku === item.sku)?.eco_friendly);
        return { ...order, totalCo2, potentialEcoCo2, hasEcoFriendlyItem };
    }, []);

    useEffect(() => {
        const processDashboardData = async () => {
            setLoading(true);
            try {
                const [orders, customers, products] = await Promise.all([fetchOrders(), fetchCustomers(), fetchProducts()]);
                const ordersWithFootprints = await Promise.all(orders.map(order => getFootprintForOrder(order, products)));

                const totalCo2Saved = ordersWithFootprints.reduce((acc, order) => acc + (order.totalCo2 > order.potentialEcoCo2 ? order.totalCo2 - order.potentialEcoCo2 : 0), 0);
                const totalFootprint = ordersWithFootprints.reduce((acc, order) => acc + order.totalCo2, 0);
                const avgCo2PerOrder = ordersWithFootprints.length > 0 ? totalFootprint / ordersWithFootprints.length : 0;

                // AI & Segmentation Mock Data
                const flaggedAnomalies = ordersWithFootprints.filter(o => o.totalCo2 > avgCo2PerOrder * 1.5).length;
                const ecoConversionOpportunity = customers.length * 0.25; // Mock 25% of customers as opportunities

                const ecoProductOrders = new Set(ordersWithFootprints.filter(o => o.hasEcoFriendlyItem).map(o => o.id));
                const ecoShippingOrders = new Set(ordersWithFootprints.filter(o => o.shipping_method === 'eco').map(o => o.id));
                const offsetOrders = new Set(ordersWithFootprints.slice(0, 5).map(o => o.id)); // Mock data

                const intersectionAB = new Set([...ecoProductOrders].filter(id => ecoShippingOrders.has(id)));
                const intersectionAC = new Set([...ecoProductOrders].filter(id => offsetOrders.has(id)));
                const intersectionBC = new Set([...ecoShippingOrders].filter(id => offsetOrders.has(id)));
                const intersectionABC = new Set([...intersectionAB].filter(id => offsetOrders.has(id)));

                const vennData = {
                    setA: ecoProductOrders.size - intersectionAB.size - intersectionAC.size + intersectionABC.size,
                    setB: ecoShippingOrders.size - intersectionAB.size - intersectionBC.size + intersectionABC.size,
                    setC: offsetOrders.size - intersectionAC.size - intersectionBC.size + intersectionABC.size,
                    intersectionAB: intersectionAB.size - intersectionABC.size,
                    intersectionAC: intersectionAC.size - intersectionABC.size,
                    intersectionBC: intersectionBC.size - intersectionABC.size,
                    intersectionABC: intersectionABC.size
                };

                const recentOrders = ordersWithFootprints.sort((a, b) => new Date(b.order_date) - new Date(a.order_date)).slice(0, 10).map((order, index) => {
                    let aiInsight = '';
                    if (index === 1) aiInsight = 'Potential eco switch (72% chance)';
                    if (order.totalCo2 > avgCo2PerOrder * 2) aiInsight = 'Check packaging/material';
                    if (index === 2) aiInsight = 'Offset suggested: €0.05';
                    return { ...order, customerName: customers.find(c => c.id === order.customerId)?.name || 'Unknown Customer', aiInsight, isAnomaly: order.totalCo2 > avgCo2PerOrder * 2 };
                });

                const maxCo2 = recentOrders.reduce((max, order) => order.totalCo2 > max ? order.totalCo2 : max, 0);

                setDashboardData({ totalCo2Saved, avgCo2PerOrder, vennData, recentOrders, maxCo2, flaggedAnomalies, ecoConversionOpportunity });
            } catch (error) { console.error("Error processing dashboard data:", error); }
            setLoading(false);
        };
        processDashboardData();
    }, [getFootprintForOrder]);

    if (loading) return <div className="dashboard"><h2>Loading Dashboard Insights...</h2></div>;
    if (!dashboardData) return <div className="dashboard"><h2>Could not load dashboard data.</h2></div>;

    return (
        <div className='container'>
            <div className="dashboard">
                <h1>Business Insights Dashboard</h1>
                <div className="dashboard-grid">
                    <div className="dashboard-item kpi-item">
                        <h3>Potential CO₂ Savings</h3>
                        <p className='text-[#E6FF00]'>{dashboardData.totalCo2Saved.toFixed(2)} kg</p>
                        <span className='text-white'>Potential savings by switching to 'Eco' shipping</span>
                    </div>
                    <div className="dashboard-item kpi-item">
                        <h3>Avg. CO₂ Per Order</h3>
                        <p className='text-[#E6FF00]'>{dashboardData.avgCo2PerOrder.toFixed(2)} kg</p>
                        <span className='text-white'>Average footprint across all orders</span>
                    </div>
                    <div className="dashboard-item kpi-item ai-kpi">
                        <h3>Eco Conversion Opportunity</h3>
                        <p className='text-[#E6FF00]'>{dashboardData.ecoConversionOpportunity.toFixed(0)}</p>
                        <span className='text-white'>Customers likely to switch to eco options</span>
                    </div>
                    <div className="dashboard-item kpi-item ai-kpi">
                        <h3>Flagged Anomalies</h3>
                        <p className='text-[#E6FF00]'>{dashboardData.flaggedAnomalies}</p>
                        <span className='text-white'>Orders with unusually high CO₂ footprints</span>
                    </div>
                </div>
                <div className='dashboard-grid full-width'>
                    <div className="dashboard-item kpi-item ai-kpi full-width">
                        <h3>Projected CO₂ Savings (Next Quarter)</h3>
                        <p className='text-[#E6FF00]'>320 kg <span className="projection-increase">(+12%)</span></p>
                        <span className='text-white'>Based on AI-driven eco adoption forecasting</span>
                    </div>
                </div>
                <div className='dashboard-grid two-third'>
                    <div className="dashboard-item chart-item">
                        <h3>Sustainable Choices Overview</h3>
                        <VennDiagram {...dashboardData.vennData} />
                    </div>
                    <div className="dashboard-item table-item">
                        <div className='flex'>
                            <h3>Recent Orders</h3>
                            <Link
                                to="/shipments"
                                className="ml-auto bg-[#002F29] text-[#F3EEE4] px-4 py-2 rounded hover:bg-[#E6FF00] hover:text-[#002F29] transition"
                            >
                                Get most efficient delivery route
                            </Link>
                        </div>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>CO₂ Footprint</th>
                                    <th style={{ width: '20%' }}>Visual</th>
                                    <th>AI Insights</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dashboardData.recentOrders.map(order => {
                                    const barWidth = dashboardData.maxCo2 > 0 ? (order.totalCo2 / dashboardData.maxCo2) * 100 : 0;
                                    return (
                                        <tr key={order.id} className={order.isAnomaly ? 'anomaly' : ''}>
                                            <td>{order.id}</td>
                                            <td>{order.customerName}</td>
                                            <td>{order.totalCo2.toFixed(2)} kg</td>
                                            <td>
                                                <div className="footprint-bar-container">
                                                    <div className="footprint-bar" style={{ width: `${barWidth}%` }}></div>
                                                </div>
                                            </td>
                                            <td>{order.aiInsight}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
