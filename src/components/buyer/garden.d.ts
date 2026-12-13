export type Scene = {
  type: string;
  variant: string;
  count: number;
  layout: string;
};
export function mount(
  canvas: HTMLCanvasElement,
  options: Scene,
): {
  update(state: Scene): void;
  reset(): void;
  destroy(): void;
};
