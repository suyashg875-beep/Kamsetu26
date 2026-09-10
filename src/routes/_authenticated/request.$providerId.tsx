import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";

import {
  BackLink,
  Screen,
  SectionHeading,
} from "@/components/kamsetu/Screen";
import {
  FormMessage,
  NoticeBlock,
} from "@/components/kamsetu/StateBlocks";
import { useAuth } from "@/lib/kamsetu/auth";
import { describeError } from "@/lib/kamsetu/backend";
import { findCategory, findProblem } from "@/lib/kamsetu/catalog";
import LocationPicker, {
  type PickedLocation,
} from "@/lib/kamsetu/LocationPicker";
import { createServiceRequest } from "@/lib/kamsetu/queries";
import type { PaymentMethod } from "@/lib/kamsetu/types";
import { useLanguage } from "@/routes/__root";

type RequestSearch = {
  category: string;
  problem: string;
};

type BookingFor = "self" | "other";

export const Route = createFileRoute(
  "/_authenticated/request/$providerId",
)({
  validateSearch: (
    search: Record<string, unknown>,
  ): RequestSearch => ({
    category:
      typeof search["category"] === "string"
        ? search["category"]
        : "",
    problem:
      typeof search["problem"] === "string"
        ? search["problem"]
        : "",
  }),

  head: () => ({
    meta: [
      {
        title: "Request a service — KamSetu Dhule",
      },
      {
        name: "description",
        content:
          "Choose a service date, time, location and send your service request to the provider.",
      },
      {
        property: "og:title",
        content: "Request a service — KamSetu",
      },
      {
        property: "og:description",
        content:
          "Choose your service date, time and location, then send the request.",
      },
    ],
  }),

  component: RequestPage,

  errorComponent: () => (
    <Screen>
      <NoticeBlock
        title="Couldn't open this request"
        body="Please go back and try again."
      />
      <BackLink
        to="/dashboard"
        label="Back to services"
      />
    </Screen>
  ),
});

