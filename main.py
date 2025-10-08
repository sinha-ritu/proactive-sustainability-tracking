# backend/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import json
import numpy as np

import openai
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

class OrderSummary(BaseModel):
    total_co2: float
    total_weight: float
    item_count: int
    eco_friendly_item_count: int
    shipping_method: str
    has_carbon_offset: bool
    distance: float

class Product(BaseModel):
    id: int
    sku: str
    name: str
    category: Optional[str] = None
    price: float
    image: str
    description: str
    eco_friendly: bool

class AlternativesRequest(BaseModel):
    currentProduct: Product
    allProducts: List[Product]

class RequestBody(BaseModel):
    currentProduct: Product
    allProducts: List[Product]

def embed_text(text: str):
    resp = openai.embeddings.create(
        input=[text],
        model="text-embedding-3-small"
    )
    return np.array(resp.data[0].embedding)

# Allow frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Emission Factors ---
# These would ideally be in a separate config file or database
TRANSPORT_FACTORS = {
    "express": 0.0012,    # air freight
    "standard": 0.0003,   # truck freight
    "eco": 0.0001,        # rail/sea freight
    "overnight": 0.0015   # expedited air
}

PACKAGING_EMISSION_FACTORS = {
    "minimal": 0.05,
    "standard": 0.15,
    "premium": 0.25,
    "box": 0.15,
    "polybag": 0.08,
    "eco": 0.03
}

MATERIAL_EMISSION_FACTORS = {
    "default": 1.0,
    "cardboard": 0.8, # Recycled cardboard is better
    "plastic": 1.5,
    "cotton": 1.2,
    "leather": 2.0,
}

CATEGORY_PACKAGING_MULTIPLIER = {
    "default": 1.0,
    "electronics": 1.2, # More protective packaging
    "fashion": 0.8, # Less packaging needed
}

PACKAGING_FACTORS_MAPPING = {
    "Minimal": 0.8,
    "Standard": 1.0,
    "Extra Protection": 1.2,
    "High Protection": 1.5,
    "None": 1.0, # Default or neutral
}

# Set your OpenAI API key
openai.api_key = os.getenv("OPENAI_API_KEY")
if openai.api_key:
    print(f"Using OpenAI API key: {openai.api_key[:5]}...{openai.api_key[-4:]}")
else:
    print("OPENAI_API_KEY not found in environment variables.")

def get_eco_friendly_alternatives(current_product: Product, all_products: List[Product]) -> List[Dict[str, Any]]:
    """
    Analyzes a list of products and recommends eco-friendly alternatives for a given product.
    """
    potential_alternatives = [p for p in all_products if p.id != current_product.id and getattr(p, 'eco_friendly', False)]

    prompt = f"""
    Given the following product:
    {current_product.model_dump_json(indent=2)}

    And the following list of potential eco-friendly alternatives:
    {[p.model_dump() for p in potential_alternatives]}

    Please analyze the products and recommend the most similar eco-friendly alternatives from the list.
    To find the eco-friendly alternative, check the eco_friendly attribute.
    It must be from the same family/category of product.
    Return the answer as a JSON array of product objects, using the same structure as the input.
    """

    print(prompt)

    try:
        response = openai.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=500,
            n=1,
            stop=None,
            temperature=0.5,
        )
        alternatives_str = response.choices[0].message.content
        alternatives = json.loads(alternatives_str)
        if isinstance(alternatives, dict):
            return [alternatives]
        return alternatives
    except Exception as e:
        print(f"Error fetching eco-friendly alternatives: {e}")
        # Fallback to a simpler rule-based nudge in case of API error
        return [p.model_dump() for p in potential_alternatives[:3]]

@app.post("/get-eco-friendly-alternatives", response_model=List[Dict[str, Any]])
def handle_get_eco_friendly_alternatives(request: AlternativesRequest):
    alternatives = get_eco_friendly_alternatives(request.currentProduct, request.allProducts)
    return alternatives

@app.post("/get-recommendations")
async def get_recommendations(body: RequestBody):
    current = body.currentProduct
    products = body.allProducts

    # Embed current product
    current_text = f"{current.name} {current.description} {current.category or ''}"
    current_vec = embed_text(current_text)

    scored = []
    for p in products:
        if p.id == current.id:
            continue

        product_text = f"{p.name} {p.description} {p.category or ''}"
        vec = embed_text(product_text)

        score = float(np.dot(current_vec, vec) / (np.linalg.norm(current_vec) * np.linalg.norm(vec)))
        scored.append((p, score))

    # Sort by similarity
    scored.sort(key=lambda x: x[1], reverse=True)
    recommendations = [p.model_dump() for p, _ in scored[:3]]

    return recommendations

