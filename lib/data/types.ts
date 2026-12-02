export type Prompt = {
  id: number;
  title: string;
  promptText: string;
  description: string;
  category: string;
  subcategory: string;
  tags: string[];
  recommendedModel: string;
  favorite: boolean;
  source: string;
  notes: string;
  usageCount: number;
  lastUsedAt: string | null;
  isSeed: boolean;
  meta: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type PromptInput = {
  title: string;
  promptText: string;
  description?: string;
  category?: string;
  subcategory?: string;
  tags?: string[];
  recommendedModel?: string;
  favorite?: boolean;
  source?: string;
  notes?: string;
  isSeed?: boolean;
  meta?: Record<string, unknown>;
};

export type SortKey = "relevance" | "updated" | "created" | "title" | "used";

export type ListFilters = {
  q?: string;
  view?: "all" | "favorites" | "recent";
  category?: string;
  model?: string;
  tags?: string[];
  sort?: SortKey;
  limit?: number;
};

export type Facets = {
  total: number;
  favorites: number;
  categories: { name: string; count: number }[];
  models: { name: string; count: number }[];
  tags: { name: string; count: number }[];
};
