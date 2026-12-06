import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [12.9716, 77.5946];

function createMarkerIcon(color = '#059669') {
  return L.divIcon({
    className: 'custom-foodshare-pin',
    html: `<div style="width:24px;height:24px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -24],
  });
}

export default function FoodMapView({
  foods = [],
  userCoords = null,
  onSelectLocation = null,
  selectedCoords = null,
  heightClass = 'h-96',
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialCenter =
      selectedCoords?.latitude && selectedCoords?.longitude
        ? [selectedCoords.latitude, selectedCoords.longitude]
        : userCoords?.latitude && userCoords?.longitude
          ? [userCoords.latitude, userCoords.longitude]
          : DEFAULT_CENTER;

    const map = L.map(mapContainerRef.current).setView(initialCenter, 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    if (onSelectLocation) {
      map.on('click', (e) => {
        onSelectLocation({
          latitude: Number(e.latlng.lat.toFixed(6)),
          longitude: Number(e.latlng.lng.toFixed(6)),
        });
      });
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints = [];

    if (userCoords?.latitude && userCoords?.longitude) {
      const userPt = [userCoords.latitude, userCoords.longitude];
      boundsPoints.push(userPt);
      L.marker(userPt, { icon: createMarkerIcon('#2563eb') })
        .bindPopup('<strong>Your Location</strong>')
        .addTo(group);
    }

    if (selectedCoords?.latitude && selectedCoords?.longitude) {
      const selPt = [selectedCoords.latitude, selectedCoords.longitude];
      boundsPoints.push(selPt);
      L.marker(selPt, { icon: createMarkerIcon('#dc2626') })
        .bindPopup('<strong>Selected Pickup Pin</strong>')
        .addTo(group);
      if (onSelectLocation) {
        map.setView(selPt, 14);
      }
    }

    foods.forEach((food) => {
      const lat = food.coordinates?.latitude;
      const lng = food.coordinates?.longitude;
      if (lat !== null && lat !== undefined && lng !== null && lng !== undefined) {
        const pt = [Number(lat), Number(lng)];
        boundsPoints.push(pt);
        const safeName = String(food.name || '').replace(/</g, '&lt;');
        const safeLoc = String(food.location || '').replace(/</g, '&lt;');
        const safeQty = String(food.quantity || '').replace(/</g, '&lt;');
        const safeId = encodeURIComponent(String(food.id || food._id || ''));
        const distLine =
          food.distanceKm !== null && food.distanceKm !== undefined
            ? `<div style="font-size:11px;color:#059669;margin-top:2px;">${food.distanceKm} km away</div>`
            : '';

        const marker = L.marker(pt, { icon: createMarkerIcon('#059669') })
          .bindPopup(
            `<div style="min-width:170px;font-family:sans-serif;">
              <div style="font-weight:700;font-size:13px;color:#0f172a;">${safeName}</div>
              <div style="font-size:11px;color:#475569;margin-top:2px;">${safeQty} • ${safeLoc}</div>
              ${distLine}
              <a href="/foods/${safeId}" data-food-link="/foods/${safeId}" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:600;color:#059669;text-decoration:underline;">View Details →</a>
            </div>`
          )
          .addTo(group);

        marker.on('popupopen', (e) => {
          const link = e.popup.getElement()?.querySelector('[data-food-link]');
          if (link) {
            link.addEventListener('click', (ev) => {
              ev.preventDefault();
              navigate(`/foods/${safeId}`);
            });
          }
        });
      }
    });

    if (boundsPoints.length > 0 && !onSelectLocation) {
      if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], 13);
      } else {
        map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 14 });
      }
    }
  }, [foods, userCoords, selectedCoords, onSelectLocation, navigate]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
      <div ref={mapContainerRef} className={`w-full ${heightClass}`} />
    </div>
  );
}
