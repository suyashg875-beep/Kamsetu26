import {
  MapContainer,
  TileLayer,
  CircleMarker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { useEffect, useState } from "react";
import type { LatLngExpression } from "leaflet";

import { useLanguage } from "@/routes/__root";

export type PickedLocation = {
  latitude: number;
  longitude: number;
  googleMapsUrl: string;
};

type LocationPickerProps = {
  initialLocation?: PickedLocation | null;
  onLocationSelect: (location: PickedLocation) => void;
};

const DHULE_CENTER: LatLngExpression = [
  20.9042,
  74.7749,
];

function MapClickHandler({
  onLocationSelect,
}: {
  onLocationSelect: (
    location: PickedLocation,
  ) => void;
}) {
  useMapEvents({
    click(event) {
      const latitude = event.latlng.lat;
      const longitude = event.latlng.lng;

      const googleMapsUrl =
        `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;

      onLocationSelect({
        latitude,
        longitude,
        googleMapsUrl,
      });
    },
  });

  return null;
}

function MapCenterUpdater({
  location,
}: {
  location: PickedLocation | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!location) {
      return;
    }

    map.flyTo(
      [location.latitude, location.longitude],
      17,
      {
        duration: 0.8,
      },
    );
  }, [location, map]);

  return null;
}

export default function LocationPicker({
  initialLocation = null,
  onLocationSelect,
}: LocationPickerProps) {
  const { language } = useLanguage();
  const isMarathi = language === "mr";

  const [selectedLocation, setSelectedLocation] =
    useState<PickedLocation | null>(
      initialLocation ?? null,
    );

  const [searchText, setSearchText] =
    useState("");

  const [searching, setSearching] =
    useState(false);

  const [searchError, setSearchError] =
    useState<string | null>(null);

  const [mapCenter, setMapCenter] =
    useState<LatLngExpression>(
      initialLocation
        ? [
            initialLocation.latitude,
            initialLocation.longitude,
          ]
        : DHULE_CENTER,
    );

  const text = {
    searchPlaceholder: isMarathi
      ? "पत्ता किंवा ठिकाण शोधा"
      : "Search address or place",

    search: isMarathi
      ? "शोधा"
      : "Search",

    searching: isMarathi
      ? "शोधत आहे…"
      : "Searching…",

    currentLocation: isMarathi
      ? "📍 माझे सध्याचे स्थान वापरा"
      : "📍 Use my current location",

    selectLocation: isMarathi
      ? "📍 सेवेचे अचूक स्थान निवडा"
      : "📍 Select exact service location",

    instruction: isMarathi
      ? "वरील पत्त्याचा शोध घ्या किंवा अचूक स्थान निवडण्यासाठी नकाशावर थेट टॅप करा."
      : "Search for the address above or tap directly on the map to select the exact location.",

    locationSelected: isMarathi
      ? "स्थान निवडले ✓"
      : "Location selected ✓",

    latitude: isMarathi
      ? "अक्षांश"
      : "Latitude",

    longitude: isMarathi
      ? "रेखांश"
      : "Longitude",

    checkGoogleMaps: isMarathi
      ? "Google Maps मध्ये स्थान तपासा →"
      : "Check location in Google Maps →",

    browserLocationError: isMarathi
      ? "या ब्राउझरमध्ये स्थान सुविधा उपलब्ध नाही."
      : "Location is not supported by this browser.",

    permissionDenied: isMarathi
      ? "स्थानाची परवानगी नाकारली गेली. कृपया स्थानाची परवानगी द्या."
      : "Location permission was denied. Please allow location access.",

    currentLocationError: isMarathi
      ? "तुमचे सध्याचे स्थान मिळवता आले नाही."
      : "Unable to get your current location.",

    enterAddress: isMarathi
      ? "कृपया पत्ता किंवा ठिकाण प्रविष्ट करा."
      : "Please enter an address or place.",

    searchLocationError: isMarathi
      ? "स्थान शोधता आले नाही."
      : "Unable to search the location.",

    locationNotFound: isMarathi
      ? "स्थान सापडले नाही. अधिक पूर्ण पत्ता वापरून पहा."
      : "Location not found. Try a more complete address.",

    invalidLocation: isMarathi
      ? "अवैध स्थान मिळाले."
      : "Invalid location received.",

    searchAgain: isMarathi
      ? "हे स्थान शोधता आले नाही. कृपया पुन्हा प्रयत्न करा."
      : "Unable to search this location. Please try again.",
  };

  function handleLocationSelect(
    location: PickedLocation,
  ) {
    setSelectedLocation(location);

    setMapCenter([
      location.latitude,
      location.longitude,
    ]);

    onLocationSelect(location);
  }

  function handleUseCurrentLocation() {
    setSearchError(null);

    if (!navigator.geolocation) {
      setSearchError(
        text.browserLocationError,
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        handleLocationSelect({
          latitude:
            position.coords.latitude,

          longitude:
            position.coords.longitude,

          googleMapsUrl:
            `https://www.google.com/maps/search/?api=1&query=${position.coords.latitude},${position.coords.longitude}`,
        });
      },

      (error) => {
        if (
          error.code ===
          error.PERMISSION_DENIED
        ) {
          setSearchError(
            text.permissionDenied,
          );
        } else {
          setSearchError(
            text.currentLocationError,
          );
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  }

  async function handleSearch() {
    const query = searchText.trim();

    if (!query) {
      setSearchError(
        text.enterAddress,
      );
      return;
    }

    setSearching(true);
    setSearchError(null);

    try {
      const searchQuery =
        `${query}, Dhule, Maharashtra, India`;

      const url =
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&q=${encodeURIComponent(
          searchQuery,
        )}`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          text.searchLocationError,
        );
      }

      const results: Array<{
        lat: string;
        lon: string;
        display_name: string;
      }> = await response.json();

      if (results.length === 0) {
        setSearchError(
          text.locationNotFound,
        );
        return;
      }

      const firstResult = results[0];

      if (!firstResult) {
        setSearchError(
          text.locationNotFound,
        );
        return;
      }

      const latitude = Number(
        firstResult.lat,
      );

      const longitude = Number(
        firstResult.lon,
      );

      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        throw new Error(
          text.invalidLocation,
        );
      }

      handleLocationSelect({
        latitude,
        longitude,
        googleMapsUrl:
          `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
      });

      setSearchText(
        firstResult.display_name,
      );
    } catch (error) {
      console.error(
        "Location search error:",
        error,
      );

      setSearchError(
        text.searchAgain,
      );
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* SEARCH */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchText}
            onChange={(event) =>
              setSearchText(
                event.target.value,
              )
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void handleSearch();
              }
            }}
            placeholder={
              text.searchPlaceholder
            }
            className="min-h-12 flex-1 rounded-2xl bg-card/80 px-4 text-[15px] text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
          />

          <button
            type="button"
            onClick={() => {
              void handleSearch();
            }}
            disabled={searching}
            className="min-h-12 rounded-2xl bg-terra px-5 text-sm font-semibold text-cream disabled:opacity-60"
          >
            {searching
              ? text.searching
              : text.search}
          </button>
        </div>

        <button
          type="button"
          onClick={
            handleUseCurrentLocation
          }
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-cream"
        >
          {text.currentLocation}
        </button>
      </div>

      {/* MAP */}
      <div className="overflow-hidden rounded-[20px] ring-1 ring-border">
        <MapContainer
          center={mapCenter}
          zoom={14}
          scrollWheelZoom
          className="h-[360px] w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickHandler
            onLocationSelect={
              handleLocationSelect
            }
          />

          <MapCenterUpdater
            location={selectedLocation}
          />

          {selectedLocation ? (
            <CircleMarker
              center={[
                selectedLocation.latitude,
                selectedLocation.longitude,
              ]}
              radius={10}
              pathOptions={{
                color: "#b85c38",
                fillColor: "#b85c38",
                fillOpacity: 0.9,
                weight: 3,
              }}
            />
          ) : null}
        </MapContainer>
      </div>

      {/* INSTRUCTION */}
      <div className="rounded-2xl bg-terra/10 p-4">
        <p className="text-sm font-semibold text-ink">
          {text.selectLocation}
        </p>

        <p className="mt-1 text-xs leading-5 text-ink-soft">
          {text.instruction}
        </p>
      </div>

      {/* ERROR */}
      {searchError ? (
        <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-700">
          {searchError}
        </p>
      ) : null}

      {/* SELECTED LOCATION */}
      {selectedLocation ? (
        <div className="rounded-2xl bg-cream/70 p-4 ring-1 ring-border">
          <p className="font-semibold text-ink">
            {text.locationSelected}
          </p>

          <p className="mt-1 text-xs leading-5 text-ink-soft">
            {text.latitude}:{" "}
            {selectedLocation.latitude.toFixed(
              6,
            )}
            <br />
            {text.longitude}:{" "}
            {selectedLocation.longitude.toFixed(
              6,
            )}
          </p>

          <a
            href={
              selectedLocation.googleMapsUrl
            }
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex text-sm font-semibold text-terra underline"
          >
            {text.checkGoogleMaps}
          </a>
        </div>
      ) : null}
    </div>
  );
}