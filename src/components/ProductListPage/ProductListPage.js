import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import products from '../../products.json';
import './ProductListPage.css';

const ProductListPage = () => {
  const [co2Footprints, setCo2Footprints] = useState({});

  useEffect(() => {
    const fetchAllFootprints = async () => {
      const footprints = {};
      for (const product of products) {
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
          if (response.ok) {
            const data = await response.json();
            footprints[product.sku] = data.co2_kg;
          } else {
            footprints[product.sku] = 'N/A';
          }
        } catch (error) {
          console.error(`Could not fetch CO2 insight for ${product.sku}:`, error);
          footprints[product.sku] = 'N/A';
        }
      }
      setCo2Footprints(footprints);
    };

    fetchAllFootprints();
  }, []);

  return (
    <div className="container">
      <h1>Products</h1>
      <div className="flex gap-8">
        {/* Sidebar Filters */}
        <aside className="w-64 space-y-6 filters-sidebar text-white">
          {/* Category Filter */}
          <div>
            <h3>Category</h3>
            <ul className="space-y-1">
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Electronics</label></li>
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Clothing</label></li>
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Home</label></li>
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Sports</label></li>
            </ul>
          </div>

          {/* Price Filter */}
          <div>
            <h3>Price</h3>
            <ul className="space-y-1">
              <li><label className="flex items-center gap-2"><input type="radio" name="price" /> Under $50</label></li>
              <li><label className="flex items-center gap-2"><input type="radio" name="price" /> $50 - $100</label></li>
              <li><label className="flex items-center gap-2"><input type="radio" name="price" /> $100 - $200</label></li>
              <li><label className="flex items-center gap-2"><input type="radio" name="price" /> $200 & Above</label></li>
            </ul>
          </div>

          {/* Brand Filter */}
          <div>
            <h3>Brand</h3>
            <ul className="space-y-1">
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Apple</label></li>
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Nike</label></li>
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Samsung</label></li>
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Adidas</label></li>
            </ul>
          </div>

          {/* Color Filter */}
          <div>
            <h3>Color</h3>
            <ul className="space-y-1">
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Red</label></li>
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Blue</label></li>
              <li><label className="flex items-center gap-2"><input type="checkbox" /> Black</label></li>
              <li><label className="flex items-center gap-2"><input type="checkbox" /> White</label></li>
            </ul>
          </div>
        </aside>

        {/* Product List */}
        <div className="product-list grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 flex-1">
          {products.map(product => (
            <div
              key={product.sku}
              className="product-card flex flex-col"
            >
              <Link to={`/products/${product.sku}`} className="flex flex-col h-full">
                {/* Product Content Wrapper */}
                <div className="product-card-content flex flex-col flex-1">
                  {/* Image */}
                  <img
                    src={product.image}
                    alt={product.name}
                    className="mb-4 w-full h-48 object-cover"
                  />
                  {/* Spacer to push title & price to bottom */}
                  <div className="flex-1" />

                  {/* Title & Price */}
                  <div className="mt-4">
                    <p>{product.eco_friendly ? <span className="text-success"> 🌱 Eco-friendly Choice!</span> : null}</p>
                    <h4 className="text-lg text-[#002F29] font-medium">{product.name}</h4>
                    <p className="text-gray-700">${product.price}</p>
                    <small className="text-gray-500">
                      CO2 Footprint: {co2Footprints[product.sku] !== undefined ? `${co2Footprints[product.sku]} kg` : 'Calculating...'}
                    </small>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProductListPage;
