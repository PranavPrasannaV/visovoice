
export interface DiagramNode {
  id: number;
  label: string;
  description: string;
}

export interface DiagramLink {
  from: number;
  to: number;
  description: string;
}

export interface AnalysisResult {
  summary: string;
  nodes: DiagramNode[];
  links: DiagramLink[];
  narrationSteps: string[];
}
