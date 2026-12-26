export type SelectionNode = {
  id: string;
  name: string;
  type: string;
  width: number;
  height: number;
  x: number;
  y: number;
  characters?: string;
  fill?: string;
  background?: string;
};

export type SelectionSnapshot = {
  pageName: string;
  editorType: "figma" | "dev" | "preview";
  canMutateCanvas: boolean;
  nodes: SelectionNode[];
  nextFocusIndex: number;
};
