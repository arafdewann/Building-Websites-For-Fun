import { Thunder } from "./thunder.js";
export function setupStorm() {
    const stage = document.querySelector("#storm-stage");
    const call = document.querySelector("#storm-call");
    const sound = document.querySelector("#storm-sound");
    if (!stage || !call || !sound)
        return;
    const thunder = new Thunder();
    let storm;
    call.addEventListener("click", () => storm?.strike());
    sound.addEventListener("click", () => {
        const on = thunder.toggle();
        sound.setAttribute("aria-pressed", String(on));
        sound.textContent = `Thunder sound: ${on ? "on" : "off"}`;
    });
    const load = async () => {
        try {
            const { Storm: Scene } = await import("./scene.js");
            storm = new Scene(stage, (power) => thunder.play(power));
            call.hidden = sound.hidden = false;
        }
        catch {
            const picture = document.createElement("img");
            picture.src = "/storm/still.webp";
            picture.alt = "";
            stage.replaceChildren(picture);
        }
    };
    const watcher = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting))
            return;
        watcher.disconnect();
        void load();
    }, { rootMargin: "700px 0px" });
    watcher.observe(stage);
}
