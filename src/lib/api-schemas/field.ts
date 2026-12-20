// Shapes the staff phone app receives. Installed builds depend on them: add fields, never rename or remove one.
import { z } from "zod/v4";

const iso = z.iso.datetime({ offset: true });

export const FieldHold = z.object({ until: iso, by: z.string(), buyer: z.string(), mine: z.boolean() });

export const FieldListing = z.object({
  id: z.uuid(),
  ref: z.string(),
  cemeteryId: z.string(),
  cemetery: z.string(),
  city: z.string(),
  regionCode: z.string(),
  garden: z.string(),
  section: z.string(),
  property: z.string(),
  propertyType: z.string(),
  spaces: z.number().int(),
  // One name per space ("3F", "6 (Lot 55)") when the record names them all; otherwise empty and only a count can be chosen.
  spaceLabels: z.array(z.string()),
  // "Ready now", "7+ days" or "14+ days": how soon the paperwork allows a transfer.
  availability: z.string(),
  perSpace: z.number(),
  allSpaces: z.number().nullable(),
  // Buyer total for 1, 2, … spaces bought together; transfer fee included once.
  totals: z.array(z.number()),
  retailPerSpace: z.number().nullable(),
  transferFee: z.number(),
  savingsPercent: z.number().int().nullable(),
  hold: FieldHold.nullable(),
  photo: z.string().nullable(),
  // Where exactly it lies, as the record words it: section, block, lot and space numbers.
  location: z.string(),
  // True once a buyer has signed for it and payment is awaited: it cannot be held or sold again.
  underAgreement: z.boolean(),
  // The section of the cemetery's drawn map this plot lies in, when the record settles on one; null shows the map unmarked.
  mapSection: z.string().nullable(),
});

// A person the team can ring from the app.
export const FieldContact = z.object({ label: z.string(), name: z.string(), phone: z.string() });

export const FieldPhoto = z.object({ url: z.string(), caption: z.string() });

export const FieldCemetery = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  regionCode: z.string(),
  regionName: z.string(),
  address: z.string(),
  phone: z.string(),
  website: z.string(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  transferFee: z.number().nullable(),
  photos: z.array(FieldPhoto),
  mapUrl: z.string().nullable(),
  streetMapUrl: z.string().nullable(),
  // Our own drawing of the sections, as a file the app draws itself and can light one section on.
  sectionMap: z.object({ url: z.string() }).nullable(),
  listingCount: z.number().int(),
  fromPrice: z.number().nullable(),
});

export const FieldSheet = z.object({
  me: z.object({ name: z.string(), email: z.string(), admin: z.boolean() }),
  contacts: z.array(FieldContact),
  pricesAsOf: z.string(),
  listings: z.array(FieldListing),
  cemeteries: z.array(FieldCemetery),
});

export const FieldAgreement = z.object({
  id: z.uuid(),
  listingId: z.uuid(),
  ref: z.string(),
  cemetery: z.string(),
  garden: z.string(),
  buyerName: z.string(),
  buyerEmail: z.string(),
  spaces: z.number().int(),
  // The property exactly as the agreement words it, including which spaces.
  description: z.string(),
  property: z.number(),
  transferFee: z.number(),
  total: z.number(),
  // draft, sent, viewed, buyer_signed, countersigned, paid or void.
  status: z.string(),
  createdAt: iso,
  signUrl: z.string().nullable(),
  // When the signing link was first issued, when it was last emailed to the buyer, when they signed and when it was paid.
  sentAt: iso.nullable(),
  emailedAt: iso.nullable(),
  signedAt: iso.nullable(),
  paidAt: iso.nullable(),
  // The team member who prepared it, and whether that is the person asking.
  agent: z.string(),
  mine: z.boolean(),
  photo: z.string().nullable(),
});

export const FieldOfficeRequest = z.object({
  id: z.uuid(),
  title: z.string(),
  detail: z.string(),
  done: z.boolean(),
  dueDate: z.string().nullable(),
  createdAt: iso,
});

// One part of an assistant answer. `kind` decides which of the optional fields are set.
export const FieldBlock = z.object({
  // text, plots, cemeteries, hold, released, agreement, outline (an agreement not drafted yet), office, map or
  // guide (numbered steps for doing something in the app, with one button: `action` is its label and `target` where it goes).
  kind: z.string(),
  text: z.string().optional(),
  listingIds: z.array(z.uuid()).optional(),
  cemeteryIds: z.array(z.string()).optional(),
  listingId: z.uuid().optional(),
  agreement: FieldAgreement.optional(),
  request: FieldOfficeRequest.optional(),
  note: z.string().optional(),
  // For an outline: how many spaces, which ones, and the buyer details given so far.
  spaces: z.number().int().optional(),
  spaceLabels: z.array(z.string()).optional(),
  buyerName: z.string().optional(),
  buyerEmail: z.string().optional(),
  steps: z.array(z.string()).optional(),
  action: z.string().optional(),
  // agreement (the form for `listingId`), browse, deals or office.
  target: z.string().optional(),
  // A page on our website to open or pass on (the seller form), and the words for its button.
  url: z.string().optional(),
  urlLabel: z.string().optional(),
});

export const FieldAnswer = z.object({ blocks: z.array(FieldBlock), suggestions: z.array(z.string()) });
