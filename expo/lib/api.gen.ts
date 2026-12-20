// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface AskFieldAssistantInput {
  /**
   * @minItems 1
   * @maxItems 30
   */
  messages: {
    role: "user" | "assistant";
    text: string;
  }[];
  latitude?: number;
  longitude?: number;
}
export interface AskFieldAssistantOutput {
  blocks: {
    kind: string;
    text?: string;
    listingIds?: string[];
    cemeteryIds?: string[];
    listingId?: string;
    agreement?: {
      id: string;
      listingId: string;
      ref: string;
      cemetery: string;
      garden: string;
      buyerName: string;
      buyerEmail: string;
      spaces: number;
      description: string;
      property: number;
      transferFee: number;
      total: number;
      status: string;
      createdAt: string;
      signUrl: string | null;
      sentAt: string | null;
      emailedAt: string | null;
      signedAt: string | null;
      paidAt: string | null;
      agent: string;
      mine: boolean;
      photo: string | null;
    };
    request?: {
      id: string;
      title: string;
      detail: string;
      done: boolean;
      dueDate: string | null;
      createdAt: string;
    };
    note?: string;
    spaces?: number;
    spaceLabels?: string[];
    buyerName?: string;
    buyerEmail?: string;
    steps?: string[];
    action?: string;
    target?: string;
    url?: string;
    urlLabel?: string;
  }[];
  suggestions: string[];
}
/** Ask the team assistant about the price sheet, cemeteries, holds, agreements or the office. */
export function askFieldAssistant(input: AskFieldAssistantInput): Promise<AskFieldAssistantOutput> {
  return api.post<AskFieldAssistantOutput>(`/api/public/field/assistant`, input);
}

export interface AskFieldOfficeInput {
  title: string;
  detail?: string;
  dueDate?: string;
}
export interface AskFieldOfficeOutput {
  id: string;
  title: string;
  detail: string;
  done: boolean;
  dueDate: string | null;
  createdAt: string;
}
/** Send a request to the office task list. */
export function askFieldOffice(input: AskFieldOfficeInput): Promise<AskFieldOfficeOutput> {
  return api.post<AskFieldOfficeOutput>(`/api/public/field/office`, input);
}

