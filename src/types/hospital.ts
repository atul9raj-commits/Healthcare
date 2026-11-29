export interface KharagpurArea {
  id: string;
  name: string;
  shortLabel: string;
  lat: number;
  lng: number;
  description: string;
}

export interface LivePlaceResult {
  id: string;
  name: string;
  formattedAddress: string;
  shortAddress: string;
  location: { latitude: number; longitude: number } | null;
  distanceKm: number | null;
  rating: number | null;
  userRatingCount: number;
  openNow: boolean | null;
  is24Hours: boolean;
  weekdayDescriptions: string[];
  nationalPhoneNumber: string | null;
  internationalPhoneNumber: string | null;
  googleMapsUri: string | null;
  directionsUri: string | null;
  reviewsUri: string | null;
  primaryType: string | null;
  primaryTypeLabel: string | null;
  types: string[];
  businessStatus: string;
  websiteUri?: string | null;
  editorialSummary?: string | null;
  googleReviews?: {
    authorName: string;
    rating: number;
    text: string;
    relativeTime: string;
  }[];
}

export interface GroundedPlaceChunk {
  title: string;
  uri: string;
  placeId: string | null;
  reviewSnippets: {
    text: string;
    author: string | null;
    uri: string;
  }[];
}

export interface MapsGroundingResponse {
  text: string;
  places: GroundedPlaceChunk[];
}

export interface MedicineSubstitute {
  brandName: string;
  manufacturer: string;
  composition: string;
  priceNote: string;
  matchType: 'Exact Salt' | 'Therapeutic Alternative';
}

export interface MedicineLookupResult {
  name: string;
  genericComposition: string;
  therapeuticClass: string;
  dosageForm: string;
  prescriptionRequired: boolean;
  primaryUses: string[];
  keyPrecautions: string[];
  substitutes: MedicineSubstitute[];
}

export interface TopRatedRecommendations {
  hospitals: LivePlaceResult[];
  doctors: LivePlaceResult[];
  pharmacies: LivePlaceResult[];
}

export interface RouteOrigin {
  id: string;
  label: string;
  distanceKm: string;
  etaMinutes: number;
  viaNote: string;
  trafficStatus: 'CLEAR ROAD' | 'LIGHT TRAFFIC' | 'GATE CHECK';
  trafficNote: string;
}

export interface BloodUnit {
  group: string;
  units: number;
  status: 'optimal' | 'moderate' | 'low';
  compatibleWith: string;
}

export interface ScheduleEntry {
  title: string;
  subtitle: string;
  timing: string;
  secondaryTiming?: string;
  highlightBadge?: string;
}

export interface DutyDoctor {
  initial: string;
  name: string;
  specialty: string;
  status: string;
  accent: 'primary' | 'secondary';
}

export interface FacilityReview {
  id: string;
  author: string;
  initial: string;
  avatarVariant: 'primary' | 'secondary' | 'tertiary';
  affiliation: string;
  badgeType: 'verified' | 'home_pin';
  timestamp: string;
  rating: number;
  comment: string;
  visitTag: string;
  visitIcon: string;
  helpfulCount: number;
}

export interface ArchitectureSnapshot {
  id: string;
  title: string;
  caption: string;
  imageUrl?: string;
  alt: string;
  bayCode: string;
  equipment: string[];
}

export interface OpdDepartment {
  id: string;
  name: string;
  doctor: string;
  room: string;
  morningSlots: string[];
  eveningSlots: string[];
}

export interface OpdBooking {
  id: string;
  tokenNumber: string;
  facilityId: string;
  facilityName: string;
  departmentName: string;
  patientName: string;
  campusId: string;
  slot: string;
  dateLabel: string;
  createdAt: string;
}

export interface HospitalFacility {
  id: string;
  shortName: string;
  name: string;
  nodeId: string;
  tierLabel: string;
  rating: number;
  reviewCount: number;
  recommendedPct: number;
  ratingDistribution: { label: string; pct: number; isError?: boolean }[];
  openStatus: string;
  tagline: string;
  address: string;
  landmark: string;
  distanceLabel: string;
  transitLabel: string;
  emergencyPhone: string;
  emergencyPhoneDisplay: string;
  ambulancePhone: string;
  coordinates: { lat: number; lng: number };
  mapsQueryUrl: string;
  mapImageUrl: string;
  categories: ('trauma' | 'opd' | 'bloodbank')[];
  routeOrigins: RouteOrigin[];
  icuStats: {
    freeBeds: number;
    totalSuites: number;
    occupancyPct: number;
    unitName: string;
    subtitle: string;
    standbyNote: string;
  };
  traumaBay: {
    title: string;
    subtitle: string;
    statusLabel: string;
  };
  bloodBank: {
    verifiedAgo: string;
    units: BloodUnit[];
  };
  labInfo: {
    title: string;
    summary: string;
    badge: string;
    tests: { name: string; turnaround: string; availability: string }[];
  };
  pharmacyInfo: {
    title: string;
    summary: string;
    badge: string;
    stockItems: { name: string; category: string; status: string }[];
  };
  snapshots: ArchitectureSnapshot[];
  schedules: ScheduleEntry[];
  shiftWindow: string;
  dutyDoctors: DutyDoctor[];
  ambulanceFleet: {
    title: string;
    composition: string;
  };
  opdDepartments: OpdDepartment[];
  reviews: FacilityReview[];
}

export interface UserProfile {
  uid: string;
  displayName: string;
  phoneNumber: string;
  locality?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  authMethod: 'phone' | 'google';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AmbulanceHelpline {
  id: string;
  number: string;
  dialHref: string;
  title: string;
  coverage: string;
  category: 'ambulance' | 'railway' | 'national';
  notes: string;
}

export interface HospitalEnquiryContact {
  id: string;
  hospitalName: string;
  area: string;
  enquiryNumbers: { label: string; number: string; dialHref: string }[];
  portalUrl?: string;
  address: string;
}

export interface RailwayDepartmentEntry {
  id: string;
  department: string;
  headRole: string;
  services: string;
  opdWindow: string;
  enquiryPhone: string;
  category: 'medicine' | 'surgery' | 'specialty' | 'emergency';
}

