export type ItemType = "lost" | "found";
export type ClaimStatus = "pending" | "approved" | "rejected";
export type ItemStatus = "open" | "matched" | "claimed" | "returned" | "closed";

export type Item = {
  id: string;
  reporter_id: string;
  type: ItemType;
  title: string;
  description: string;
  category: string | null;
  color: string | null;
  location: string | null;
  item_date: string;
  image_url: string | null;
  status: ItemStatus;
  created_at: string;
};

// Explicit column list for reads. `select("*")` also pulls both 1024-dim
// embedding vectors, which are tens of KB per row and are never rendered.
export const ITEM_COLUMNS =
  "id, reporter_id, type, title, description, category, color, location, item_date, image_url, status, created_at";

export type AssistantDraft = {
  type: ItemType;
  title: string;
  description: string;
  category?: string;
  color?: string;
  location?: string;
};

export const ITEM_CATEGORIES = [
  "ID card",
  "Wallet",
  "Phone",
  "Electronics",
  "Bag",
  "Keys",
  "Book",
  "Water bottle",
  "Clothing",
  "Other",
] as const;

export type ClaimAnswer = { question: string; answer: string };

export type Claim = {
  id: string;
  item_id: string;
  claimant_id: string;
  answers: ClaimAnswer[];
  status: ClaimStatus;
  note: string | null;
  created_at: string;
  decided_at: string | null;
};
