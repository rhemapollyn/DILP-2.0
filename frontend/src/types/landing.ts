export type TrackId = "frontend" | "backend" | "data" | "product" | "cyber";

export type TrackTone = "peach" | "mint" | "blue" | "yellow" | "sky";

export interface Track {
  id: TrackId;
  name: string;
  weeks: number;
  blurb: string;
  /** One-line pitch shown on the track picker (step 2 of the application). */
  summary: string;
  tags: string[];
  tone: TrackTone;
}

export interface PipelineStep {
  number: number;
  label: string;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
}
