import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';
import CarbonImpactMeter from './components/CarbonImpactMeter/CarbonImpactMeter';
import Recommendations from './components/Recommendations/Recommendations';
import Dashboard from './components/Dashboard/Dashboard';
import CalculationForm from './components/CalculationForm/CalculationForm';
import ShipmentOverview from './components/ShipmentOverview/ShipmentOverview';
import ProductListPage from './components/ProductListPage/ProductListPage';
import ProductDetailPage from './components/ProductDetailPage/ProductDetailPage';
import Navbar from './components/Navbar/Navbar';

// Create a component for the main calculator page
const HomePage = () => {
    const [calculationData, setCalculationData] = React.useState(null);

    const handleFormSubmit = (data) => {
        setCalculationData(data);
    };

    return (
        <div className="container">
            <h1>Estimate Your Carbon Footprint</h1>
            <CalculationForm onSubmit={handleFormSubmit} />
            {calculationData && (
                <>
                    <CarbonImpactMeter
                        shippingInfo={calculationData.shippingInfo}
                        packagingInfo={calculationData.packagingInfo}
                        productInfo={calculationData.productInfo}
                    />
                </>
            )}
        </div>
    );
};

function App() {
    return (
        <Router>
            <div className="App">
                <header className="App-header">
                    <h1 className="app-banner">Proactive Sustainability Calculator</h1>
                    <Navbar />
                </header>
                <main className='bg-[#F3EEE4] pb-20'>
                    <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/shipments" element={<ShipmentOverview />} />
                        <Route path="/products" element={<ProductListPage />} />
                        <Route path="/products/:id" element={<ProductDetailPage />} />
                    </Routes>
                </main>
            </div>
            <footer className="App-footer">
                <Recommendations />
            </footer>
        </Router>
    );
}

export default App;
