import React, { useState } from 'react';
import { MapContainer, TileLayer, Polyline, useMap, Marker, Popup, Tooltip } from 'react-leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Navigation, 
  Map as MapIcon, 
  Search, 
  Clock, 
  MoveHorizontal,
  Loader2,
  AlertCircle
} from 'lucide-react';
import L from 'leaflet';

// Fix for default marker icons in React-Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const API_BASE = 'http://localhost:8000/api';

// Custom icons for Google Maps style
const startIcon = L.divIcon({
  className: 'custom-marker-start',
  html: `<div style="
    width: 14px; 
    height: 14px; 
    background-color: white; 
    border: 3px solid #666; 
    border-radius: 50%; 
    box-shadow: 0 0 3px rgba(0,0,0,0.4);
  "></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const destIcon = L.divIcon({
  className: 'custom-marker-dest',
  html: `<div style="display: flex; justify-content: center; align-items: center; filter: drop-shadow(0 2px 2px rgba(0,0,0,0.3));">
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2Z" fill="#EA4335" />
      <circle cx="12" cy="9" r="2.5" fill="white" />
    </svg>
  </div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
});


// Component to fly map to new bounds or center
function ChangeView({ bounds, center }) {
  const map = useMap();
  if (bounds) {
    map.fitBounds(bounds, { padding: [50, 50] });
  } else if (center) {
    map.setView(center, 4);
  }
  return null;
}

function App() {
  const [startAddr, setStartAddr] = useState('');
  const [destAddr, setDestAddr] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [route, setRoute] = useState(null);
  const [mapBounds, setMapBounds] = useState(null);
  const [timeTagPos, setTimeTagPos] = useState(null);

  const handleFindRoute = async () => {
    if (!startAddr || !destAddr) {
      setError("Please enter both starting and destination addresses.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/find-route`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          start_address: startAddr, 
          destination_address: destAddr 
        })
      });
      const data = await res.json();
      if (res.ok) {
        setRoute(data);
        if (data.coordinates.length > 0) {
          setMapBounds(data.coordinates);
          // Set initial time tag position to midpoint
          setTimeTagPos(data.coordinates[Math.floor(data.coordinates.length / 2)]);
        }
      } else {
        setError(data.detail || 'Route calculation failed');
      }
    } catch (err) {
      setError('Backend server is not responding.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <motion.aside 
        initial={{ x: -400 }}
        animate={{ x: 0 }}
        className="sidebar"
      >
        <div className="logo-section">
          <div className="logo-icon-wrapper">
            <Navigation className="logo-icon" size={32} color="var(--primary)" />
          </div>
          <div className="logo-text">
            <h1>Global Route</h1>
            <p>Anywhere to Anywhere</p>
          </div>
        </div>

        <div className="form-sections">
          <div className="form-section">
            <label className="section-label">
              <span className="label-number">1</span>
              Route Details
            </label>
            <div className="route-inputs">
              <div className="route-connector" />
              <div className="input-wrapper">
                <div className="dot-start" />
                <input 
                  value={startAddr}
                  onChange={(e) => setStartAddr(e.target.value)}
                  placeholder="Starting address (e.g. New York, USA)"
                />
              </div>
              <div className="input-wrapper">
                <div className="dot-end" />
                <input 
                  value={destAddr}
                  onChange={(e) => setDestAddr(e.target.value)}
                  placeholder="Destination address (e.g. Los Angeles, USA)"
                />
              </div>
            </div>
            <button 
              onClick={handleFindRoute}
              disabled={loading}
              className="btn-primary"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : "Find Shortest Path"}
            </button>
          </div>
        </div>

        {/* Dynamic Panels */}
        <div className="dynamic-panel-container">
          <AnimatePresence mode="wait">
            {error ? (
              <motion.div 
                key="error"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="error-alert"
              >
                <AlertCircle className="error-icon" size={20} />
                <p className="error-text">{error}</p>
              </motion.div>
            ) : route ? (
              <motion.div 
                key="stats"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="stats-panel"
              >
                <div className="stats-header">
                  <span className="stats-label">Trip Stats</span>
                  <div className="optimal-badge">OPTIMAL</div>
                </div>
                <div className="stats-grid">
                  <div className="stat-item">
                    <div className="stat-icon-label">
                      <MoveHorizontal size={12} />
                      <span>DISTANCE</span>
                    </div>
                    <span className="stat-value">{route.distance_km} km</span>
                  </div>
                  <div className="stat-item">
                    <div className="stat-icon-label">
                      <Clock size={12} />
                      <span>EST. TIME</span>
                    </div>
                    <span className="stat-value">{route.est_time_min > 60 ? `${Math.round(route.est_time_min / 60)} hr ${Math.round(route.est_time_min % 60)} min` : `${route.est_time_min} min`}</span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="empty-stats">
                <Search size={32} color="var(--text-muted)" />
                <p>Plan a route anywhere in the world</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </motion.aside>

      {/* Map View */}
      <main className="map-view">
        <MapContainer 
          center={[20, 0]} 
          zoom={2} 
          scrollWheelZoom={true}
          zoomControl={false}
        >
          <TileLayer
            url="https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
            attribution='&copy; Google Maps'
            subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
          />
          <ChangeView bounds={mapBounds} />
          {route && (
            <>
              {/* Shaded Route Effect (Outline + Core) */}
              <Polyline 
                positions={route.coordinates} 
                eventHandlers={{
                  click: (e) => setTimeTagPos(e.latlng)
                }}
                pathOptions={{ 
                  color: '#00084d', 
                  weight: 10, 
                  opacity: 0.8,
                  lineJoin: 'round',
                  interactive: true
                }} 
              />
              <Polyline 
                positions={route.coordinates} 
                eventHandlers={{
                  click: (e) => setTimeTagPos(e.latlng)
                }}
                pathOptions={{ 
                  color: '#0047ff', 
                  weight: 6, 
                  opacity: 1,
                  lineJoin: 'round',
                  interactive: true
                }} 
              />
              <Marker position={route.start_coords} icon={startIcon}>
                <Popup>{route.start_name}</Popup>
              </Marker>

              <Marker position={route.dest_coords} icon={destIcon}>
                <Popup>{route.dest_name}</Popup>
              </Marker>

              {timeTagPos && (
                <Marker 
                  position={timeTagPos} 
                  icon={L.divIcon({
                    className: 'time-tag-container',
                    html: `
                      <div class="google-time-tag">
                        <span>${route.est_time_min >= 60 ? `${Math.floor(route.est_time_min / 60)} hr ${Math.round(route.est_time_min % 60)} min` : `${route.est_time_min} min`}</span>
                      </div>
                    `,
                    iconSize: [100, 30],
                    iconAnchor: [50, 15]
                  })}
                />
              )}
            </>
          )}
        </MapContainer>
      </main>
    </div>
  );
}

export default App;