export interface CancelFieldAgreementInput {
  id: string;
}
export interface CancelFieldAgreementOutput {
  id: string;
  cancelled: boolean;
}
/** Cancel an agreement the buyer has not signed. A plot has one agreement at a time, so this comes before writing a new one. */
export function cancelFieldAgreement(input: CancelFieldAgreementInput): Promise<CancelFieldAgreementOutput> {
  return api.delete<CancelFieldAgreementOutput>(`/api/public/field/agreements` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface DraftFieldAgreementInput {
  listingId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  spaces?: number;
  /**
   * @maxItems 50
   */
  spaceLabels?: string[];
}
export interface DraftFieldAgreementOutput {
  id: string;
  listingId: string;
  ref: string;
  cemetery: string;
  garden: string;
  buyerName: string;
  buyerEmail: string;
  spaces: number;
  description: string;
  property: number;
  transferFee: number;
  total: number;
  status: string;
  createdAt: string;
  signUrl: string | null;
  sentAt: string | null;
  emailedAt: string | null;
  signedAt: string | null;
  paidAt: string | null;
  agent: string;
  mine: boolean;
  photo: string | null;
}
/** Draft the standard purchase agreement for a plot on the sheet. Nothing is sent to the buyer. */
export function draftFieldAgreement(input: DraftFieldAgreementInput): Promise<DraftFieldAgreementOutput> {
  return api.post<DraftFieldAgreementOutput>(`/api/public/field/agreements`, input);
}

export interface FieldTestLoginOutput {
  accessToken: string;
  refreshToken: string;
}
/** Preview-only test sign-in for the unpublished phone app; never answers on the published site. */
export function fieldTestLogin(): Promise<FieldTestLoginOutput> {
  return api.post<FieldTestLoginOutput>(`/api/public/field/test-login`);
}

export interface GetFieldDealsOutput {
  agreements: {
    id: string;
    listingId: string;
    ref: string;
    cemetery: string;
    garden: string;
    buyerName: string;
    buyerEmail: string;
    spaces: number;
    description: string;
    property: number;
    transferFee: number;
    total: number;
    status: string;
    createdAt: string;
    signUrl: string | null;
    sentAt: string | null;
    emailedAt: string | null;
    signedAt: string | null;
    paidAt: string | null;
    agent: string;
    mine: boolean;
    photo: string | null;
  }[];
  requests: {
    id: string;
    title: string;
    detail: string;
    done: boolean;
    dueDate: string | null;
    createdAt: string;
  }[];
}
/** The team member's own purchase agreements and requests to the office. */
export function getFieldDeals(): Promise<GetFieldDealsOutput> {
  return api.get<GetFieldDealsOutput>(`/api/public/field/deals`);
}

export interface GetFieldSheetOutput {
  me: {
    name: string;
    email: string;
    admin: boolean;
  };
  contacts: {
    label: string;
    name: string;
    phone: string;
  }[];
  pricesAsOf: string;
  listings: {
    id: string;
    ref: string;
    cemeteryId: string;
    cemetery: string;
    city: string;
    regionCode: string;
    garden: string;
    section: string;
    property: string;
    propertyType: string;
    spaces: number;
    spaceLabels: string[];
    availability: string;
    perSpace: number;
    allSpaces: number | null;
    totals: number[];
    retailPerSpace: number | null;
    transferFee: number;
    savingsPercent: number | null;
    hold: {
      until: string;
      by: string;
      buyer: string;
      mine: boolean;
    } | null;
    photo: string | null;
    location: string;
    underAgreement: boolean;
    mapSection: string | null;
  }[];
  cemeteries: {
    id: string;
    name: string;
    city: string;
    regionCode: string;
    regionName: string;
    address: string;
    phone: string;
    website: string;
    latitude: number | null;
    longitude: number | null;
    transferFee: number | null;
    photos: {
      url: string;
      caption: string;
    }[];
    mapUrl: string | null;
    streetMapUrl: string | null;
    sectionMap: {
      url: string;
    } | null;
    listingCount: number;
    fromPrice: number | null;
  }[];
}
/** Today's price sheet and the cemetery directory, for a signed-in team member. */
export function getFieldSheet(): Promise<GetFieldSheetOutput> {
  return api.get<GetFieldSheetOutput>(`/api/public/field/sheet`);
}

export interface IssueFieldAgreementInput {
  id: string;
  email: boolean;
}
export interface IssueFieldAgreementOutput {
  id: string;
  listingId: string;
  ref: string;
  cemetery: string;
  garden: string;
  buyerName: string;
  buyerEmail: string;
  spaces: number;
  description: string;
  property: number;
  transferFee: number;
  total: number;
  status: string;
  createdAt: string;
  signUrl: string | null;
  sentAt: string | null;
  emailedAt: string | null;
  signedAt: string | null;
  paidAt: string | null;
  agent: string;
  mine: boolean;
  photo: string | null;
}
/** Open an agreement for signing: email it to the buyer, or only issue the signing link for signing on this phone. */
export function issueFieldAgreement(input: IssueFieldAgreementInput): Promise<IssueFieldAgreementOutput> {
  return api.put<IssueFieldAgreementOutput>(`/api/public/field/agreements`, input);
}

export interface PlaceFieldHoldInput {
  listingId: string;
  days: number;
  buyerName?: string;
  showing?: string;
}
export interface PlaceFieldHoldOutput {
  until: string;
}
/** Hold a plot for up to three days, optionally asking the office to arrange a showing. */
export function placeFieldHold(input: PlaceFieldHoldInput): Promise<PlaceFieldHoldOutput> {
  return api.post<PlaceFieldHoldOutput>(`/api/public/field/hold`, input);
}

export interface ReleaseFieldHoldInput {
  listingId: string;
}
export interface ReleaseFieldHoldOutput {
  released: boolean;
}
export function releaseFieldHold(input: ReleaseFieldHoldInput): Promise<ReleaseFieldHoldOutput> {
  return api.delete<ReleaseFieldHoldOutput>(`/api/public/field/hold` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}
