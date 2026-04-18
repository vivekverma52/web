import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { leafletLayer } from "protomaps-leaflet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { MapPin, AlertCircle, MonitorOff, Settings, Search, X } from "lucide-react";
import { apiFetch, API_BASE_URL, ENDPOINTS } from "@/lib/api";
import { refreshAccessToken, ensureValidToken } from "@/lib/auth";
import { TbDeviceLandlinePhone } from "react-icons/tb";
import { useTranslation } from "react-i18next";

interface Location {
  id: string | null;
  latitude: string;
  longitude: string;
}

interface Turret {
  id: number;
  ip: string;
  turretName: string;
  notificationIp: string;
  port: number;
  profileName: string;
  subscribePort: number;
  noOfChannel: number;
  isActive: boolean;
  isDeleted: boolean;
}

interface ActiveOverlay {
  lngLat: [number, number];
  turrets: Turret[] | null;
  loading: boolean;
  error: boolean;
  errorMessage?: string;
}

interface HoveredTurret {
  turret: Turret;
  index: number;
  position: { x: number; y: number };
}

// Default PMTiles URL - uses Vite's base path
const DEFAULT_PMTILES_URL =
  `${window.location.origin}${import.meta.env.BASE_URL}tiles/planet.pmtiles`;


// Parse coordinate string like "18.9582° N," to number
const parseCoordinate = (coord: string): number => {
  const cleaned = coord.replace(/[°NSEW,\s]/g, "");
  const num = parseFloat(cleaned);
  const isNegative = coord.includes("S") || coord.includes("W");
  return isNegative ? -num : num;
};

