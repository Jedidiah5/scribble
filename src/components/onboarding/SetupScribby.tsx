"use client";

import { useEffect, useRef } from "react";

import { Walker, WALKER_ABOVE, WALKER_BELOW, type Spot } from "@/lib/mascot/walker";
import { tapHaptic } from "@/lib/ui/haptics";

const HEIGHT = WALKER_ABOVE + WALKER_BELOW;
/** Anything he can stand on carries this attribute. */
const SPOTS = "[data-scribby]";

/**
 * Scribby keeps you company through setup. He stands on the box being filled
 * in, follows the typing, and hops on to the next question after an answer.
 * Goes inside the box that holds the questions, which must be `relative`.
 */
export function SetupScribby() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pokeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const poke = pokeRef.current;
    const form = canvas?.parentElement;
    const g = canvas?.getContext("2d");
    if (!canvas || !poke || !form || !g) return;

    const walker = new Walker(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const ruler = document.createElement("canvas").getContext("2d");
    let spot = form.querySelector<HTMLElement>(SPOTS);
    let typedAt = -Infinity;
    let width = 0;

    const sizes = new ResizeObserver(() => {
      width = form.clientWidth;
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(HEIGHT * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${HEIGHT}px`;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
    });
    sizes.observe(form);

    const goTo = (next: HTMLElement) => {
      if (next === spot) return;
      spot = next;
      walker.leap();
    };

    /** How far the typed letters reach, from the left of the box. */
    const lettersEnd = (input: HTMLInputElement): number => {
      if (!ruler || input.type === "date") return input.clientWidth;
      const style = getComputedStyle(input);
      ruler.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const letters = input.value.slice(0, input.selectionStart ?? undefined);
      const padding = parseFloat(style.paddingLeft);
      return Math.min(input.clientWidth - padding, padding + ruler.measureText(letters).width);
    };

    /** Right edge of the words above the box, so he never covers them. */
    const labelEnd = (input: HTMLInputElement): number => {
      const words = document.createRange();
      const label = input.labels?.[0]?.querySelector("span");
      if (!label) return input.getBoundingClientRect().left;
      words.selectNodeContents(label.querySelector("span") ?? label);
      return words.getBoundingClientRect().right;
    };

    const standOn = (element: HTMLElement, now: number): Spot => {
      const home = form.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      const y = box.top - home.top;
      const right = box.right - home.left - Number(element.dataset.scribby || 34);
      if (!(element instanceof HTMLInputElement)) return { x: right, y };
      const letters = box.left - home.left + lettersEnd(element);
      return {
        x: Math.min(right, Math.max(labelEnd(element) - home.left + 26, letters + 30)),
        y,
        typingAt: now - typedAt < 2500 ? letters : undefined,
      };
    };

    const onInput = (event: Event) => {
      const box = event.target;
      if (!(box instanceof HTMLInputElement) || !box.matches(SPOTS)) return;
      typedAt = performance.now();
      walker.busy();
      goTo(box);
    };
    const onClick = (event: MouseEvent) => {
      const choice = (event.target as Element).closest("button");
      if (!choice) return;
      walker.busy();
      // The answer can add a question, so look after the page has drawn it.
      requestAnimationFrame(() => {
        const next = [...form.querySelectorAll<HTMLElement>(SPOTS)].find(
          (other) =>
            other !== choice &&
            choice.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING,
        );
        if (next && next !== spot) goTo(next);
        else walker.pal.celebrate();
      });
    };
    const onPoke = () => {
      tapHaptic(10);
      walker.busy();
      walker.pal.tap();
    };
    form.addEventListener("focusin", onInput);
    form.addEventListener("input", onInput);
    form.addEventListener("click", onClick);
    poke.addEventListener("click", onPoke);

    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 1 / 60;
      last = now;
      if (!spot?.isConnected) spot = form.querySelector<HTMLElement>(SPOTS);
      if (!spot || !width) return;
      walker.step(dt, standOn(spot, now));
      const top = walker.y - WALKER_ABOVE;
      canvas.style.transform = `translateY(${top}px)`;
      poke.style.transform = `translate(${walker.x - 22}px, ${walker.y - 46}px)`;
      poke.style.pointerEvents = walker.hopping ? "none" : "auto";
      g.clearRect(0, 0, width, HEIGHT);
      walker.draw(g, WALKER_ABOVE);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      form.removeEventListener("focusin", onInput);
      form.removeEventListener("input", onInput);
      form.removeEventListener("click", onClick);
      poke.removeEventListener("click", onPoke);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-10"
      />
      <div ref={pokeRef} aria-hidden="true" className="absolute left-0 top-0 z-10 size-11" />
    </>
  );
}
