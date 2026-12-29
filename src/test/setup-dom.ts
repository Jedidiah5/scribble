import { JSDOM } from "jsdom";

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
  url: "http://localhost/",
  pretendToBeVisual: true,
});

const { window } = dom;

function assign(name: string, value: unknown) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value,
  });
}

assign("window", window);
assign("document", window.document);
assign("navigator", window.navigator);
assign("HTMLElement", window.HTMLElement);
assign("HTMLInputElement", window.HTMLInputElement);
assign("Node", window.Node);
assign("DocumentFragment", window.DocumentFragment);
assign("MutationObserver", window.MutationObserver);
assign("getComputedStyle", window.getComputedStyle.bind(window));
assign("requestAnimationFrame", window.requestAnimationFrame.bind(window));
assign("cancelAnimationFrame", window.cancelAnimationFrame.bind(window));
assign("IS_REACT_ACT_ENVIRONMENT", true);
