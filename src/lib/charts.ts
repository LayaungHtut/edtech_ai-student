import { init, use } from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, AriaComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
use([BarChart, GridComponent, AriaComponent, SVGRenderer]);
export { init };
