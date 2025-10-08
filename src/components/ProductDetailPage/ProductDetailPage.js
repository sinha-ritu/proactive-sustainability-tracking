import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import products from '../../products.json';
import './ProductDetailPage.css';

const ProductDetailPage = () => {
  const { id } = useParams();
  const product = products.find(p => p.sku === id);
  const [alternatives, setAlternatives] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [alternativesLoaded, setAlternativesLoaded] = useState(false);
  const [recommendationsLoaded, setRecommendationsLoaded] = useState(false);
  const [co2Insight, setCo2Insight] = useState(null);
  const [showCo2Insight, setShowCo2Insight] = useState(false);

  useEffect(() => {
    if (product) {
      const fetchCo2Insight = async () => {
        try {
          const params = new URLSearchParams({
            method: 'standard',
            weight: product.weight,
            distance: 100,
            packaging: product.packaging,
            material: product.material_label,
            category: product.category,
            packaging_factors: product.packaging_factors_label,
          });
          const response = await fetch(`${process.env.REACT_APP_URL}/calculate?${params}`);
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          setCo2Insight(data.co2_kg);
        } catch (error) {
          console.error("Could not fetch CO2 insight:", error);
          // Fallback or error display
          setCo2Insight('N/A');
        }
      };

      fetchCo2Insight();
    }
  }, [product]);

  const fetchAlternatives = useCallback(async () => {
    if (product && !product.eco_friendly && !alternativesLoaded) {
      try {
        const response = await fetch(`${process.env.REACT_APP_URL}/get-eco-friendly-alternatives`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            currentProduct: product,
            allProducts: products,
          }),
        });
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const aiAlternatives = await response.json();
        setAlternatives(aiAlternatives);
        setAlternativesLoaded(true);
      } catch (error) {
        console.error("Could not fetch alternatives:", error);
      }
    }
  }, [product, alternativesLoaded]);

  const fetchRecommendations = useCallback(async () => {
    if (product && !recommendationsLoaded) {
      try {
        const response = await fetch(`${process.env.REACT_APP_URL}/get-recommendations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            currentProduct: product,
            allProducts: products,
          }),
        });
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const aiRecommendations = await response.json();
        setRecommendations(aiRecommendations);
        setRecommendationsLoaded(true);
      } catch (error) {
        console.error("Could not fetch recommendations:", error);
      }
    }
  }, [product, recommendationsLoaded]);

  useEffect(() => {
    // Reset loaded states when product changes
    setAlternativesLoaded(false);
    setRecommendationsLoaded(false);
    setAlternatives([]);
    setRecommendations([]);
  }, [product]);

  if (!product) {
    return <div>Product not found</div>;
  }

  const renderTechnicalDetails = () => {
    return (
      <div className="product-section">
        <p><strong>SKU:</strong> {product.sku}</p>
        <p><strong>Category:</strong> {product.category}</p>
        <p><strong>Eco-Friendly:</strong> {product.eco_friendly ? 'Yes' : 'No'}</p>
        <p><strong>Weight:</strong> {product.weight} kg</p>
        <p><strong>Packaging:</strong> {product.packaging}</p>
        <p><strong>Packaging Factors:</strong> {product.packaging_factors}</p>
        <p><strong>Packaging Dimensions:</strong> {product.packaging_dimensions.length} x {product.packaging_dimensions.width} x {product.packaging_dimensions.height} cm</p>
        <p><strong>Material:</strong> {product.material_label}</p>
      </div>
    );
  };

  const renderCo2Insight = () => {
    return (
      <div className="product-section">
        <p><strong>Estimated CO2 Footprint for shipping 1 unit over 100km:</strong></p>
        <p className="co2-insight">{co2Insight !== null ? `${co2Insight} kg CO2e` : 'Calculating...'}</p>
        <small className='text-white'>This is an estimate based on standardized emission factors for road transport.</small>
      </div>
    );
  };

  const renderAlternatives = () => {
    if (product.eco_friendly) {
      return (
        <div className="product-section">
          <h3>Eco-Friendly Alternatives</h3>
          <p>This product is already eco-friendly!</p>
        </div>
      );
    }

    if (alternatives.length === 0 && alternativesLoaded) {
        return (
            <div className="product-section">
                <h3>Eco-Friendly Alternatives (powered by AI)</h3>
                <p>No eco-friendly alternatives found for this product.</p>
            </div>
        );
    }

    return (
      <div className="product-section">
        <h3>Eco-Friendly Alternatives (powered by AI)</h3>
        <div className="recommendation-list">
          {alternatives.map(p => (
            <div key={p.sku} className="recommendation-card">
              <Link to={`/products/${p.sku}`}>
                <img src={p.image} alt={p.name} />
                <h4>{p.name}</h4>
                <p>${p.price}</p>
              </Link>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderRecommendations = () => {
    if (recommendations.length === 0 && recommendationsLoaded) {
        return (
            <div className="product-section">
                <h3>Customers who bought this also bought (AI-powered)</h3>
                <p>No recommendations found for this product.</p>
            </div>
        );
    }

    return (
      <div className="product-section">
        <h3>Customers who bought this also bought (AI-powered)</h3>
        <div className="recommendation-list">
          {recommendations.map(p => (
            <div key={p.sku} className="recommendation-card">
              <Link to={`/products/${p.sku}`}>
                <img src={p.image} alt={p.name} />
                <h4>{p.name}</h4>
                <p>${p.price}</p>
              </Link>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className='container'>
      <div className="product-detail-page">
        <div className="product-main-info">
          <img src={product.image} alt={product.name} className="product-image" />
          <div className="product-info">
              <h1>{product.name}</h1>
            <p>{product.eco_friendly ? <span className="text-success"> 🌱 Eco-friendly Choice!</span> : null}</p>
            <p>{product.description}</p>
            <p className="price">${product.price}</p>
          </div>
        </div>

        <div className="collapsible-section">
          <div className="section-header" onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}>
            <h2>Technical Details</h2>
            <span>{showTechnicalDetails ? '▲' : '▼'}</span>
          </div>
          {showTechnicalDetails && renderTechnicalDetails()}
        </div>

        <div className="collapsible-section">
          <div className="section-header" onClick={() => setShowCo2Insight(!showCo2Insight)}>
            <h2>CO2 Insight</h2>
            <span>{showCo2Insight ? '▲' : '▼'}</span>
          </div>
          {showCo2Insight && renderCo2Insight()}
        </div>

        <div className="collapsible-section">
          <div className="section-header" onClick={() => { setShowAlternatives(!showAlternatives); if (!showAlternatives) fetchAlternatives(); }}>
            <h2>Eco-Friendly Alternatives</h2>
            <span>{showAlternatives ? '▲' : '▼'}</span>
          </div>
          {showAlternatives && renderAlternatives()}
        </div>

        <div className="collapsible-section">
          <div className="section-header" onClick={() => { setShowRecommendations(!showRecommendations); if (!showRecommendations) fetchRecommendations(); }}>
            <h2>Recommended Products</h2>
            <span>{showRecommendations ? '▲' : '▼'}</span>
          </div>
          {showRecommendations && renderRecommendations()}
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