def generate_ai_final_nudge(summary: OrderSummary):
    """Generate a holistic, personalized nudge for the entire order using OpenAI."""
    try:
        eco_percentage = (summary.eco_friendly_item_count / summary.item_count) * 100 if summary.item_count > 0 else 0

        prompt_parts = [
            f"Generate a short, encouraging sustainability nudge for an e-commerce customer's final order summary.",
            f"- Total CO2 Emissions: {summary.total_co2:.2f} kg",
            f"- Total Weight: {summary.total_weight:.2f} kg",
            f"- Total Items: {summary.item_count}",
            f"- Eco-Friendly Items: {summary.eco_friendly_item_count} ({eco_percentage:.0f}% of the cart)",
            f"- Shipping Method: {summary.shipping_method.title()}",
            f"- Shipping Distance: {summary.distance:.0f} km"
        ]

        if summary.has_carbon_offset:
            prompt_parts.append("- The customer added a €2 carbon offset. Acknowledge and thank them for this!")

        if summary.shipping_method != 'eco' and summary.total_co2 > 0:
            prompt_parts.append("- Gently remind them that choosing 'Eco' shipping next time could reduce their footprint further.")

        if eco_percentage < 50 and summary.item_count > 1:
            prompt_parts.append("- Encourage them to look for more eco-friendly products on their next purchase.")

        prompt_parts.append("\nBased on this data, create a positive, actionable, and personalized message under 60 words. Use green icons/emojis where appropriate.")

        prompt = '\n'.join(prompt_parts)

        response = openai.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a helpful assistant focused on promoting sustainability in e-commerce."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=100,
            temperature=0.7,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        print(f"OpenAI API error (final nudge): {e}")
        # Fallback to a simpler rule-based nudge in case of API error
        if summary.total_co2 <= 0:
            return "Amazing! Your. order is carbon neutral or even negative. Thank you for your conscious choices!"
        return f"Your order's total footprint is {summary.total_co2:.2f} kg. Thank you for shopping with us!"

@app.post("/generate-final-nudge")
def handle_generate_final_nudge(summary: OrderSummary):
    nudge = generate_ai_final_nudge(summary)
    return {"nudge": nudge}


def calculate_co2(method: str, weight: float, distance: float, packaging: str, material: str, category: str, packaging_factors_label: str):
    """Calculates CO2 emissions for a single shipping configuration."""
    transport_factor = TRANSPORT_FACTORS.get(method, 0.0003)
    transport_co2 = weight * distance * transport_factor

    packaging_base_factor = PACKAGING_EMISSION_FACTORS.get(packaging, 0.15)
    material_factor = MATERIAL_EMISSION_FACTORS.get(material, 1.0)
    category_multiplier = CATEGORY_PACKAGING_MULTIPLIER.get(category, 1.0)

    # Get the numeric packaging factor from the string label
    packaging_factor_value = PACKAGING_FACTORS_MAPPING.get(packaging_factors_label, 1.0)

    # Combine factors for packaging emissions
    packaging_co2 = packaging_base_factor * material_factor * category_multiplier * packaging_factor_value
    return transport_co2 + packaging_co2

@app.get("/calculate")
def calculate_and_recommend(
    method: str = "standard",
    weight: float = 1.0,
    distance: float = 500.0,
    packaging: str = "box",
    material: str = "default",
    category: str = "default",
    packaging_factors: str = "Standard"
):
    """
    Calculate CO₂ emissions and provide an AI-powered recommendation.
    """

    total_co2 = calculate_co2(method, weight, distance, packaging, material, category, packaging_factors)

    # The per-item nudge is no longer generated from this endpoint
    # It was confusing to generate a final nudge for a single item.
    # The frontend now handles per-item feedback.
    nudge = f"Calculated CO2 for item: {total_co2:.3f} kg"

    return {
        "co2_kg": round(total_co2, 3),
        "nudge": nudge
    }

# emission factor in kg CO2 per ton-km (truck delivery)
EMISSION_FACTOR = 0.18
OFFSET_PRICE_PER_TON = 20  # €/ton

@app.get("/calculate-offset")
def calculate_offset(warehouse_lat: float, warehouse_lng: float,
                     customer_lat: float, customer_lng: float,
                     weight_kg: float):

    # distance in km
    distance_km = geodesic((warehouse_lat, warehouse_lng), (customer_lat, customer_lng)).km

    # emissions in kg CO2
    co2_kg = distance_km * (weight_kg / 1000) * EMISSION_FACTOR

    # cost in euros
    offset_cost = (co2_kg / 1000) * OFFSET_PRICE_PER_TON

    return {
        "distance_km": round(distance_km, 2),
        "co2_kg": round(co2_kg, 3),
        "offset_cost": round(offset_cost, 2)
    }
