import type { Vec3 } from 'navcat';
import type { Triangles } from './geometry';
import { buildNavData } from './navmesh';

onmessage = ({ data }: MessageEvent<{ triangles: Triangles; start: Vec3 }>) => postMessage(buildNavData(data.triangles, data.start));
