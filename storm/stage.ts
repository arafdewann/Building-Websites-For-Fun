/** What both 3D scenes need: a canvas that fits its box and only draws while you can see it. */
import { ACESFilmicToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from "https://unpkg.com/three@0.160.0/build/three.module.js";

export type Frame = (seconds: number, step: number) => void;

export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(35, 1, 0.1, 100);
  readonly renderer: WebGLRenderer;
  private last = 0;

  constructor(
    private readonly box: HTMLElement,
    private readonly onFrame: Frame,
    private readonly onFit: (aspect: number) => void = () => {},
  ) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.domElement.setAttribute("aria-hidden", "true");
    box.append(this.renderer.domElement);
  }

  start(): void {
    new ResizeObserver(() => this.fit()).observe(this.box);
    this.fit();
    new IntersectionObserver(([entry]) => {
      this.last = performance.now();
      this.renderer.setAnimationLoop(entry?.isIntersecting ? this.draw : null);
    }).observe(this.box);
  }

  private fit(): void {
    const { clientWidth: width, clientHeight: height } = this.box;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.onFit(this.camera.aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.render(this.scene, this.camera);
  }

  private readonly draw = (now: number): void => {
    // After a pause the gap can be huge. Cap it, so nothing jumps.
    const step = Math.min(Math.max(now - this.last, 0) / 1000, 0.05);
    this.last = now;
    this.onFrame(now / 1000, step);
    this.renderer.render(this.scene, this.camera);
  };
}
