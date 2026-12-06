import { createContext } from "@lit/context";
import { LitElement, html } from "lit";
import { property } from "lit/decorators.js";

/** @deprecated Trenchcoat has one design; the look is ignored */
export type Look = "standard" | "clean";

/** @deprecated Nothing reads it any more; kept so imports keep working until the next major release */
export const lookContext = createContext<Look | undefined>(Symbol("tc-look"));

/**
 * @deprecated Trenchcoat has one design, so this sets nothing: it only renders its children (display: contents).
 * Remove the wrapper; it goes in the next major release.
 * @tag tc-look-provider
 */
export class TcLookProvider extends LitElement {
  /** @deprecated Ignored */
  @property({ reflect: true })
  accessor look: Look | undefined = undefined;

  protected override createRenderRoot() {
    return this;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.style.display = "contents";
  }

  protected override render() {
    return html``;
  }
}

if (!customElements.get("tc-look-provider")) customElements.define("tc-look-provider", TcLookProvider);

declare global {
  interface HTMLElementTagNameMap {
    "tc-look-provider": TcLookProvider;
  }
}