function RequestPage() {
  const { providerId } = Route.useParams();
  const { category, problem } = Route.useSearch();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { language } = useLanguage();

  const categoryRow = findCategory(category);
  const problemRow = findProblem(category, problem);

  const isMarathi = language === "mr";

  const categoryTranslations: Record<string, string> = {
    plumbing: "प्लंबिंग",
    "ac-repairing": "AC दुरुस्ती",
    "fan-repairing": "पंखा दुरुस्ती",
    "electricity-issue": "विद्युत समस्या",
    "cooler-repairing": "कूलर दुरुस्ती",
  };

  const problemTranslations: Record<string, string> = {
    "tap-leakage": "नळ गळती",
    "pipe-cleaning": "पाईप साफसफाई",
    "pipe-leakage": "पाईप गळती",
    "toilet-issue": "टॉयलेट समस्या",
    "drainage-cleaning": "ड्रेनेज साफसफाई",
    "sewage-problem": "सांडपाणी समस्या",

    "ac-not-cooling": "AC थंड करत नाही",
    "ac-gas-refill": "AC गॅस भरणे",
    "ac-water-leakage": "AC मधून पाणी गळणे",
    "ac-noise": "AC मधून आवाज येणे",

    "fan-not-working": "पंखा चालत नाही",
    "fan-slow": "पंखा हळू चालतो",
    "fan-noise": "पंख्यातून आवाज येतो",
    "fan-repair": "पंखा दुरुस्ती",

    "power-cut": "वीज समस्या",
    "switch-repair": "स्विच दुरुस्ती",
    "wiring-issue": "वायरिंग समस्या",
    "short-circuit": "शॉर्ट सर्किट",

    "cooler-not-cooling": "कूलर थंड करत नाही",
    "cooler-pump": "कूलर पंप समस्या",
    "cooler-water-leakage": "कूलरमधून पाणी गळणे",
    "cooler-repair": "कूलर दुरुस्ती",
  };

  const categoryName = isMarathi
    ? categoryTranslations[category] ?? categoryRow?.name ?? "सेवा"
    : categoryRow?.name ?? "Service";

  const problemName = isMarathi
    ? problemTranslations[problem] ?? problemRow?.name
    : problemRow?.name;

  const text = {
    requestService: isMarathi
      ? "सेवा मागवा"
      : "Request service",

    whenCome: isMarathi
      ? "ते कधी यावेत?"
      : "When should they come?",

    serviceDate: isMarathi
      ? "सेवेची तारीख"
      : "Service date",

    serviceTime: isMarathi
      ? "सेवेची वेळ"
      : "Service time",

    whereCome: isMarathi
      ? "ते कुठे यावेत?"
      : "Where should they come?",

    customerDetails: isMarathi
      ? "ग्राहकाची माहिती"
      : "Customer details",

    fullName: isMarathi
      ? "पूर्ण नाव"
      : "Full name",

    yourFullName: isMarathi
      ? "तुमचे पूर्ण नाव"
      : "Your full name",

    mobileNumber: isMarathi
      ? "मोबाईल नंबर"
      : "Mobile number",

    mobilePlaceholder: isMarathi
      ? "10 अंकी मोबाईल नंबर"
      : "10-digit mobile number",

    serviceAddress: isMarathi
      ? "सेवेचा पत्ता"
      : "Service address",

    addressPlaceholder: isMarathi
      ? "घर / रस्ता / लँडमार्क, धुळे"
      : "House / street / landmark, Dhule",

    gettingLocation: isMarathi
      ? "लोकेशन मिळवत आहे…"
      : "Getting location…",

    currentLocationSelected: isMarathi
      ? "सध्याचे लोकेशन निवडले ✓"
      : "Current location selected ✓",

    useCurrentLocation: isMarathi
      ? "सध्याचे लोकेशन वापरा"
      : "Use current location",

    serviceLocationSelected: isMarathi
      ? "सेवेचे लोकेशन निवडले ✓"
      : "Service location selected ✓",

    latitude: isMarathi
      ? "अक्षांश"
      : "Latitude",

    longitude: isMarathi
      ? "रेखांश"
      : "Longitude",

    openGoogleMaps: isMarathi
      ? "Google Maps मध्ये लोकेशन उघडा →"
      : "Open location in Google Maps →",

    notesOptional: isMarathi
      ? "नोट्स (ऐच्छिक)"
      : "Notes (optional)",

    notesPlaceholder: isMarathi
      ? "प्रदात्याला कोणती माहिती माहित असावी"
      : "Anything the provider should know",

    whoServiceFor: isMarathi
      ? "ही सेवा कोणासाठी आहे?"
      : "Who is this service for?",

    myself: isMarathi
      ? "स्वतःसाठी"
      : "Myself",

    serviceForMe: isMarathi
      ? "सेवा माझ्यासाठी आहे"
      : "Service is for me",

    someoneElse: isMarathi
      ? "दुसऱ्या व्यक्तीसाठी"
      : "Someone else",

    bookForAnother: isMarathi
      ? "दुसऱ्या व्यक्तीसाठी ही सेवा बुक करा"
      : "Book this service for another person",

    completeAddress: isMarathi
      ? "पूर्ण पत्ता"
      : "Complete address",

    personFullName: isMarathi
      ? "व्यक्तीचे पूर्ण नाव"
      : "Person's full name",

    addressAreaPlaceholder: isMarathi
      ? "घर / रस्ता / परिसर / धुळे"
      : "House / street / area / Dhule",

    landmarkOptional: isMarathi
      ? "लँडमार्क (ऐच्छिक)"
      : "Landmark (optional)",

    landmarkPlaceholder: isMarathi
      ? "शाळा, मंदिर, दुकानाजवळ..."
      : "Near school, temple, shop...",

    exactLocation: isMarathi
      ? "अचूक सेवेचे लोकेशन"
      : "Exact service location",

    mapInstruction: isMarathi
      ? "पत्ता शोधा किंवा अचूक लोकेशन निवडण्यासाठी नकाशावर टॅप करा."
      : "Search the address or tap the map to select the exact location.",

    additionalNotes: isMarathi
      ? "अतिरिक्त नोट्स (ऐच्छिक)"
      : "Additional notes (optional)",

    specialInstruction: isMarathi
      ? "कोणतीही विशेष सूचना"
      : "Any special instruction",

    paymentMethod: isMarathi
      ? "पेमेंट पद्धत"
      : "Payment method",

    cashOnVisit: isMarathi
      ? "सेवेच्या वेळी रोख पेमेंट"
      : "Cash on visit",

    payProvider: isMarathi
      ? "सेवा पूर्ण झाल्यानंतर प्रदात्याला थेट पैसे द्या"
      : "Pay the provider directly after the service",

    sending: isMarathi
      ? "पाठवत आहे…"
      : "Sending…",

    sendRequest: isMarathi
      ? "सेवा विनंती पाठवा"
      : "Send request",

    backToProvider: isMarathi
      ? "प्रदात्याकडे परत जा"
      : "Back to provider",
  };

  const [busy, setBusy] = useState(false);
  const [error, setError] =
    useState<string | null>(null);

  const [bookingFor, setBookingFor] =
    useState<BookingFor>("self");

  const [locationLoading, setLocationLoading] =
    useState(false);

  const [selectedLocation, setSelectedLocation] =
    useState<PickedLocation | null>(null);

  const [preferredDate, setPreferredDate] =
    useState("");

  const [preferredTime, setPreferredTime] =
    useState("");

  const minimumDate = useMemo(() => {
    const now = new Date();

    const year = now.getFullYear();

    const month = String(
      now.getMonth() + 1,
    ).padStart(2, "0");

    const day = String(
      now.getDate(),
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }, []);

  const minimumDateTime = useMemo(() => {
    const now = new Date();

    const hours = String(
      now.getHours(),
    ).padStart(2, "0");

    const minutes = String(
      now.getMinutes(),
    ).padStart(2, "0");

    return {
      date: `${now.getFullYear()}-${String(
        now.getMonth() + 1,
      ).padStart(2, "0")}-${String(
        now.getDate(),
      ).padStart(2, "0")}`,

      time: `${hours}:${minutes}`,
    };
  }, []);

  function handleUseCurrentLocation() {
    setError(null);

    if (!navigator.geolocation) {
      setError(
        isMarathi
          ? "या ब्राउझरमध्ये लोकेशन सपोर्ट नाही."
          : "Location is not supported by this browser.",
      );
      return;
    }

    setLocationLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude =
          position.coords.latitude;

        const longitude =
          position.coords.longitude;

        const googleMapsUrl =
          `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;

        setSelectedLocation({
          latitude,
          longitude,
          googleMapsUrl,
        });

        setLocationLoading(false);
      },

      (locationError) => {
        setLocationLoading(false);

        if (
          locationError.code ===
          locationError.PERMISSION_DENIED
        ) {
          setError(
            isMarathi
              ? "लोकेशन परवानगी नाकारली गेली. कृपया लोकेशन अॅक्सेसला परवानगी द्या आणि पुन्हा प्रयत्न करा."
              : "Location permission was denied. Please allow location access and try again.",
          );
        } else {
          setError(
            isMarathi
              ? "तुमचे सध्याचे लोकेशन मिळवता आले नाही. कृपया पुन्हा प्रयत्न करा."
              : "Unable to get your current location. Please try again.",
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

  function validateDateTime() {
    if (!preferredDate) {
      return isMarathi
        ? "कृपया सेवेची तारीख निवडा."
        : "Please select a service date.";
    }

    if (!preferredTime) {
      return isMarathi
        ? "कृपया सेवेची वेळ निवडा."
        : "Please select a service time.";
    }

    if (preferredDate < minimumDate) {
      return isMarathi
        ? "कृपया भविष्यातील योग्य तारीख निवडा."
        : "Please select a valid future date.";
    }

    if (preferredDate === minimumDate) {
      if (
        preferredTime <
        minimumDateTime.time
      ) {
        return isMarathi
          ? "कृपया भविष्यातील वेळ निवडा."
          : "Please select a future time.";
      }
    }

    return null;
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError(null);

    const dateTimeError =
      validateDateTime();

    if (dateTimeError) {
      setError(dateTimeError);
      return;
    }

    const form = new FormData(
      event.currentTarget,
    );

    const customerName = String(
      form.get("customerName") ?? "",
    ).trim();

    const customerPhone = String(
      form.get("customerPhone") ?? "",
    ).trim();

    const address = String(
      form.get("address") ?? "",
    ).trim();

    const notes = String(
      form.get("notes") ?? "",
    ).trim();

    const otherPersonName = String(
      form.get("otherPersonName") ?? "",
    ).trim();

    const otherPersonPhone = String(
      form.get("otherPersonPhone") ?? "",
    ).trim();

    const otherPersonAddress = String(
      form.get("otherPersonAddress") ?? "",
    ).trim();

    const otherPersonLandmark = String(
      form.get("otherPersonLandmark") ?? "",
    ).trim();

    const otherPersonNotes = String(
      form.get("otherPersonNotes") ?? "",
    ).trim();

    if (
      bookingFor === "self" &&
      !customerName
    ) {
      setError(
        isMarathi
          ? "कृपया तुमचे पूर्ण नाव टाका."
          : "Please enter your full name.",
      );
      return;
    }

    if (
      bookingFor === "self" &&
      !/^[0-9]{10}$/.test(
        customerPhone,
      )
    ) {
      setError(
        isMarathi
          ? "कृपया योग्य 10 अंकी मोबाईल नंबर टाका."
          : "Please enter a valid 10-digit mobile number.",
      );
      return;
    }

    if (
      bookingFor === "self" &&
      !address
    ) {
      setError(
        isMarathi
          ? "कृपया तुमचा सेवेचा पत्ता टाका."
          : "Please enter your service address.",
      );
      return;
    }

    if (
      bookingFor === "other" &&
      !otherPersonName
    ) {
      setError(
        isMarathi
          ? "कृपया त्या व्यक्तीचे पूर्ण नाव टाका."
          : "Please enter the person's full name.",
      );
      return;
    }

    if (
      bookingFor === "other" &&
      !/^[0-9]{10}$/.test(
        otherPersonPhone,
      )
    ) {
      setError(
        isMarathi
          ? "कृपया योग्य 10 अंकी मोबाईल नंबर टाका."
          : "Please enter a valid 10-digit mobile number.",
      );
      return;
    }

    if (
      bookingFor === "other" &&
      !otherPersonAddress
    ) {
      setError(
        isMarathi
          ? "कृपया त्या व्यक्तीचा पूर्ण पत्ता टाका."
          : "Please enter the person's complete address.",
      );
      return;
    }

    if (!selectedLocation) {
      setError(
        bookingFor === "other"
          ? isMarathi
            ? "कृपया नकाशावर त्या व्यक्तीचे अचूक सेवेचे लोकेशन निवडा."
            : "Please select the person's exact service location on the map."
          : isMarathi
            ? "कृपया तुमचे सध्याचे लोकेशन निवडा."
            : "Please select your current location.",
      );
      return;
    }

    setBusy(true);

    const bookingForPayload:
      | "self"
      | "someone_else" =
      bookingFor === "other"
        ? "someone_else"
        : "self";

    try {
      const requestPayload = {
        providerId,
        categorySlug: category,
        problemSlug: problem,

        customerName,
        customerPhone,

        address:
          bookingFor === "other"
            ? otherPersonAddress
            : address,

        paymentMethod:
          "cash" as PaymentMethod,

        notes:
          bookingFor === "other"
            ? [notes, otherPersonNotes]
                .filter(Boolean)
                .join(" | ")
            : notes,

        preferredDate,
        preferredTime,

        latitude:
          selectedLocation.latitude,

        longitude:
          selectedLocation.longitude,

        googleMapsUrl:
          selectedLocation.googleMapsUrl,

        bookingFor: bookingForPayload,

        otherPersonName:
          bookingFor === "other"
            ? otherPersonName
            : null,

        otherPersonPhone:
          bookingFor === "other"
            ? otherPersonPhone
            : null,

        otherPersonAddress:
          bookingFor === "other"
            ? otherPersonAddress
            : null,

        otherPersonLandmark:
          bookingFor === "other"
            ? otherPersonLandmark
            : null,

        otherPersonNotes:
          bookingFor === "other"
            ? otherPersonNotes
            : null,
      };

      await createServiceRequest(
        requestPayload,
      );

      await navigate({
        to: "/dashboard",
      });
    } catch (caught) {
      setError(
        describeError(caught),
      );
      setBusy(false);
    }
  }

  return (
    <Screen>
      <section className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terra">
          {categoryName}
        </p>

        <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          {text.requestService}
        </h1>

        {problemName ? (
          <p className="mt-2 text-[15px] text-ink-soft">
            {problemName}
          </p>
        ) : null}
      </section>

      <form
        onSubmit={handleSubmit}
        className="mt-8"
      >
        {/* DATE & TIME */}
        <SectionHeading
          title={text.whenCome}
        />

        <div className="panel mt-4 space-y-4 rounded-[20px] p-5">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
              {text.serviceDate}
            </span>

            <input
              type="date"
              name="preferredDate"
              required
              min={minimumDate}
              value={preferredDate}
              onChange={(event) =>
                setPreferredDate(
                  event.target.value,
                )
              }
              className="mt-1 min-h-12 w-full rounded-2xl bg-card/80 px-4 text-[15px] text-ink outline-none ring-1 ring-border focus:ring-2 focus:ring-terra"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
              {text.serviceTime}
            </span>

            <input
              type="time"
              name="preferredTime"
              required
              value={preferredTime}
              onChange={(event) =>
                setPreferredTime(
                  event.target.value,
                )
              }
              className="mt-1 min-h-12 w-full rounded-2xl bg-card/80 px-4 text-[15px] text-ink outline-none ring-1 ring-border focus:ring-2 focus:ring-terra"
            />
          </label>
        </div>

        {/* LOCATION */}
        <div className="mt-8">
          <SectionHeading
            title={text.whereCome}
          />

          <div className="panel mt-4 space-y-4 rounded-[20px] p-5">
            {/* CUSTOMER DETAILS - SELF */}
            {bookingFor === "self" ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-cream/70 p-4 ring-1 ring-border">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                    {text.customerDetails}
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-ink-soft">
                        {text.fullName}
                      </span>

                      <input
                        type="text"
                        name="customerName"
                        defaultValue={
                          profile?.fullName ?? ""
                        }
                        placeholder={
                          text.yourFullName
                        }
                        autoComplete="name"
                        className="mt-1 min-h-12 w-full rounded-2xl bg-card/80 px-4 text-[15px] font-medium text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-ink-soft">
                        {text.mobileNumber}
                      </span>

                      <input
                        type="tel"
                        name="customerPhone"
                        defaultValue={
                          profile?.mobile ?? ""
                        }
                        placeholder={
                          text.mobilePlaceholder
                        }
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        autoComplete="tel"
                        className="mt-1 min-h-12 w-full rounded-2xl bg-card/80 px-4 text-[15px] font-medium text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
                      />
                    </label>
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                    {text.serviceAddress}
                  </span>

                  <textarea
                    name="address"
                    rows={3}
                    defaultValue={
                      profile?.address ?? ""
                    }
                    placeholder={
                      text.addressPlaceholder
                    }
                    required
                    className="mt-1 w-full rounded-2xl bg-card/80 px-4 py-3 text-[15px] text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
                  />
                </label>

                <button
                  type="button"
                  onClick={
                    handleUseCurrentLocation
                  }
                  disabled={locationLoading}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-cream ring-2 ring-ink/20 transition-transform active:scale-[.97] disabled:opacity-60"
                >
                  <span aria-hidden="true">
                    📍
                  </span>

                  {locationLoading
                    ? text.gettingLocation
                    : selectedLocation
                      ? text.currentLocationSelected
                      : text.useCurrentLocation}
                </button>
              </div>
            ) : null}

            {selectedLocation ? (
              <div className="rounded-2xl bg-cream/70 p-4 text-sm text-ink">
                <p className="font-semibold">
                  {text.serviceLocationSelected}
                </p>

                <p className="mt-1 text-xs text-ink-soft">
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
                  className="mt-3 inline-flex font-semibold text-terra underline"
                >
                  {text.openGoogleMaps}
                </a>
              </div>
            ) : null}

            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                {text.notesOptional}
              </span>

              <input
                name="notes"
                placeholder={
                  text.notesPlaceholder
                }
                className="mt-1 min-h-12 w-full rounded-2xl bg-card/80 px-4 text-[15px] text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
              />
            </label>
          </div>
        </div>

        {/* BOOKING FOR */}
        <div className="mt-8">
          <SectionHeading
            title={text.whoServiceFor}
          />

          <div className="mt-4 space-y-3">
            <button
              type="button"
              onClick={() => {
                setBookingFor("self");
                setSelectedLocation(null);
                setError(null);
              }}
              aria-pressed={
                bookingFor === "self"
              }
              className={`flex min-h-16 w-full items-center gap-3 rounded-[18px] p-4 text-left ${
                bookingFor === "self"
                  ? "bg-ink text-cream ring-2 ring-terra"
                  : "panel text-ink"
              }`}
            >
              <span className="flex-1">
                <span className="block font-display text-base font-bold">
                  {text.myself}
                </span>

                <span
                  className={`block text-xs ${
                    bookingFor === "self"
                      ? "text-cream/70"
                      : "text-ink-soft"
                  }`}
                >
                  {text.serviceForMe}
                </span>
              </span>

              <span aria-hidden="true">
                {bookingFor === "self"
                  ? "✓"
                  : "○"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setBookingFor("other");
                setSelectedLocation(null);
                setError(null);
              }}
              aria-pressed={
                bookingFor === "other"
              }
              className={`flex min-h-16 w-full items-center gap-3 rounded-[18px] p-4 text-left ${
                bookingFor === "other"
                  ? "bg-ink text-cream ring-2 ring-terra"
                  : "panel text-ink"
              }`}
            >
              <span className="flex-1">
                <span className="block font-display text-base font-bold">
                  {text.someoneElse}
                </span>

                <span
                  className={`block text-xs ${
                    bookingFor === "other"
                      ? "text-cream/70"
                      : "text-ink-soft"
                  }`}
                >
                  {text.bookForAnother}
                </span>
              </span>

              <span aria-hidden="true">
                {bookingFor === "other"
                  ? "✓"
                  : "○"}
              </span>
            </button>
          </div>
        </div>

        {/* OTHER PERSON DETAILS */}
        {bookingFor === "other" ? (
          <div className="mt-6">
            <div className="panel space-y-4 rounded-[20px] p-5">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  {text.fullName}
                </span>

                <input
                  name="otherPersonName"
                  required
                  placeholder={
                    text.personFullName
                  }
                  className="mt-1 min-h-12 w-full rounded-2xl bg-card/80 px-4 text-[15px] text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  {text.mobileNumber}
                </span>

                <input
                  name="otherPersonPhone"
                  required
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  placeholder={
                    text.mobilePlaceholder
                  }
                  className="mt-1 min-h-12 w-full rounded-2xl bg-card/80 px-4 text-[15px] text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  {text.completeAddress}
                </span>

                <textarea
                  name="otherPersonAddress"
                  required
                  rows={3}
                  placeholder={
                    text.addressAreaPlaceholder
                  }
                  className="mt-1 w-full rounded-2xl bg-card/80 px-4 py-3 text-[15px] text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  {text.landmarkOptional}
                </span>

                <input
                  name="otherPersonLandmark"
                  placeholder={
                    text.landmarkPlaceholder
                  }
                  className="mt-1 min-h-12 w-full rounded-2xl bg-card/80 px-4 text-[15px] text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
                />
              </label>

              <div className="space-y-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                    {text.exactLocation}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-ink-soft">
                    {text.mapInstruction}
                  </p>
                </div>

                <LocationPicker
                  initialLocation={
                    selectedLocation
                  }
                  onLocationSelect={(
                    location,
                  ) => {
                    setSelectedLocation(
                      location,
                    );
                    setError(null);
                  }}
                />
              </div>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  {text.additionalNotes}
                </span>

                <textarea
                  name="otherPersonNotes"
                  rows={2}
                  placeholder={
                    text.specialInstruction
                  }
                  className="mt-1 w-full rounded-2xl bg-card/80 px-4 py-3 text-[15px] text-ink outline-none ring-1 ring-border placeholder:text-ink-soft/60 focus:ring-2 focus:ring-terra"
                />
              </label>
            </div>
          </div>
        ) : null}

        {/* PAYMENT */}
        <div className="mt-8">
          <SectionHeading
            title={text.paymentMethod}
          />

          <div className="mt-4">
            <div className="flex min-h-16 w-full items-center gap-3 rounded-[18px] bg-ink p-4 text-left text-cream ring-2 ring-terra">
              <span
                aria-hidden="true"
                className="text-xl"
              >
                💵
              </span>

              <span className="flex-1">
                <span className="block font-display text-base font-bold">
                  {text.cashOnVisit}
                </span>

                <span className="block text-xs text-cream/70">
                  {text.payProvider}
                </span>
              </span>

              <span
                aria-hidden="true"
                className="font-bold"
              >
                ✓
              </span>
            </div>
          </div>
        </div>

        {/* SUBMIT */}
        <button
          type="submit"
          disabled={busy}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-terra px-6 text-[15px] font-semibold text-cream ring-2 ring-terra-deep/40 transition-transform active:scale-[.97] disabled:opacity-60"
        >
          {busy
            ? text.sending
            : text.sendRequest}

          <span aria-hidden="true">
            →
          </span>
        </button>

        {error ? (
          <FormMessage
            tone="error"
            message={error}
          />
        ) : null}
      </form>

      <BackLink
        to="/provider/$providerId"
        params={{ providerId }}
        search={{
          category,
          problem,
        }}
        label={text.backToProvider}
      />
    </Screen>
  );
}