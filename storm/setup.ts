/*
 * The end of the page: Thor in a storm behind the contact section.
 * The scene loads only when you scroll close to it. Without WebGL a still picture is shown.
 */
import type { Storm } from "./scene.js";
import { Thunder } from "./thunder.js";

export function setupStorm(): void {
  const stage = document.querySelector<HTMLElement>("#storm-stage");
  const call = document.querySelector<HTMLButtonElement>("#storm-call");
  const sound = document.querySelector<HTMLButtonElement>("#storm-sound");
  if (!stage || !call || !sound) return;

  const thunder = new Thunder();
  let storm: Storm | undefined;
  call.addEventListener("click", () => storm?.strike());
  sound.addEventListener("click", () => {
    const on = thunder.toggle();
    sound.setAttribute("aria-pressed", String(on));
    sound.textContent = `Thunder sound: ${on ? "on" : "off"}`;
  });

  const load = async (): Promise<void> => {
    try {
      const { Storm: Scene } = await import("./scene.js");
      storm = new Scene(stage, (power) => thunder.play(power));
      call.hidden = sound.hidden = false;
    } catch {
      const picture = document.createElement("img");
      picture.src = "/storm/still.webp";
      picture.alt = "";
      stage.replaceChildren(picture);
    }
  };
  const watcher = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watcher.disconnect();
      void load();
    },
    { rootMargin: "700px 0px" },
  );
  watcher.observe(stage);
}
