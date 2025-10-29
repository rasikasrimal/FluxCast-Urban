declare module 'plotly.js-dist-min' {
  export type Layout = any;
  export type PlotData = any;
  const Plotly: any;
  export default Plotly;
}

declare module 'react-plotly.js' {
  import type { CSSProperties, ComponentType } from 'react';
  import type { Layout, PlotData } from 'plotly.js-dist-min';

  export type PlotParams = {
    data: PlotData[];
    layout?: Partial<Layout>;
    config?: Record<string, unknown>;
    style?: CSSProperties;
    useResizeHandler?: boolean;
  };

  const Plot: ComponentType<PlotParams>;
  export default Plot;
}
