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
});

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
  listingCount: z.number().int(),
  fromPrice: z.number().nullable(),
});

export const FieldSheet = z.object({
  me: z.object({ name: z.string(), email: z.string() }),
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
  // text, plots, cemeteries, hold, released, agreement, outline (an agreement not drafted yet), office or map.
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
});

export const FieldAnswer = z.object({ blocks: z.array(FieldBlock), suggestions: z.array(z.string()) });
