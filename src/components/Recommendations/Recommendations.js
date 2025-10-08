import React from 'react';
import './Recommendations.css';

const Recommendations = () => {
    const recommendations = [
        '🌱 Look for the Eco Label – Products marked eco-friendly help reduce your footprint.',
        '📦 Bundle smart – Adding more quantities of certain items means fewer shipments (less CO₂).',
        '🔄 Check for Alternatives – On product pages, see our suggested greener options.',
       '🚚 Choose Eco Shipping – A little slower, a lot kinder to the planet.',
        '🌳 Offset Your Order – Contribute a small amount to support climate projects.'
    ];

    return (
        <div className="recommendations">
            <h3>Small choices, big impact 🌱</h3>
            <ul>
                {recommendations.map((rec, index) => (
                    <li key={index}>{rec}</li>
                ))}
            </ul>
            <h3>Together, we can make every order a little greener.</h3>
        </div>
    );
};

export default Recommendations;
