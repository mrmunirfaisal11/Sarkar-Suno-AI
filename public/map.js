// Clean Karachi Map renderer — uses Leaflet + OpenStreetMap when available,
// with a built-in interactive SVG coordinate map fallback if offline.

const STATUS_COLORS = {
  Pending: "#d97706",
  "In Progress": "#2563eb",
  Resolved: "#4f46e5",
  Verified: "#0e7a5f",
  Reopened: "#dc2626",
};

const KARACHI_CENTER = [24.885, 67.055];

export function statusColor(status) {
  return STATUS_COLORS[status] || "#0e7a5f";
}

function renderSvgFallbackMap(container, complaints, options = {}) {
  const { heatmap = false, onSelect } = options;
  container.innerHTML = "";

  const minLat = 24.78;
  const maxLat = 24.97;
  const minLng = 66.96;
  const maxLng = 67.22;
  const w = 800;
  const h = 360;

  const project = (lat, lng) => ({
    x: 40 + ((lng - minLng) / (maxLng - minLng)) * (w - 80),
    y: h - 35 - ((lat - minLat) / (maxLat - minLat)) * (h - 70),
  });

  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const bg = isDark ? "#111e1b" : "#eef4f2";
  const grid = isDark ? "#1f342e" : "#d6e2de";
  const road = isDark ? "#2a453e" : "#c5d6d0";
  const textCol = isDark ? "#d7e6e2" : "#1e3a33";

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.style.width = "100%";
  svg.style.height = "100%";
  svg.style.display = "block";
  svg.style.background = bg;

  // Grid lines
  for (let i = 1; i < 8; i++) {
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", String(i * 100));
    line.setAttribute("y1", "0");
    line.setAttribute("x2", String(i * 100));
    line.setAttribute("y2", String(h));
    line.setAttribute("stroke", grid);
    line.setAttribute("stroke-width", "1");
    svg.appendChild(line);
  }
  for (let i = 1; i < 4; i++) {
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", "0");
    line.setAttribute("y1", String(i * 90));
    line.setAttribute("x2", String(w));
    line.setAttribute("y2", String(i * 90));
    line.setAttribute("stroke", grid);
    line.setAttribute("stroke-width", "1");
    svg.appendChild(line);
  }

  // Stylized Karachi coastline & main arteries
  const coast = document.createElementNS(svgNS, "path");
  coast.setAttribute("d", `M0,320 Q160,295 290,325 T620,315 T800,285 L800,${h} L0,${h} Z`);
  coast.setAttribute("fill", isDark ? "#122c38" : "#cde8f4");
  svg.appendChild(coast);

  const highway = document.createElementNS(svgNS, "path");
  highway.setAttribute("d", "M60,180 Q280,150 480,165 T760,120");
  highway.setAttribute("stroke", road);
  highway.setAttribute("stroke-width", "6");
  highway.setAttribute("fill", "none");
  svg.appendChild(highway);

  // Label
  const label = document.createElementNS(svgNS, "text");
  label.setAttribute("x", "18");
  label.setAttribute("y", "26");
  label.setAttribute("fill", textCol);
  label.setAttribute("font-size", "13");
  label.setAttribute("font-weight", "700");
  label.textContent = "Karachi Complaint Map (Offline Vector View)";
  svg.appendChild(label);

  // Area clusters for heatmap
  if (heatmap) {
    const buckets = new Map();
    for (const c of complaints) {
      const key = c.area;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(c);
    }
    for (const [, items] of buckets) {
      const avgLat = items.reduce((s, x) => s + x.latitude, 0) / items.length;
      const avgLng = items.reduce((s, x) => s + x.longitude, 0) / items.length;
      const pt = project(avgLat, avgLng);
      const glow = document.createElementNS(svgNS, "circle");
      glow.setAttribute("cx", String(pt.x));
      glow.setAttribute("cy", String(pt.y));
      glow.setAttribute("r", String(26 + items.length * 14));
      glow.setAttribute("fill", items.length >= 2 ? "#ef4444" : "#f59e0b");
      glow.setAttribute("opacity", "0.28");
      svg.appendChild(glow);
    }
  }

  for (const c of complaints) {
    const pt = project(c.latitude, c.longitude);
    const g = document.createElementNS(svgNS, "g");
    g.style.cursor = "pointer";
    g.addEventListener("click", () => {
      if (onSelect) onSelect(c);
    });

    const circle = document.createElementNS(svgNS, "circle");
    circle.setAttribute("cx", String(pt.x));
    circle.setAttribute("cy", String(pt.y));
    circle.setAttribute("r", "10");
    circle.setAttribute("fill", statusColor(c.status));
    circle.setAttribute("stroke", "#ffffff");
    circle.setAttribute("stroke-width", "2.5");
    g.appendChild(circle);

    const tag = document.createElementNS(svgNS, "text");
    tag.setAttribute("x", String(pt.x));
    tag.setAttribute("y", String(pt.y - 14));
    tag.setAttribute("text-anchor", "middle");
    tag.setAttribute("font-size", "11");
    tag.setAttribute("font-weight", "700");
    tag.setAttribute("fill", textCol);
    tag.textContent = `${c.displayId} ${c.area}`;
    g.appendChild(tag);

    svg.appendChild(g);
  }

  container.appendChild(svg);
}

