# Proactive Sustainability Tracking

A React application with FastAPI backend that calculates and displays CO₂ emissions for different shipping methods, encouraging sustainable choices through real-time feedback.

## Overview

This project helps users understand the environmental impact of their shipping choices by calculating CO₂ emissions based on:
- Shipping method (express, standard, eco, overnight)
- Package weight
- Distance
- Packaging type

## Tech Stack

- **Frontend**: React (bootstrapped with Create React App)
- **Backend**: FastAPI (Python)
- **Runtime**: Node.js for frontend, Python 3+ for backend

## Quick Start

### Prerequisites

- Node.js and npm
- Python 3+ (usually pre-installed on macOS 12+)

```bash
# Check Python version
python3 --version
```

### Setup

1. **Clone and navigate to project**
```bash
cd ai-innovation-headless/proactive-sustainability-tracking
```

2. **Frontend Setup**
```bash
# Install dependencies
npm install

# Start development server
npm start
```
The frontend will run at [http://localhost:3000](http://localhost:3000)

3. **Backend Setup**
```bash
# Create virtual environment (recommended)
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip3 install fastapi uvicorn openai numpy dotenv

# Start FastAPI server
uvicorn main:app --reload --port 8000
```
The backend will run at [http://localhost:8000](http://localhost:8000)

## API Usage

### Calculate Emissions
```
GET /calculate?method=standard&weight=2&distance=500&packaging=standard
```

**Parameters:**
- `method`: shipping method (`express`, `standard`, `eco`, `overnight`)
- `weight`: package weight in kg
- `distance`: shipping distance in km
- `packaging`: packaging type (`minimal`, `standard`, `premium`, `eco`)

### Example Response
```json
{
    "shipping_method": "standard",
    "weight": 2.0,
    "distance": 500.0,
    "packaging": "standard",
    "transport_co2": 0.3,
    "packaging_co2": 0.15,
    "total_co2_kg": 0.45,
    "nudge": "✅ Good choice! Standard shipping generates 0.45kg CO₂. Switch to Eco for even lower emissions!"
}
```

## Development

### Frontend Commands
```bash
npm start      # Development server
npm test       # Run tests
npm run build  # Production build
npm run eject  # Eject from Create React App (irreversible)
```

### Backend Testing
- API documentation: [http://localhost:8000/docs](http://localhost:8000/docs)
- Test endpoint: [http://localhost:8000/calculate?method=standard&weight=2](http://localhost:8000/calculate?method=standard&weight=2)

## Features

- 🌱 Real-time CO₂ emission calculations
- 📊 Comparison across shipping methods
- 💡 Proactive sustainability nudges
- 🔄 Live reload during development
- 📚 Auto-generated API documentation
```
