import { useState } from "react";
import { fetchMaterialOptions, fetchCategoryOptions, fetchPackagingOptions, fetchPackagingFactorOptions} from '../../services/AdobeCommerceService';

export default function PrototypePage() {

    const [shipping, setShipping] = useState("express");
    const [co2, setCo2] = useState(null);
    const [nudge, setNudge] = useState("");

    const calculateCo2 = async (method) => {
        setShipping(method);
        try {
            const res = await fetch(`http://localhost:8000/calculate?method=${method}&weight=2`);
            const data = await res.json();
            setCo2(data.co2_kg);
            setNudge(data.nudge);
        } catch (err) {
            console.error("Error fetching CO₂ data", err);
        }
    };

    return (
        <div className="p-6 max-w-md mx-auto bg-white shadow rounded-2xl">
            <h1 className="text-xl font-bold mb-4">Eco-Friendly Checkout</h1>
            <p className="mb-2">Choose your shipping method:</p>
            <div className="flex gap-4 mb-4">
                <p><button
                    className={`px-4 py-2 rounded-xl shadow ${shipping === "express" ? "bg-red-200" : "bg-gray-100"}`}
                    onClick={() => calculateCo2("express")}
                >
                    Express
                </button></p>
                <p><button
                    className={`px-4 py-2 rounded-xl shadow ${shipping === "standard" ? "bg-green-200" : "bg-gray-100"}`}
                    onClick={() => calculateCo2("standard")}
                >
                    Standard
                </button></p>
                <p><button
                    className={`px-4 py-2 rounded-xl shadow ${shipping === "eco" ? "bg-green-200" : "bg-gray-100"}`}
                    onClick={() => calculateCo2("eco")}
                >
                    Eco
                </button></p>
                <p><button
                    className={`px-4 py-2 rounded-xl shadow ${shipping === "overnight" ? "bg-green-200" : "bg-gray-100"}`}
                    onClick={() => calculateCo2("overnight")}
                >
                    Overnight
                </button></p>
            </div>
            {co2 !== null && (
                <div className="p-4 border rounded-xl bg-gray-50">
                    <p><strong>Carbon Impact:</strong> {co2} kg CO₂</p>
                    <p className="text-sm text-green-700 mt-2">{nudge}</p>
                </div>
            )}
        </div>
    );
}
