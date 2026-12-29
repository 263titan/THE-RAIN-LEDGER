export type CanonStatus =
  | "idea"
  | "proposed"
  | "draft"
  | "approved"
  | "retired";

export interface CanonRelationship {
  type: string;
  target_id: string;
}

export interface CanonRecord {
  id: string;
  type: string;
  name: string;
  status: CanonStatus;
  source_path: string;
  first_appearance?: string;
  relationships?: readonly CanonRelationship[];
  facts?: Readonly<Record<string, unknown>>;
  reviewed_on?: string;
  notes?: string;
}