const TurretLocationMap = () => {
  const { t } = useTranslation("map");
  const { t: tc } = useTranslation("common");
  const mapContainer = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const isHoveringOverlayRef = useRef<boolean>(false);
  const activeLocationRef = useRef<string | null>(null);
  const markerClickedRef = useRef<boolean>(false);

  const [pmtilesUrl, setPmtilesUrl] = useState<string>(
    localStorage.getItem("pmtiles_url") || DEFAULT_PMTILES_URL
  );
  const [showSettings, setShowSettings] = useState(false);
  const [locations, setLocations] = useState<Location[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay | null>(null);
  const [overlayPosition, setOverlayPosition] = useState<{ x: number; y: number } | null>(null);
  const [hoveredTurret, setHoveredTurret] = useState<HoveredTurret | null>(null);
  const [gridSearchQuery, setGridSearchQuery] = useState<string>("");
  const [gridStatusFilter, setGridStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const handleSaveSettings = () => {
    localStorage.setItem("pmtiles_url", pmtilesUrl.trim());
    setShowSettings(false);
    // Reload page to reinitialize map with new tiles
    window.location.reload();
  };

  // Ref to keep current activeOverlay for use in map event handlers (avoids stale closures)
  const activeOverlayRef = useRef<ActiveOverlay | null>(null);
  activeOverlayRef.current = activeOverlay;

  // Update overlay position based on map projection
  const updateOverlayPosition = useCallback(() => {
    if (!map.current || !activeOverlayRef.current) return;
    const point = map.current.latLngToContainerPoint(
      L.latLng(activeOverlayRef.current.lngLat[1], activeOverlayRef.current.lngLat[0])
    );
    setOverlayPosition({ x: point.x, y: point.y });
  }, []);

  // Close overlay
  const closeOverlay = useCallback(() => {
    setActiveOverlay(null);
    setOverlayPosition(null);
    setHoveredTurret(null);
    activeLocationRef.current = null;
    setGridSearchQuery("");
    setGridStatusFilter("all");
  }, []);

  // Fetch locations on mount
  useEffect(() => {
    const fetchLocations = async () => {
      setIsLoading(true);
      try {
        const data = await apiFetch<Location[]>(ENDPOINTS.LOCATIONS);
        setLocations(data);
      } catch (error) {
        console.error("Error fetching locations:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchLocations();
  }, []);

  // Initialize map - synchronous, proper cleanup
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    const leafletMap = L.map(mapContainer.current, {
      zoom: 2,
      center: [20, 20],
      maxBounds: [[-85, -180], [85, 180]],
      zoomControl: true,
    });

    // Tile layer setup: try PMTiles first, fall back to online OSM if rendering fails
    let tileLoadCount = 0;
    let fallbackAdded = false;

    const addOsmFallback = () => {
      if (fallbackAdded) return;
      fallbackAdded = true;
      console.warn("[TurretMap] PMTiles rendering failed, adding online OSM tile fallback");
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(leafletMap);
    };

    try {
      const tileLayer = leafletLayer({
        url: pmtilesUrl,
        flavor: "light",
        lang: "en",
        attribution: '© OpenStreetMap',
      });

      tileLayer.on("tileload", () => { tileLoadCount++; });
      tileLayer.on("tileerror", () => { addOsmFallback(); });

      tileLayer.addTo(leafletMap);

      // If no tiles render within 5 seconds, fall back to online OSM
      setTimeout(() => {
        if (tileLoadCount === 0) addOsmFallback();
      }, 5000);
    } catch (err) {
      console.warn("[TurretMap] PMTiles layer failed:", err);
      addOsmFallback();
    }

    map.current = leafletMap;

    // Close overlay when clicking on map background
    // Use markerClickedRef to prevent map click from firing after marker click
    // (Leaflet's bubblingMouseEvents propagates marker clicks to the map internally)
    leafletMap.on("click", () => {
      if (markerClickedRef.current) {
        markerClickedRef.current = false;
        return;
      }
      closeOverlay();
    });

    // Update overlay on move/zoom
    leafletMap.on("move", updateOverlayPosition);
    leafletMap.on("zoom", updateOverlayPosition);

    // Resize map when container size changes
    const resizeObserver = new ResizeObserver(() => {
      leafletMap.invalidateSize();
    });
    resizeObserver.observe(mapContainer.current);

    // Cleanup on unmount
    return () => {
      resizeObserver.disconnect();
      leafletMap.off("move", updateOverlayPosition);
      leafletMap.off("zoom", updateOverlayPosition);
      leafletMap.off("click");
      leafletMap.remove();
      map.current = null;
      markersRef.current = [];
    };
  }, []); // Empty deps - only run once on mount

  // Add markers when locations change
  useEffect(() => {
    if (!map.current || !locations.length) return;

    // Clear existing markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    locations.forEach((location) => {
      const lat = parseCoordinate(location.latitude);
      const lng = parseCoordinate(location.longitude);

      const markerHtml = `
        <div class="marker-pin">
          <div class="marker-content">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            <div class="marker-badge">${location.id || "?"}</div>
          </div>
          <div class="marker-tooltip">${t("map:markerTooltip")}</div>
        </div>
      `;

      const icon = L.divIcon({
        html: markerHtml,
        className: "location-marker",
        iconSize: [50, 50],
        iconAnchor: [25, 50],
      });

      const marker = L.marker([lat, lng], { icon }).addTo(map.current!);
      const locationKey = `${lat}-${lng}`;

      marker.on("click", async () => {
        // Flag to prevent the map's click handler from closing the overlay
        markerClickedRef.current = true;

        if (activeLocationRef.current === locationKey) {
          closeOverlay();
          return;
        }

        activeLocationRef.current = locationKey;
        const point = map.current!.latLngToContainerPoint([lat, lng]);

        setActiveOverlay({ lngLat: [lng, lat], turrets: null, loading: true, error: false });
        setOverlayPosition({ x: point.x, y: point.y });
        setHoveredTurret(null);
        setGridSearchQuery("");
        setGridStatusFilter("all");

        try {
          const cleanLat = location.latitude.replace(/,\s*$/, "").trim();
          const cleanLng = location.longitude.replace(/,\s*$/, "").trim();

          const makeRequest = async (token: string | null) => {
            return fetch(
              `${API_BASE_URL}${ENDPOINTS.TURRETS_BY_COORDINATES}?latitude=${encodeURIComponent(cleanLat)}&longitude=${encodeURIComponent(cleanLng)}`,
              {
                headers: {
                  "Content-Type": "application/json",
                  ...(token && { Authorization: `Bearer ${token}` }),
                },
              }
            );
          };

          let token = await ensureValidToken();
          let response = await makeRequest(token);

          if (response.status === 401 || response.status === 500) {
            const errorData = await response.clone().json().catch(() => ({}));
            const isJwtExpired = errorData.message?.includes("JWT expired") || response.status === 401;
            if (isJwtExpired) {
              const refreshResult = await refreshAccessToken();
              if (refreshResult) {
                token = refreshResult.access_token;
                response = await makeRequest(token);
              } else {
                window.location.href = "/";
                return;
              }
            }
          }

          if (response.status === 403) {
            setActiveOverlay({ lngLat: [lng, lat], turrets: null, loading: false, error: true, errorMessage: t("map:accessDenied") });
            return;
          }

          if (!response.ok) throw new Error(`API Error: ${response.status}`);

          const turrets = await response.json();
          setActiveOverlay({ lngLat: [lng, lat], turrets, loading: false, error: false });
        } catch (error) {
          console.error("Error fetching turrets:", error);
          setActiveOverlay({ lngLat: [lng, lat], turrets: null, loading: false, error: true, errorMessage: t("map:failedToLoadTurrets") });
        }
      });

      markersRef.current.push(marker);
    });

    // Fit bounds to markers
    if (markersRef.current.length > 0) {
      const bounds = L.latLngBounds(markersRef.current.map((m) => m.getLatLng()));
      map.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 10 });
    }
  }, [locations, closeOverlay, t]);

  // Update overlay when activeOverlay changes
  useEffect(() => {
    updateOverlayPosition();
  }, [activeOverlay, updateOverlayPosition]);

  // Handle overlay mouse events
  const handleOverlayMouseEnter = () => { isHoveringOverlayRef.current = true; };
  const handleOverlayMouseLeave = () => { isHoveringOverlayRef.current = false; };

  const handleTurretIconHover = (turret: Turret, index: number, e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mapRect = mapContainer.current?.getBoundingClientRect() || { left: 0, top: 0 };
    setHoveredTurret({
      turret, index,
      position: { x: rect.left - mapRect.left + rect.width / 2, y: rect.top - mapRect.top + rect.height / 2 },
    });
  };

  const handleTurretIconLeave = () => { setHoveredTurret(null); };

  // Close overlay when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!overlayRef.current || isHoveringOverlayRef.current) return;
      const target = e.target as HTMLElement;
      if (!overlayRef.current.contains(target) && !target.closest(".location-marker, .turret-details-overlay")) {
        closeOverlay();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [closeOverlay]);

  // Calculate card layout for radial lines
  const calculateTurretCardLayout = (turrets: Turret[]) => {
    const iconSize = 50;
    const iconGap = 15;
    const totalIconsHeight = turrets.length * iconSize + (turrets.length - 1) * iconGap;
    const containerHeight = Math.max(totalIconsHeight + 40, 200);
    return { iconSize, iconGap, totalIconsHeight, containerHeight };
  };

  // Calculate vertical shift to keep overlay within map bounds
  const calculateYShift = (markerY: number, containerHeight: number) => {
    const mapHeight = mapContainer.current?.clientHeight || 600;
    const padding = 30;
    const halfHeight = containerHeight / 2;
    const topEdge = markerY - halfHeight;
    const bottomEdge = markerY + halfHeight;

    if (topEdge < padding) {
      return padding - topEdge; // shift down
    } else if (bottomEdge > mapHeight - padding) {
      return (mapHeight - padding) - bottomEdge; // shift up (negative)
    }
    return 0;
  };

  // Check if overlay should flip to the left side of the marker
  const shouldFlipHorizontal = (markerX: number, overlayWidth: number) => {
    const mapWidth = mapContainer.current?.clientWidth || 800;
    return markerX + overlayWidth + 60 > mapWidth;
  };

  // Clamp detail card position within map bounds
  const clampDetailPosition = (posX: number, posY: number, cardWidth: number, cardHeight: number) => {
    const mapHeight = mapContainer.current?.clientHeight || 600;
    const mapWidth = mapContainer.current?.clientWidth || 800;
    const padding = 10;
    let clampedX = posX;
    let clampedY = posY;

    if (clampedX + cardWidth > mapWidth - padding) {
      clampedX = mapWidth - padding - cardWidth;
    }
    if (clampedX < padding) clampedX = padding;
    if (clampedY - cardHeight / 2 < padding) {
      clampedY = padding + cardHeight / 2;
    }
    if (clampedY + cardHeight / 2 > mapHeight - padding) {
      clampedY = mapHeight - padding - cardHeight / 2;
    }
    return { x: clampedX, y: clampedY };
  };

  // Calculate grid panel position relative to marker, constrained to map bounds
  const calculateGridPanelPosition = (markerX: number, markerY: number, panelWidth: number, panelHeight: number) => {
    const mapWidth = mapContainer.current?.clientWidth || 800;
    const mapHeight = mapContainer.current?.clientHeight || 600;
    const padding = 20;
    const markerOffset = 30;

    let left = markerX + markerOffset;
    let top = markerY - panelHeight / 2;

    if (left + panelWidth > mapWidth - padding) {
      left = markerX - markerOffset - panelWidth;
    }
    if (left < padding) {
      left = Math.max(padding, (mapWidth - panelWidth) / 2);
    }
    if (top < padding) top = padding;
    if (top + panelHeight > mapHeight - padding) {
      top = mapHeight - padding - panelHeight;
    }

    return { left, top };
  };

  // Filtered turrets for grid panel
  const filteredGridTurrets = useMemo(() => {
    const turrets = activeOverlay?.turrets;
    if (!turrets) return [];

    let result = turrets;
    if (gridStatusFilter === "active") {
      result = result.filter(t => t.isActive);
    } else if (gridStatusFilter === "inactive") {
      result = result.filter(t => !t.isActive);
    }

    if (gridSearchQuery.trim()) {
      const query = gridSearchQuery.toLowerCase().trim();
      result = result.filter(t =>
        t.turretName.toLowerCase().includes(query) ||
        t.ip.toLowerCase().includes(query) ||
        t.profileName.toLowerCase().includes(query)
      );
    }

    return result;
  }, [activeOverlay?.turrets, gridSearchQuery, gridStatusFilter]);

  // Render grid panel for > 8 turrets
  const renderGridPanel = (turrets: Turret[], markerX: number, markerY: number) => {
    const panelWidth = 420;
    const mapHeight = mapContainer.current?.clientHeight || 600;
    const panelHeight = Math.min(500, mapHeight - 40);
    const { left, top } = calculateGridPanelPosition(markerX, markerY, panelWidth, panelHeight);

    const activeCount = turrets.filter(t => t.isActive).length;
    const inactiveCount = turrets.length - activeCount;

    return (
      <>
        <svg className="grid-connector-svg" style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1000 }}>
          <line
            x1={markerX} y1={markerY}
            x2={left + (left > markerX ? 0 : panelWidth)}
            y2={top + panelHeight / 2}
            stroke="hsl(180 100% 60%)" strokeWidth="2" strokeDasharray="6 4"
            className="grid-connector-line"
          />
        </svg>

        <div ref={overlayRef} className="grid-panel"
          style={{ position: "absolute", left, top, width: panelWidth, height: panelHeight, pointerEvents: "auto", zIndex: 1001 }}
          onMouseEnter={handleOverlayMouseEnter} onMouseLeave={handleOverlayMouseLeave}
        >
          <div className="grid-panel-header">
            <div className="grid-panel-title">
              <TbDeviceLandlinePhone className="w-5 h-5" />
              <span>{t("map:turrets")}</span>
              <span className="grid-panel-count">{turrets.length}</span>
            </div>
            <div className="grid-panel-stats">
              <span className="grid-stat active">{t("map:activeCount", "{{count}} active", { count: activeCount })}</span>
              <span className="grid-stat inactive">{t("map:inactiveCount", "{{count}} inactive", { count: inactiveCount })}</span>
            </div>
            <button className="grid-panel-close" onClick={closeOverlay}>&times;</button>
          </div>

          <div className="grid-panel-toolbar">
            <div className="grid-search-wrapper">
              <Search className="grid-search-icon" />
              <input
                type="text" className="grid-search-input"
                placeholder={t("map:searchPlaceholder")}
                value={gridSearchQuery}
                onChange={(e) => setGridSearchQuery(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
              />
              {gridSearchQuery && (
                <button className="grid-search-clear" onClick={() => setGridSearchQuery("")}>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="grid-filter-buttons">
              {(["all", "active", "inactive"] as const).map((status) => (
                <button key={status}
                  className={`grid-filter-btn ${gridStatusFilter === status ? "selected" : ""} ${status}`}
                  onClick={() => setGridStatusFilter(status)}
                >
                  {status === "all" ? t("map:filterAll") : status === "active" ? t("map:filterActive") : t("map:filterInactive")}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-panel-body">
            {filteredGridTurrets.length === 0 ? (
              <div className="grid-empty-state">{t("map:noTurretsMatch")}</div>
            ) : (
              <div className="grid-turret-list">
                {filteredGridTurrets.map((turret, index) => (
                  <div key={turret.id}
                    className={`grid-turret-card ${turret.isActive ? "active" : "inactive"}`}
                    style={{ animationDelay: `${Math.min(index, 20) * 30}ms` }}
                    onMouseEnter={(e) => handleTurretIconHover(turret, index, e)}
                    onMouseLeave={handleTurretIconLeave}
                    onClick={(e) => { e.stopPropagation(); handleTurretIconHover(turret, index, e); }}
                  >
                    <div className="grid-card-status-dot" />
                    <TbDeviceLandlinePhone className="grid-card-icon" />
                    <div className="grid-card-info">
                      <span className="grid-card-name">{turret.turretName}</span>
                      <span className="grid-card-ip">{turret.ip}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid-panel-footer">
            {t("map:showing", "Showing {{count}} of {{total}} turrets", { count: filteredGridTurrets.length, total: turrets.length })}
          </div>
        </div>

        {hoveredTurret && (() => {
          const cardWidth = 250;
          const cardHeight = 280;
          const rawX = hoveredTurret.position.x + 60;
          const rawY = hoveredTurret.position.y;
          const clamped = clampDetailPosition(rawX, rawY, cardWidth, cardHeight);
          return (
            <div className="turret-details-overlay" style={{ position: "absolute", left: clamped.x, top: clamped.y, transform: "translateY(-50%)", zIndex: 1002 }}
              onMouseEnter={() => setHoveredTurret(hoveredTurret)} onMouseLeave={handleTurretIconLeave}>
              <div className={`turret-info ${hoveredTurret.turret.isActive ? "active" : "inactive"}`}>
                <div className="turret-header">
                  <span className={`status-indicator ${hoveredTurret.turret.isActive ? "active" : "inactive"}`}></span>
                  <span className="turret-label">{hoveredTurret.turret.turretName}</span>
                </div>
                <div className="turret-details">
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.turretId")}</span><span className="detail-val">{hoveredTurret.turret.id}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.ipAddress")}</span><span className="detail-val">{hoveredTurret.turret.ip}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.port")}</span><span className="detail-val">{hoveredTurret.turret.port}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.profile")}</span><span className="detail-val">{hoveredTurret.turret.profileName}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.channels")}</span><span className="detail-val">{hoveredTurret.turret.noOfChannel}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.subscribePort")}</span><span className="detail-val">{hoveredTurret.turret.subscribePort}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.notificationIp")}</span><span className="detail-val">{hoveredTurret.turret.notificationIp}</span></div>
                  <div className="detail-item status"><span className="detail-key">{t("map:turretInfo.status")}</span>
                    <span className={`detail-val status ${hoveredTurret.turret.isActive ? "active" : "inactive"}`}>
                      {hoveredTurret.turret.isActive ? t("map:statusActive") : t("map:statusInactive")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </>
    );
  };

  // Render radial overlay
  const renderRadialOverlay = () => {
    if (!activeOverlay || !overlayPosition) return null;
    const { turrets, loading, error } = activeOverlay;
    const { x, y } = overlayPosition;

    if (loading) {
      return (
        <div className="radial-overlay" style={{ left: x, top: y }} onMouseEnter={handleOverlayMouseEnter} onMouseLeave={handleOverlayMouseLeave}>
          <div className="turret-tooltip loading"><div className="loading-spinner"></div><span>{t("map:loadingTurrets")}</span></div>
        </div>
      );
    }

    if (error) {
      return (
        <div ref={overlayRef} className="radial-overlay" style={{ left: x, top: y }} onMouseEnter={handleOverlayMouseEnter} onMouseLeave={handleOverlayMouseLeave}>
          <div className="turret-tooltip error" style={{ maxWidth: "300px", textAlign: "center" }}>
            <AlertCircle className="w-5 h-5 mb-1" />
            <span>{activeOverlay.errorMessage || t("map:failedToLoadTurrets")}</span>
            <button className="close-btn" onClick={closeOverlay}>×</button>
          </div>
        </div>
      );
    }

    if (!turrets || turrets.length === 0) {
      return (
        <div ref={overlayRef} className="radial-overlay" style={{ left: x, top: y }} onMouseEnter={handleOverlayMouseEnter} onMouseLeave={handleOverlayMouseLeave}>
          <div className="turret-tooltip empty"><span>{t("map:noTurretsAtLocation")}</span><button className="close-btn" onClick={closeOverlay}>×</button></div>
        </div>
      );
    }

    // Grid panel for > 8 turrets
    const GRID_THRESHOLD = 8;
    if (turrets.length > GRID_THRESHOLD) {
      return renderGridPanel(turrets, x, y);
    }

    const { iconSize, iconGap, totalIconsHeight, containerHeight } = calculateTurretCardLayout(turrets);
    const yShift = calculateYShift(y, containerHeight);
    const overlayWidth = 80 + iconSize + 20;
    const flipped = shouldFlipHorizontal(x, overlayWidth);
    const iconStartX = flipped ? -(80 + iconSize) : 80;
    const lineEndX = flipped ? iconStartX + iconSize + 10 : iconStartX - 10;

    return (
      <>
        <div ref={overlayRef} className="radial-overlay" style={{ left: x, top: y }} onMouseEnter={handleOverlayMouseEnter} onMouseLeave={handleOverlayMouseLeave}>
          <button className="overlay-close-btn" onClick={closeOverlay}>×</button>
          <svg className="radial-svg" style={{ position: "absolute", left: flipped ? -(80 + iconSize + 20) : 0, top: -containerHeight / 2 + yShift, width: 80 + iconSize + 20, height: containerHeight, overflow: "visible", pointerEvents: "none" }}>
            <g transform={`translate(${flipped ? 80 + iconSize + 20 : 0}, ${containerHeight / 2})`}>
              {turrets.map((turret, index) => {
                const iconY = index * (iconSize + iconGap) - totalIconsHeight / 2 + iconSize / 2 + yShift;
                const lineColor = turret.isActive ? "hsl(145 80% 50%)" : "hsl(0 70% 50%)";
                const endX = flipped ? -(80 - 10) : lineEndX;
                return (
                  <g key={turret.id}>
                    <path d={`M 0 0 C ${flipped ? -40 : 40} 0, ${flipped ? endX + 30 : endX - 30} ${iconY}, ${endX} ${iconY}`} stroke={lineColor} strokeWidth="2.5" strokeLinecap="round" fill="none" className="radial-line" style={{ animationDelay: `${index * 60}ms` }} />
                    <circle cx={endX} cy={iconY} r="5" fill={lineColor} className="end-dot" style={{ animationDelay: `${0.4 + index * 0.06}s` }} />
                  </g>
                );
              })}
            </g>
          </svg>
          <div style={{ position: "absolute", left: iconStartX, top: -containerHeight / 2 + yShift, height: containerHeight }}>
            {turrets.map((turret, index) => {
              const iconY = index * (iconSize + iconGap) - totalIconsHeight / 2 + iconSize / 2 + containerHeight / 2;
              return (
                <div key={turret.id} className="turret-icon-container" style={{ position: "absolute", left: 0, top: iconY, transform: "translateY(-50%)", animationDelay: `${0.45 + index * 0.06}s` }} data-index={index}>
                  <div className={`turret-icon ${turret.isActive ? "active" : "inactive"}`}
                    onMouseEnter={(e) => handleTurretIconHover(turret, index, e)}
                    onMouseLeave={handleTurretIconLeave}
                    onClick={(e) => { e.stopPropagation(); handleTurretIconHover(turret, index, e); }}>
                    {turret.isActive ? <TbDeviceLandlinePhone className="w-6 h-6" /> : <TbDeviceLandlinePhone className="w-6 h-6" />}
                    <span className="turret-name">{turret.turretName}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {hoveredTurret && (() => {
          const cardWidth = 250;
          const cardHeight = 280;
          const rawX = hoveredTurret.position.x + 60;
          const rawY = hoveredTurret.position.y;
          const clamped = clampDetailPosition(rawX, rawY, cardWidth, cardHeight);
          return (
            <div className="turret-details-overlay" style={{ position: "absolute", left: clamped.x, top: clamped.y, transform: "translateY(-50%)" }}
              onMouseEnter={() => setHoveredTurret(hoveredTurret)} onMouseLeave={handleTurretIconLeave}>
              {/* <button className="details-close-btn" onClick={() => setHoveredTurret(null)}>×</button> */}
              <div className={`turret-info ${hoveredTurret.turret.isActive ? "active" : "inactive"}`}>
                <div className="turret-header">
                  <span className={`status-indicator ${hoveredTurret.turret.isActive ? "active" : "inactive"}`}></span>
                  <span className="turret-label">{hoveredTurret.turret.turretName}</span>
                </div>
                <div className="turret-details">
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.turretId")}</span><span className="detail-val">{hoveredTurret.turret.id}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.ipAddress")}</span><span className="detail-val">{hoveredTurret.turret.ip}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.port")}</span><span className="detail-val">{hoveredTurret.turret.port}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.profile")}</span><span className="detail-val">{hoveredTurret.turret.profileName}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.channels")}</span><span className="detail-val">{hoveredTurret.turret.noOfChannel}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.subscribePort")}</span><span className="detail-val">{hoveredTurret.turret.subscribePort}</span></div>
                  <div className="detail-item"><span className="detail-key">{t("map:turretInfo.notificationIp")}</span><span className="detail-val">{hoveredTurret.turret.notificationIp}</span></div>
                  <div className="detail-item status"><span className="detail-key">{t("map:turretInfo.status")}</span>
                    <span className={`detail-val status ${hoveredTurret.turret.isActive ? "active" : "inactive"}`}>
                      {hoveredTurret.turret.isActive ? t("map:statusActive") : t("map:statusInactive")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </>
    );
  };

  return (
    <div className="relative w-full h-full">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
          <div className="text-primary animate-pulse">{t("map:loadingLocations")}</div>
        </div>
      )}

      <button onClick={() => setShowSettings(!showSettings)} className="absolute top-3 left-3 z-30 p-2 bg-card/90 border border-border/50 rounded-lg hover:bg-card transition-colors" title={t("map:tileSettings")}>
        <Settings className="w-4 h-4 text-muted-foreground" />
      </button>

      {showSettings && (
        <div className="absolute top-14 left-3 z-30 p-4 bg-card border border-border/50 rounded-lg shadow-xl w-80 space-y-3">
          <div className="flex items-center gap-2 text-primary"><MapPin className="w-4 h-4" /><span className="font-display text-sm font-bold tracking-wider">{t("map:tileSettings")}</span></div>
          <div className="flex items-start gap-2 p-2 bg-warning/10 border border-warning/30 rounded text-xs text-muted-foreground">
            <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <span>{t("map:pmtilesHint", "Place a PMTiles file in {{path}} folder or enter a custom URL.", { path: "public/tiles/" })}</span>
          </div>
          <div className="space-y-1">
            <Label htmlFor="pmtiles-url" className="text-xs">{t("map:pmtilesUrl")}</Label>
            <Input id="pmtiles-url" type="text" placeholder="/tiles/planet.pmtiles" value={pmtilesUrl} onChange={(e) => setPmtilesUrl(e.target.value)} className="font-mono text-xs" />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSaveSettings} size="sm" className="flex-1">{t("map:saveReload")}</Button>
            <Button onClick={() => setShowSettings(false)} size="sm" variant="outline">{tc("common:actions.cancel")}</Button>
          </div>
        </div>
      )}

      <div ref={mapContainer} className="w-full h-full" />
      <div className="absolute inset-0 pointer-events-none z-[1000]">{renderRadialOverlay()}</div>

      <style>{`
        .location-marker { cursor: pointer; background: none !important; border: none !important; }
        .marker-pin { width: 50px; height: 50px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; transition: all 0.3s ease; box-shadow: 0 4px 12px rgba(0,0,0,0.4); background: linear-gradient(135deg, hsl(200 90% 50%), hsl(180 80% 45%)); color: white; position: relative; }
        .marker-pin:hover { transform: rotate(-45deg) scale(1.2); box-shadow: 0 6px 20px rgba(0,0,0,0.6); z-index: 1000; }
        .marker-content { display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; transform: rotate(45deg); }
        .marker-badge { position: absolute; top: -8px; right: -8px; background: hsl(0 70% 50%); color: white; font-size: 10px; font-weight: bold; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; z-index: 10; }
        .marker-tooltip { position: absolute; bottom: -35px; left: 50%; transform: translateX(-50%) rotate(45deg); background: rgba(0,0,0,0.9); color: white; padding: 6px 10px; border-radius: 6px; font-size: 11px; white-space: nowrap; opacity: 0; transition: opacity 0.3s ease; pointer-events: none; z-index: 1000; }
        .marker-pin:hover .marker-tooltip { opacity: 1; }
        .radial-overlay { position: absolute; pointer-events: auto; transform: translate(-50%, -50%); z-index: 1001; }
        .overlay-close-btn { position: absolute; top: -15px; right: -15px; width: 28px; height: 28px; border-radius: 50%; background: hsl(0 70% 50%); color: white; border: none; font-size: 18px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; z-index: 1000; box-shadow: 0 3px 10px rgba(0,0,0,0.4); transition: all 0.2s ease; }
        .overlay-close-btn:hover { background: hsl(0 80% 60%); transform: scale(1.1); }
        .turret-tooltip.loading, .turret-tooltip.error, .turret-tooltip.empty { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 14px 18px; background: hsl(215 35% 14%); border: 1px solid hsl(215 28% 28%); border-radius: 10px; color: hsl(215 25% 70%); box-shadow: 0 5px 25px rgba(0,0,0,0.5); font-size: 13px; margin-left: 25px; white-space: nowrap; pointer-events: auto; transform: translateY(-50%); }
        .turret-tooltip.empty { position: relative; padding-right: 45px; }
        .close-btn { position: absolute; top: 50%; right: 12px; transform: translateY(-50%); background: none; border: none; color: hsl(215 25% 70%); font-size: 22px; cursor: pointer; padding: 0; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; transition: color 0.2s ease; }
        .close-btn:hover { color: white; }
        .loading-spinner { width: 18px; height: 18px; border: 3px solid hsl(215 28% 28%); border-top-color: hsl(180 100% 60%); border-radius: 50%; animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .radial-svg { pointer-events: none; }
        .radial-line { stroke-dasharray: 200; stroke-dashoffset: 200; animation: drawLine 0.5s ease-out forwards; }
        @keyframes drawLine { to { stroke-dashoffset: 0; } }
        .end-dot { opacity: 0; transform-origin: center; animation: popDot 0.3s ease-out forwards; }
        @keyframes popDot { 0% { opacity: 0; transform: scale(0); } 70% { opacity: 1; transform: scale(1.3); } 100% { opacity: 1; transform: scale(1); } }
        .turret-icon-container { z-index: 5; opacity: 0; animation: fadeInCard 0.3s ease-out forwards; pointer-events: auto; }
        @keyframes fadeInCard { to { opacity: 1; } }
        .turret-icon { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 50px; height: 50px; border-radius: 50%; cursor: pointer; transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); position: relative; padding: 4px; z-index: 10; }
        .turret-icon.active { background: hsl(145 80% 45% / 0.25); border: 2px solid hsl(145 80% 45%); box-shadow: 0 0 25px hsl(145 80% 45% / 0.5); }
        .turret-icon.inactive { background: hsl(0 70% 50% / 0.25); border: 2px solid hsl(0 70% 50%); box-shadow: 0 0 25px hsl(0 70% 50% / 0.5); }
        .turret-icon:hover { transform: scale(1.35); z-index: 1000; }
        .turret-icon:hover.active { background: hsl(145 80% 45% / 0.4); box-shadow: 0 0 35px hsl(145 80% 45% / 0.7); }
        .turret-icon:hover.inactive { background: hsl(0 70% 50% / 0.4); box-shadow: 0 0 35px hsl(0 70% 50% / 0.7); }
        .turret-icon svg { width: 22px; height: 22px; color: white; margin-bottom: 3px; filter: drop-shadow(0 1px 2px rgba(0,0,0,0.3)); }
        .turret-name { font-size: 10px; font-weight: 700; color: hsl(0 0% 95%); text-align: center; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: 'Orbitron', sans-serif; letter-spacing: 0.03em; text-shadow: 0 1px 2px rgba(0,0,0,0.5); }
        .turret-details-overlay { pointer-events: auto; z-index: 1000; animation: fadeInDetails 0.25s ease-out; position: relative; }
        @keyframes fadeInDetails { from { opacity: 0; transform: translateY(-50%) translateX(20px); } to { opacity: 1; transform: translateY(-50%) translateX(0); } }
        .details-close-btn { position: absolute; top: -10px; right: -10px; width: 24px; height: 24px; border-radius: 50%; background: hsl(215 35% 20%); color: hsl(215 25% 70%); border: 1px solid hsl(215 28% 28%); font-size: 15px; cursor: pointer; display: flex; align-items: center; justify-content: center; z-index: 1001; transition: all 0.2s ease; }
        .details-close-btn:hover { background: hsl(215 35% 25%); color: white; transform: scale(1.1); }
        .turret-info { min-width: 220px; background: hsl(215 35% 12%); border: 2px solid; border-radius: 10px; overflow: hidden; box-shadow: 0 6px 30px rgba(0,0,0,0.7); backdrop-filter: blur(10px); }
        .turret-info.active { border-color: hsl(145 80% 45%); box-shadow: 0 6px 30px hsl(145 80% 40% / 0.5); }
        .turret-info.inactive { border-color: hsl(0 70% 50%); box-shadow: 0 6px 30px hsl(0 70% 50% / 0.5); }
        .turret-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: hsl(215 35% 16%); border-bottom: 1px solid hsl(215 28% 28%); }
        .status-indicator { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .status-indicator.active { background: hsl(145 80% 50%); box-shadow: 0 0 10px hsl(145 80% 50%); }
        .status-indicator.inactive { background: hsl(0 70% 50%); box-shadow: 0 0 10px hsl(0 70% 50%); }
        .turret-label { font-family: 'Orbitron', sans-serif; font-size: 13px; font-weight: 700; color: hsl(180 100% 85%); letter-spacing: 0.04em; white-space: nowrap; }
        .turret-details { padding: 12px 14px; }
        .detail-item { display: flex; justify-content: space-between; gap: 10px; font-size: 11px; margin-bottom: 8px; }
        .detail-item:last-child { margin-bottom: 0; }
        .detail-item.status { margin-top: 10px; padding-top: 10px; border-top: 1px solid hsl(215 28% 28%); }
        .detail-key { color: hsl(215 25% 60%); white-space: nowrap; font-weight: 500; }
        .detail-val { color: hsl(180 100% 92%); font-family: 'JetBrains Mono', monospace; text-align: right; max-width: 130px; overflow: hidden; text-overflow: ellipsis; font-size: 10.5px; }
        .detail-val.status.active { color: hsl(145 80% 50%); font-weight: bold; letter-spacing: 0.05em; }
        .detail-val.status.inactive { color: hsl(0 70% 50%); font-weight: bold; letter-spacing: 0.05em; }
        .leaflet-container { background: hsl(215 35% 10%) !important; }
        .leaflet-control-zoom a { background: hsl(215 35% 14%) !important; color: hsl(180 100% 85%) !important; border-color: hsl(215 28% 28%) !important; transition: all 0.2s ease; }
        .leaflet-control-zoom a:hover { background: hsl(215 35% 20%) !important; }

        /* === Grid Panel Styles === */
        .grid-connector-line { stroke-dasharray: 200; stroke-dashoffset: 200; animation: drawLine 0.6s ease-out forwards; }
        .grid-panel { background: hsl(215 35% 12%); border: 1.5px solid hsl(215 28% 28%); border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 8px 40px rgba(0,0,0,0.6); animation: gridPanelIn 0.35s ease-out; }
        @keyframes gridPanelIn { from { opacity: 0; transform: scale(0.92) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        .grid-panel-header { display: flex; align-items: center; gap: 10px; padding: 12px 16px; background: hsl(215 35% 16%); border-bottom: 1px solid hsl(215 28% 28%); position: relative; flex-shrink: 0; }
        .grid-panel-title { display: flex; align-items: center; gap: 8px; font-family: 'Orbitron', sans-serif; font-size: 13px; font-weight: 700; color: hsl(180 100% 85%); letter-spacing: 0.05em; }
        .grid-panel-count { background: hsl(180 100% 60% / 0.2); color: hsl(180 100% 70%); padding: 2px 8px; border-radius: 10px; font-size: 11px; font-family: 'JetBrains Mono', monospace; }
        .grid-panel-stats { display: flex; gap: 10px; margin-left: auto; margin-right: 30px; }
        .grid-stat { font-size: 11px; font-weight: 600; }
        .grid-stat.active { color: hsl(145 80% 50%); }
        .grid-stat.inactive { color: hsl(0 70% 55%); }
        .grid-panel-close { position: absolute; top: 8px; right: 8px; width: 24px; height: 24px; border-radius: 50%; background: hsl(0 70% 50%); color: white; border: none; font-size: 14px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s ease; }
        .grid-panel-close:hover { background: hsl(0 80% 60%); transform: scale(1.1); }
        .grid-panel-toolbar { display: flex; align-items: center; gap: 8px; padding: 10px 16px; border-bottom: 1px solid hsl(215 28% 22%); background: hsl(215 35% 14%); flex-shrink: 0; }
        .grid-search-wrapper { position: relative; flex: 1; }
        .grid-search-icon { position: absolute; left: 8px; top: 50%; transform: translateY(-50%); width: 14px; height: 14px; color: hsl(215 25% 50%); pointer-events: none; }
        .grid-search-input { width: 100%; padding: 6px 28px 6px 28px; background: hsl(215 35% 10%); border: 1px solid hsl(215 28% 28%); border-radius: 6px; color: hsl(0 0% 90%); font-size: 12px; font-family: inherit; outline: none; transition: border-color 0.2s ease; }
        .grid-search-input:focus { border-color: hsl(180 100% 50%); }
        .grid-search-input::placeholder { color: hsl(215 25% 45%); }
        .grid-search-clear { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); background: none; border: none; color: hsl(215 25% 55%); cursor: pointer; padding: 2px; display: flex; align-items: center; }
        .grid-search-clear:hover { color: white; }
        .grid-filter-buttons { display: flex; gap: 4px; flex-shrink: 0; }
        .grid-filter-btn { padding: 4px 10px; border-radius: 5px; font-size: 11px; font-weight: 600; border: 1px solid hsl(215 28% 28%); background: transparent; color: hsl(215 25% 60%); cursor: pointer; transition: all 0.2s ease; white-space: nowrap; }
        .grid-filter-btn:hover { background: hsl(215 35% 18%); color: hsl(215 25% 80%); }
        .grid-filter-btn.selected { background: hsl(180 100% 60% / 0.15); border-color: hsl(180 100% 50%); color: hsl(180 100% 80%); }
        .grid-filter-btn.selected.active { background: hsl(145 80% 45% / 0.15); border-color: hsl(145 80% 45%); color: hsl(145 80% 70%); }
        .grid-filter-btn.selected.inactive { background: hsl(0 70% 50% / 0.15); border-color: hsl(0 70% 50%); color: hsl(0 70% 70%); }
        .grid-panel-body { flex: 1; overflow-y: auto; padding: 12px; min-height: 0; }
        .grid-panel-body::-webkit-scrollbar { width: 6px; }
        .grid-panel-body::-webkit-scrollbar-track { background: hsl(215 35% 10%); border-radius: 3px; }
        .grid-panel-body::-webkit-scrollbar-thumb { background: hsl(215 28% 30%); border-radius: 3px; }
        .grid-panel-body::-webkit-scrollbar-thumb:hover { background: hsl(215 28% 40%); }
        .grid-empty-state { display: flex; align-items: center; justify-content: center; height: 100%; min-height: 120px; color: hsl(215 25% 50%); font-size: 13px; }
        .grid-turret-list { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .grid-turret-card { display: flex; align-items: center; gap: 8px; padding: 10px; border-radius: 8px; border: 1px solid hsl(215 28% 25%); background: hsl(215 35% 14%); cursor: pointer; transition: all 0.2s ease; opacity: 0; animation: fadeInGridCard 0.25s ease-out forwards; position: relative; }
        @keyframes fadeInGridCard { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        .grid-turret-card:hover { border-color: hsl(180 100% 50%); background: hsl(215 35% 18%); box-shadow: 0 2px 12px rgba(0,0,0,0.3); }
        .grid-turret-card.active { border-left: 3px solid hsl(145 80% 45%); }
        .grid-turret-card.inactive { border-left: 3px solid hsl(0 70% 50%); }
        .grid-card-status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .grid-turret-card.active .grid-card-status-dot { background: hsl(145 80% 50%); box-shadow: 0 0 8px hsl(145 80% 50% / 0.6); }
        .grid-turret-card.inactive .grid-card-status-dot { background: hsl(0 70% 50%); box-shadow: 0 0 8px hsl(0 70% 50% / 0.6); }
        .grid-card-icon { width: 18px; height: 18px; color: hsl(180 100% 80%); flex-shrink: 0; }
        .grid-card-info { display: flex; flex-direction: column; min-width: 0; flex: 1; }
        .grid-card-name { font-family: 'Orbitron', sans-serif; font-size: 11px; font-weight: 700; color: hsl(0 0% 92%); letter-spacing: 0.03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .grid-card-ip { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: hsl(215 25% 55%); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .grid-panel-footer { padding: 8px 16px; border-top: 1px solid hsl(215 28% 22%); background: hsl(215 35% 14%); font-size: 11px; color: hsl(215 25% 55%); text-align: center; flex-shrink: 0; }
      `}</style>
    </div>
  );
};

export default TurretLocationMap;