export class KarachiMapController {
  constructor(containerId) {
    this.containerId = containerId;
    this.map = null;
    this.layer = null;
    this.lastComplaints = [];
    this.lastOptions = {};
  }

  render(complaints, options = {}) {
    this.lastComplaints = complaints;
    this.lastOptions = options;
    const container = document.getElementById(this.containerId);
    if (!container) return;

    if (!window.L) {
      renderSvgFallbackMap(container, complaints, options);
      return;
    }

    const L = window.L;
    if (!this.map) {
      this.map = L.map(container).setView(KARACHI_CENTER, 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(this.map);
      this.layer = L.layerGroup().addTo(this.map);
    }

    this.layer.clearLayers();
    const { heatmap = false, onSelect } = options;

    if (heatmap) {
      const buckets = new Map();
      for (const c of complaints) {
        if (!buckets.has(c.area)) buckets.set(c.area, []);
        buckets.get(c.area).push(c);
      }
      for (const [area, items] of buckets) {
        const avgLat = items.reduce((s, x) => s + x.latitude, 0) / items.length;
        const avgLng = items.reduce((s, x) => s + x.longitude, 0) / items.length;
        L.circle([avgLat, avgLng], {
          radius: 450 + items.length * 380,
          color: items.length >= 2 ? "#dc2626" : "#d97706",
          fillColor: items.length >= 2 ? "#ef4444" : "#f59e0b",
          fillOpacity: 0.25,
          weight: 1.5,
        })
          .bindTooltip(`${area}: ${items.length} complaint(s)`)
          .addTo(this.layer);
      }
    }

    for (const c of complaints) {
      const marker = L.circleMarker([c.latitude, c.longitude], {
        radius: 9,
        fillColor: statusColor(c.status),
        color: "#ffffff",
        weight: 2.5,
        fillOpacity: 0.95,
      });

      const popup = document.createElement("div");
      popup.style.fontFamily = "inherit";
      popup.style.fontSize = "12px";
      const strong = document.createElement("strong");
      strong.textContent = `${c.displayId} • ${c.category}`;
      const br1 = document.createElement("br");
      const meta = document.createElement("span");
      meta.textContent = `${c.area} • ${c.status}`;
      popup.append(strong, br1, meta);
      const lat = Number(c.latitude);
      const lng = Number(c.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        const mapsLink = document.createElement("a");
        mapsLink.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(lat + "," + lng);
        mapsLink.target = "_blank";
        mapsLink.rel = "noopener noreferrer";
        mapsLink.textContent = "Open in Google Maps";
        popup.append(document.createElement("br"), mapsLink);
      }

      marker.bindPopup(popup);
      marker.on("click", () => {
        if (onSelect) onSelect(c);
      });
      marker.addTo(this.layer);
    }

    setTimeout(() => {
      if (this.map) this.map.invalidateSize();
    }, 80);
  }
}
