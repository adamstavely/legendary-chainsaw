<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Blocks](README.md)

# App Directory

**Blocks** · New

Browse, search and connect integrations – categories, filters and app cards with a connect flow (uses `button`)

- **Element:** `<tc-app-directory>`
- **Size:** 25.6 KB gzip · 77.9 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/app-directory";` |
| React / Next.js | `import { AppDirectory } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/app-directory";` · tags starting with tc- are custom elements |
| Angular | `import { AppDirectory } from "@adamstavely/trenchcoat/angular/app-directory";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/app-directory";` |

## Example

The live example is in the gallery at `#/blocks/app-directory`, in both looks; Replay restarts its animations.

## Overview

A directory of integrations to browse, search and connect. Categories run down the left with a count each, and the
apps sit in a grid of cards on the right: a logo tile, the name with a verified seal, who builds it, two lines of
description and a Connect button. A search field filters by name, vendor and description, and a filter menu narrows
to connected or not-connected apps. Connecting shows a short "Connecting…" state – or waits for the promise your
`onToggle` returns, such as an OAuth round trip, and leaves the app as it was with the error when it rejects. A
connected app's button reads "Connected" and shows "Disconnect" on hover and focus. Essentials ends with a "Discover
more" card that opens all apps.

### When to use

- The settings page where a workspace connects the tools it already uses.
- A marketplace of add-ons, plugins or data sources with a connect or install step.
- Onboarding, to suggest the first few integrations worth connecting.

### When not to use

- Picking one integration inside a flow, such as a source for an import – use [Integration Picker](../components/integration-picker.md).
- Configuring one connected integration – use [Integration Settings](../components/integration-settings.md).
- Showing the state of one provider's connection – use [Provider connection](../components/provider-connection.md).
- Managing MCP servers and their tools – use [MCP connection manager](../components/mcp-connection-manager.md).

## Anatomy

1. **Bar** `.ui-adir__bar` – "Apps" and how many are connected, on the tray
2. **Search** `.ui-adir__search` – the search field
3. **Filter** `.ui-adir__filter-btn` – the filter menu's trigger; `.ui-adir__menu` is the menu
4. **Categories** `.ui-adir__nav` – one button per category, with its count
5. **Card** `.ui-adir__app` – an app: `.ui-adir__tile`, `.ui-adir__name`, `.ui-adir__vendor` and `.ui-adir__desc`
6. **Connect** `.ui-adir__connect` – Connect, Connecting… or Connected; `.ui-adir__error` shows a failed attempt
7. **Discover more** `.ui-adir__discover` – the last card in Essentials, with View all

## Looks

One look in both Standard and Clean, as the block it came from: a gray tray with a slim title bar holding a white
card. Clean's tokens still apply – its radii, shadows and colours. A logo tile takes the app's `tile` colour, or
stays white with a thin edge.

## Usage

### HTML

```html
<tc-app-directory id="apps" heading="Integrations"></tc-app-directory>

<script type="module">
  import "@adamstavely/trenchcoat/app-directory";
  import "@adamstavely/trenchcoat/tokens.css";

  const apps = document.querySelector("#apps");
  apps.onToggle = (app, on) => fetch(`/api/integrations/${app.id}`, { method: on ? "POST" : "DELETE" }).then((r) => {
    if (!r.ok) throw new Error(`Couldn't ${on ? "connect" : "disconnect"} ${app.name}.`);
  });
  apps.addEventListener("tc-connected-change", (e) => console.log(e.detail.connected));
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { AppDirectory } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Integrations() {
  const [connected, setConnected] = useState<string[]>(["slack"]);
  return (
    <AppDirectory
      title="Integrations"
      connected={connected}
      onConnectedChange={setConnected}
      onToggle={(app, on) => fetch(`/api/integrations/${app.id}`, { method: on ? "POST" : "DELETE" })}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/app-directory";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";

defineProps<{ apps: TcAppDirectory["apps"]; categories: TcAppDirectory["categories"] }>();
const onConnectedChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-app-directory :apps="apps" :categories="categories" @tc-connected-change="onConnectedChange"></tc-app-directory>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { AppDirectory } from "@adamstavely/trenchcoat/angular/app-directory";
import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";

@Component({
  selector: "app-app-directory-example",
  imports: [AppDirectory],
  template: `<tc-app-directory [apps]="apps()" [categories]="categories()" (tc-connected-change)="onConnectedChange($event)"></tc-app-directory>`,
})
export class AppDirectoryExample {
  readonly apps = input.required<TcAppDirectory["apps"]>();
  readonly categories = input.required<TcAppDirectory["categories"]>();
  onConnectedChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/app-directory";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";

  let { apps, categories }: { apps: TcAppDirectory["apps"]; categories: TcAppDirectory["categories"] } = $props();
  let el: TcAppDirectory;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-connected-change", on);
    return () => el.removeEventListener("tc-connected-change", on);
  });
</script>

<tc-app-directory bind:this={el} {apps} {categories}></tc-app-directory>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `"Integrations"` | The heading, and the region's name |
| `subtitle` | `subtitle` | `string` | `"Connect the tools your team already works in."` | The line under the heading |
| `learnMoreHref` | `learn-more-href` | `string` | `""` | Where "Learn more" goes; unset, the link only fires tc-learn-more |
| `apps` | – | `DirectoryApp[]` | `[ { id: "slack", connected: true, name: "Slack", vendor: "Slack", description: "Get alerts in your channels and act on them without leaving the conversation.", categories: ["communication"], logo: slackLogo(), essential: true }, { id: "notion", name: "Notion", vendor: "Notion", description: "Turn records into pages and keep project docs in sync both ways.", categories: ["docs"], logo: mark("M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z", "currentColor"), essential: true }, { id: "linear", name: "Linear", vendor: "Linear", description: "Create issues from customer feedback and track them to release.", categories: ["product"], logo: mark("M2.886 4.18A11.982 11.982 0 0 1 11.99 0C18.624 0 24 5.376 24 12.009c0 3.64-1.62 6.903-4.18 9.105L2.887 4.18ZM1.817 5.626l16.556 16.556c-.524.33-1.075.62-1.65.866L.951 7.277c.247-.575.537-1.126.866-1.65ZM.322 9.163l14.515 14.515c-.71.172-1.443.282-2.195.322L0 11.358a12 12 0 0 1 .322-2.195Zm-.17 4.862 9.823 9.824a12.02 12.02 0 0 1-9.824-9.824Z", "#ffffff"), tile: "#5E6AD2", essential: true }, { id: "figma", name: "Figma", vendor: "Figma", description: "Preview designs inline and link frames to the work they belong to.", categories: ["design"], logo: figmaLogo(), essential: true }, { id: "github", name: "GitHub", vendor: "GitHub", description: "Link pull requests and see deploy status next to every task.", categories: ["development"], logo: mark("M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12", "#ffffff"), tile: "#171717", essential: true }, { id: "stripe", name: "Stripe", vendor: "Stripe", description: "Sync customers, invoices and subscriptions in real time.", categories: ["billing"], logo: mark("M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z", "#ffffff"), tile: "#635BFF", essential: true }, { id: "zapier", name: "Zapier", vendor: "Zapier", description: "Connect 6,000 apps with no-code workflows and triggers.", categories: ["automation"], logo: mark("M4.157 0A4.151 4.151 0 0 0 0 4.161v15.678A4.151 4.151 0 0 0 4.157 24h15.682A4.152 4.152 0 0 0 24 19.839V4.161A4.152 4.152 0 0 0 19.839 0H4.157Zm10.61 8.761h.03a.577.577 0 0 1 .23.038.585.585 0 0 1 .201.124.63.63 0 0 1 .162.431.612.612 0 0 1-.162.435.58.58 0 0 1-.201.128.58.58 0 0 1-.23.042.529.529 0 0 1-.235-.042.585.585 0 0 1-.332-.328.559.559 0 0 1-.038-.235.613.613 0 0 1 .17-.431.59.59 0 0 1 .405-.162Zm2.853 1.572c.03.004.061.004.095.004.325-.011.646.064.937.219.238.144.431.355.552.609.128.279.189.582.185.888v.193a2 2 0 0 1 0 .219h-2.498c.003.227.075.45.204.642a.78.78 0 0 0 .646.265.714.714 0 0 0 .484-.136.642.642 0 0 0 .23-.318l.915.257a1.398 1.398 0 0 1-.28.537c-.14.159-.321.284-.521.355a2.234 2.234 0 0 1-.836.136 1.923 1.923 0 0 1-1.001-.245 1.618 1.618 0 0 1-.665-.703 2.221 2.221 0 0 1-.227-1.036 1.95 1.95 0 0 1 .48-1.398 1.9 1.9 0 0 1 1.3-.488Zm-9.607.023c.162.004.325.026.48.079.207.065.4.174.563.314.26.302.393.692.366 1.088v2.276H8.53l-.109-.711h-.065c-.064.163-.155.31-.272.439a1.122 1.122 0 0 1-.374.264 1.023 1.023 0 0 1-.453.083 1.334 1.334 0 0 1-.866-.264.965.965 0 0 1-.329-.801.993.993 0 0 1 .076-.431 1.02 1.02 0 0 1 .242-.363 1.478 1.478 0 0 1 1.043-.303h.952v-.181a.696.696 0 0 0-.136-.454.553.553 0 0 0-.438-.154.695.695 0 0 0-.378.086.48.48 0 0 0-.193.254l-.99-.144a1.26 1.26 0 0 1 .257-.563c.14-.174.321-.302.533-.378.261-.091.54-.136.82-.129.053-.003.106-.007.163-.007Zm4.384.007c.174 0 .347.038.506.114.182.083.34.211.458.374.257.423.377.911.351 1.406a2.53 2.53 0 0 1-.355 1.448 1.148 1.148 0 0 1-1.009.517c-.204 0-.401-.045-.582-.136a1.052 1.052 0 0 1-.48-.457 1.298 1.298 0 0 1-.114-.234h-.045l.004 1.784h-1.059v-4.713h.904l.117.805h.057c.068-.208.177-.401.328-.56a1.129 1.129 0 0 1 .843-.344h.076v-.004Zm7.559.084h.903l.113.805h.053a1.37 1.37 0 0 1 .235-.484.813.813 0 0 1 .313-.242.82.82 0 0 1 .39-.076h.234v1.051h-.401a.662.662 0 0 0-.313.008.623.623 0 0 0-.272.155.663.663 0 0 0-.174.26.683.683 0 0 0-.027.314v1.875h-1.054v-3.666Zm-17.515.003h3.262v.896L3.73 13.104l.034.113h1.973l.042.9H2.4v-.9l1.931-1.754-.045-.117H2.441v-.896Zm11.815 0h1.055v3.659h-1.055V10.45Zm3.443.684.019.016a.69.69 0 0 0-.351.045.756.756 0 0 0-.287.204c-.11.155-.174.336-.189.522h1.545c-.034-.526-.257-.787-.74-.787h.003Zm-5.718.163c-.026 0-.057 0-.083.004a.78.78 0 0 0-.31.053.746.746 0 0 0-.257.189 1.016 1.016 0 0 0-.204.695v.064c-.015.257.057.507.204.711a.634.634 0 0 0 .253.196.638.638 0 0 0 .314.061.644.644 0 0 0 .578-.265c.14-.223.204-.48.189-.74a1.216 1.216 0 0 0-.181-.711.677.677 0 0 0-.503-.257Zm-4.509 1.266a.464.464 0 0 0-.268.102.373.373 0 0 0-.114.276c0 .053.008.106.027.155a.375.375 0 0 0 .087.132.576.576 0 0 0 .397.11v.004a.863.863 0 0 0 .563-.182.573.573 0 0 0 .211-.457v-.14h-.903Z", "#ffffff"), tile: "#FF4F00", essential: true }, { id: "hubspot", name: "HubSpot", vendor: "HubSpot", description: "Keep contacts, companies and deals matched across both tools.", categories: ["crm"], logo: mark("M18.164 7.93V5.084a2.198 2.198 0 001.267-1.978v-.067A2.2 2.2 0 0017.238.845h-.067a2.2 2.2 0 00-2.193 2.193v.067a2.196 2.196 0 001.252 1.973l.013.006v2.852a6.22 6.22 0 00-2.969 1.31l.012-.01-7.828-6.095A2.497 2.497 0 104.3 4.656l-.012.006 7.697 5.991a6.176 6.176 0 00-1.038 3.446c0 1.343.425 2.588 1.147 3.607l-.013-.02-2.342 2.343a1.968 1.968 0 00-.58-.095h-.002a2.033 2.033 0 102.033 2.033 1.978 1.978 0 00-.1-.595l.005.014 2.317-2.317a6.247 6.247 0 104.782-11.134l-.036-.005zm-.964 9.378a3.206 3.206 0 113.215-3.207v.002a3.206 3.206 0 01-3.207 3.207z", "#FF7A59"), essential: true }, { id: "zoom", name: "Zoom", vendor: "Zoom", description: "Start meetings from any record and save the recording link.", categories: ["communication", "scheduling"], logo: mark("M5.033 14.649H.743a.74.74 0 0 1-.686-.458.74.74 0 0 1 .16-.808L3.19 10.41H1.06A1.06 1.06 0 0 1 0 9.35h3.957c.301 0 .57.18.686.458a.74.74 0 0 1-.161.808L1.51 13.59h2.464c.585 0 1.06.475 1.06 1.06zM24 11.338c0-1.14-.927-2.066-2.066-2.066-.61 0-1.158.265-1.537.686a2.061 2.061 0 0 0-1.536-.686c-1.14 0-2.066.926-2.066 2.066v3.311a1.06 1.06 0 0 0 1.06-1.06v-2.251a1.004 1.004 0 0 1 2.013 0v2.251c0 .586.474 1.06 1.06 1.06v-3.311a1.004 1.004 0 0 1 2.012 0v2.251c0 .586.475 1.06 1.06 1.06zM16.265 12a2.728 2.728 0 1 1-5.457 0 2.728 2.728 0 0 1 5.457 0zm-1.06 0a1.669 1.669 0 1 0-3.338 0 1.669 1.669 0 0 0 3.338 0zm-4.82 0a2.728 2.728 0 1 1-5.458 0 2.728 2.728 0 0 1 5.457 0zm-1.06 0a1.669 1.669 0 1 0-3.338 0 1.669 1.669 0 0 0 3.338 0z", "#ffffff"), tile: "#0B5CFF" }, { id: "discord", name: "Discord", vendor: "Discord", description: "Post updates to community channels when something ships.", categories: ["communication"], logo: mark("M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z", "#ffffff"), tile: "#5865F2" }, { id: "calendly", name: "Calendly", vendor: "Calendly", description: "Log booked meetings and the answers people gave when booking.", categories: ["scheduling"], logo: mark("M19.655 14.262c.281 0 .557.023.828.064 0 .005-.005.01-.005.014-.105.267-.234.534-.381.786l-1.219 2.106c-1.112 1.936-3.177 3.127-5.411 3.127h-2.432c-2.23 0-4.294-1.191-5.412-3.127l-1.218-2.106a6.251 6.251 0 0 1 0-6.252l1.218-2.106C6.736 4.832 8.8 3.641 11.035 3.641h2.432c2.23 0 4.294 1.191 5.411 3.127l1.219 2.106c.147.252.271.519.381.786 0 .004.005.009.005.014-.267.041-.543.064-.828.064-1.816 0-2.501-.607-3.291-1.306-.764-.676-1.711-1.517-3.44-1.517h-1.029c-1.251 0-2.387.455-3.2 1.278-.796.805-1.233 1.904-1.233 3.099v1.411c0 1.196.437 2.295 1.233 3.099.813.823 1.949 1.278 3.2 1.278h1.034c1.729 0 2.676-.841 3.439-1.517.791-.703 1.471-1.306 3.287-1.301Zm.005-3.237c.399 0 .794-.036 1.179-.11-.002-.004-.002-.01-.002-.014-.073-.414-.193-.823-.349-1.218.731-.12 1.407-.396 1.986-.819 0-.004-.005-.013-.005-.018-.331-1.085-.832-2.101-1.489-3.03-.649-.915-1.435-1.719-2.331-2.395-1.867-1.398-4.088-2.138-6.428-2.138-1.448 0-2.855.28-4.175.841-1.273.543-2.423 1.315-3.407 2.299S2.878 6.552 2.341 7.83c-.557 1.324-.842 2.726-.842 4.175 0 1.448.281 2.855.842 4.174.542 1.274 1.314 2.423 2.298 3.407s2.129 1.761 3.407 2.299c1.324.556 2.727.841 4.175.841 2.34 0 4.561-.74 6.428-2.137a10.815 10.815 0 0 0 2.331-2.396c.652-.929 1.158-1.949 1.489-3.03 0-.004.005-.014.005-.018-.579-.423-1.255-.699-1.986-.819.161-.395.276-.804.349-1.218.005-.009.005-.014.005-.023.869.166 1.692.506 2.404 1.035.685.505.552 1.075.446 1.416C22.184 20.437 17.619 24 12.221 24c-6.625 0-12-5.375-12-12s5.37-12 12-12c5.398 0 9.963 3.563 11.471 8.464.106.341.239.915-.446 1.421-.717.529-1.535.873-2.404 1.034.128.716.128 1.45 0 2.166-.387-.074-.782-.11-1.182-.11-4.184 0-3.968 2.823-6.736 2.823h-1.029c-1.899 0-3.15-1.357-3.15-3.095v-1.411c0-1.738 1.251-3.094 3.15-3.094h1.034c2.768 0 2.552 2.823 6.731 2.827Z", "#ffffff"), tile: "#006BFF" }, { id: "google-calendar", name: "Google Calendar", vendor: "Google", description: "See upcoming meetings with every contact in one timeline.", categories: ["scheduling"], logo: mark("M18.316 5.684H24v12.632h-5.684V5.684zM5.684 24h12.632v-5.684H5.684V24zM18.316 5.684V0H1.895A1.894 1.894 0 0 0 0 1.895v16.421h5.684V5.684h12.632zm-7.207 6.25v-.065c.272-.144.5-.349.687-.617s.279-.595.279-.982c0-.379-.099-.72-.3-1.025a2.05 2.05 0 0 0-.832-.714 2.703 2.703 0 0 0-1.197-.257c-.6 0-1.094.156-1.481.467-.386.311-.65.671-.793 1.078l1.085.452c.086-.249.224-.461.413-.633.189-.172.445-.257.767-.257.33 0 .602.088.816.264a.86.86 0 0 1 .322.703c0 .33-.12.589-.36.778-.24.19-.535.284-.886.284h-.567v1.085h.633c.407 0 .748.109 1.02.327.272.218.407.499.407.843 0 .336-.129.614-.387.832s-.565.327-.924.327c-.351 0-.651-.103-.897-.311-.248-.208-.422-.502-.521-.881l-1.096.452c.178.616.505 1.082.977 1.401.472.319.984.478 1.538.477a2.84 2.84 0 0 0 1.293-.291c.382-.193.684-.458.902-.794.218-.336.327-.72.327-1.149 0-.429-.115-.797-.344-1.105a2.067 2.067 0 0 0-.881-.689zm2.093-1.931l.602.913L15 10.045v5.744h1.187V8.446h-.827l-2.158 1.557zM22.105 0h-3.289v5.184H24V1.895A1.894 1.894 0 0 0 22.105 0zm-3.289 23.5l4.684-4.684h-4.684V23.5zM0 22.105C0 23.152.848 24 1.895 24h3.289v-5.184H0v3.289z", "#4285F4") }, { id: "make", name: "Make", vendor: "Make", description: "Build visual multi-step automations with branches and filters.", categories: ["automation"], logo: mark("M13.38 3.498c-.27 0-.511.19-.566.465L9.85 18.986a.578.578 0 0 0 .453.678l4.095.826a.58.58 0 0 0 .682-.455l2.963-15.021a.578.578 0 0 0-.453-.678l-4.096-.826a.589.589 0 0 0-.113-.012zm-5.876.098a.576.576 0 0 0-.516.318L.062 17.697a.575.575 0 0 0 .256.774l3.733 1.877a.578.578 0 0 0 .775-.258l6.926-13.781a.577.577 0 0 0-.256-.776L7.762 3.658a.571.571 0 0 0-.258-.062zm11.74.115a.576.576 0 0 0-.576.576v15.426c0 .318.258.578.576.578h4.178a.58.58 0 0 0 .578-.578V4.287a.578.578 0 0 0-.578-.576Z", "#ffffff"), tile: "#6D00CC" }, { id: "mixpanel", name: "Mixpanel", vendor: "Mixpanel", description: "Send product events and build reports from real usage.", categories: ["analytics"], logo: mark("M6.967 9.996h3.053c-.763-.477-1.048-1.145-1.431-2.384L7.443 3.366C6.919 1.458 6.49.551 4.39.551H.004v1.145h.621c1.286 0 1.431.477 1.814 1.908L3.44 7.326c.524 1.814 1.337 2.67 3.53 2.67h-.003Zm7.06 0h3.053c2.194 0 2.956-.86 3.484-2.67l1.001-3.722c.382-1.431.57-1.908 1.814-1.908H24V.551h-4.34c-2.146 0-2.576.86-3.053 2.815l-1.145 4.246c-.384 1.286-.673 1.907-1.435 2.384Zm-4.007 4.008h4.007V9.996H10.02v4.008ZM0 23.449h4.39c2.1 0 2.529-.907 3.053-2.815l1.146-4.246c.383-1.239.668-1.907 1.431-2.384H6.967c-2.194 0-3.007.86-3.531 2.67l-1.001 3.722c-.383 1.431-.524 1.907-1.814 1.907H0v1.146Zm19.65 0h4.343v-1.146h-.622c-1.239 0-1.431-.476-1.814-1.907l-1.001-3.722c-.524-1.814-1.286-2.67-3.483-2.67h-3.046c.762.477 1.041 1.098 1.424 2.384l1.145 4.246c.477 1.955.907 2.815 3.054 2.815Z", "#ffffff"), tile: "#7856FF" }, { id: "google-analytics", name: "Google Analytics", vendor: "Google", description: "Attribute signups to the campaigns and pages that brought them.", categories: ["analytics"], logo: mark("M22.84 2.9982v17.9987c.0086 1.6473-1.3197 2.9897-2.967 2.9984a2.9808 2.9808 0 01-.3677-.0208c-1.528-.226-2.6477-1.5558-2.6105-3.1V3.1204c-.0369-1.5458 1.0856-2.8762 2.6157-3.1 1.6361-.1915 3.1178.9796 3.3093 2.6158.014.1201.0208.241.0202.3619zM4.1326 18.0548c-1.6417 0-2.9726 1.331-2.9726 2.9726C1.16 22.6691 2.4909 24 4.1326 24s2.9726-1.3309 2.9726-2.9726-1.331-2.9726-2.9726-2.9726zm7.8728-9.0098c-.0171 0-.0342 0-.0513.0003-1.6495.0904-2.9293 1.474-2.891 3.1256v7.9846c0 2.167.9535 3.4825 2.3505 3.763 1.6118.3266 3.1832-.7152 3.5098-2.327.04-.1974.06-.3983.0593-.5998v-8.9585c.003-1.6474-1.33-2.9852-2.9773-2.9882z", "#E37400") }, { id: "paddle", name: "Paddle", vendor: "Paddle", description: "Handle checkout, tax and subscriptions as merchant of record.", categories: ["billing"], logo: mark("M2.363 7.904v.849a3.95 3.95 0 0 1 3.65 2.425c.198.476.3.987.299 1.502h.791c0-1.04.416-2.037 1.157-2.772a3.962 3.962 0 0 1 2.792-1.149V7.91a3.959 3.959 0 0 1-3.65-2.425 3.893 3.893 0 0 1-.299-1.502h-.791c0 1.04-.416 2.037-1.157 2.772a3.96 3.96 0 0 1-2.792 1.149M13.105 2.51H6.312V0h6.793c4.772 0 8.532 3.735 8.532 8.314 0 4.58-3.76 8.314-8.532 8.314H9.156V24H6.312v-9.882h6.793c3.319 0 5.688-2.352 5.688-5.804 0-3.451-2.37-5.804-5.688-5.804", "#ffffff"), tile: "#FDDD35" }, { id: "dropbox", name: "Dropbox", vendor: "Dropbox", description: "Attach files from Dropbox and keep shared folders linked.", categories: ["storage"], logo: mark("M6 1.807L0 5.629l6 3.822 6.001-3.822L6 1.807zM18 1.807l-6 3.822 6 3.822 6-3.822-6-3.822zM0 13.274l6 3.822 6.001-3.822L6 9.452l-6 3.822zM18 9.452l-6 3.822 6 3.822 6-3.822-6-3.822zM6 18.371l6.001 3.822 6-3.822-6-3.822L6 18.371z", "#0061FF") }, { id: "google-drive", name: "Google Drive", vendor: "Google", description: "Pick files from Drive and preview them without downloading.", categories: ["storage", "docs"], logo: mark("M12.01 1.485c-2.082 0-3.754.02-3.743.047.01.02 1.708 3.001 3.774 6.62l3.76 6.574h3.76c2.081 0 3.753-.02 3.742-.047-.005-.02-1.708-3.001-3.775-6.62l-3.76-6.574zm-4.76 1.73a789.828 789.861 0 0 0-3.63 6.319L0 15.868l1.89 3.298 1.885 3.297 3.62-6.335 3.618-6.33-1.88-3.287C8.1 4.704 7.255 3.22 7.25 3.214zm2.259 12.653-.203.348c-.114.198-.96 1.672-1.88 3.287a423.93 423.948 0 0 1-1.698 2.97c-.01.026 3.24.042 7.222.042h7.244l1.796-3.157c.992-1.734 1.85-3.23 1.906-3.323l.104-.167h-7.249z", "#1FA463") }, { id: "typeform", name: "Typeform", vendor: "Typeform", description: "Create records from form answers the moment they come in.", categories: ["product"], logo: mark("M15.502 13.035c-.5 0-.756-.411-.756-.917 0-.505.252-.894.756-.894.513 0 .756.407.756.894-.004.515-.261.917-.756.917Zm-4.888-1.81c.292 0 .414.17.414.317 0 .357-.365.514-1.126.536 0-.442.253-.854.712-.854Zm-3.241 1.81c-.473 0-.67-.384-.67-.917 0-.527.202-.894.67-.894.477 0 .702.38.702.894 0 .537-.234.917-.702.917Zm-3.997-2.334h-.738l1.224 2.808c-.234.519-.36.648-.522.648-.171 0-.333-.138-.45-.259l-.324.43c.22.232.522.366.832.366.387 0 .685-.224.856-.626l1.413-3.371h-.725l-.738 2.012-.828-2.008Zm19.553.523c.36 0 .432.246.432.823v1.516H24v-1.914c0-.689-.473-.988-.91-.988-.386 0-.742.241-.94.688a.901.901 0 0 0-.891-.688c-.365 0-.73.232-.927.666v-.626h-.64v2.857h.64v-1.22c0-.617.324-1.114.765-1.114.36 0 .427.246.427.823v1.516h.64l-.005-1.225c0-.617.329-1.114.77-1.114Zm-5.1-.523h-.324v2.857h.639v-1.095c0-.693.306-1.163.76-1.163.118 0 .217.005.325.05l.099-.676c-.081-.009-.153-.018-.225-.018-.45 0-.774.309-.964.707V10.7h-.31Zm-2.327-.045c-.846 0-1.418.644-1.418 1.458 0 .845.58 1.475 1.418 1.475.85 0 1.431-.648 1.431-1.475-.004-.818-.594-1.458-1.431-1.458Zm-4.852 2.38c-.333 0-.581-.17-.685-.515.847-.036 1.675-.242 1.675-.988 0-.43-.423-.872-1.03-.872-.82 0-1.374.666-1.374 1.457 0 .828.545 1.476 1.36 1.476.567 0 .927-.228 1.21-.559l-.31-.42c-.329.335-.531.42-.846.42Zm-3.151-2.38c-.324 0-.648.188-.774.483v-.438h-.64v3.98h.64v-1.422c.135.205.445.34.72.34.85 0 1.3-.631 1.3-1.48-.004-.841-.445-1.463-1.246-1.463Zm-4.483-1.1H0v.622h1.18v3.38h.67v-3.38h1.166v-.622Zm9.502 1.145h-.383v.572h.383v2.285h.639v-2.285h.621v-.572h-.621v-.447c0-.286.117-.385.382-.385.1 0 .19.027.311.068l.144-.537c-.117-.067-.351-.094-.504-.094-.612 0-.972.367-.972 1.002v.393Z", "#ffffff"), tile: "#262627" }, { id: "jira", name: "Jira", vendor: "Atlassian", description: "Sync issues, statuses and assignees with your Jira projects.", categories: ["product", "development"], logo: mark("M11.571 11.513H0a5.218 5.218 0 0 0 5.232 5.215h2.13v2.057A5.215 5.215 0 0 0 12.575 24V12.518a1.005 1.005 0 0 0-1.005-1.005zm5.723-5.756H5.736a5.215 5.215 0 0 0 5.215 5.214h2.129v2.058a5.218 5.218 0 0 0 5.215 5.214V6.758a1.001 1.001 0 0 0-1.001-1.001zM23.013 0H11.455a5.215 5.215 0 0 0 5.215 5.215h2.129v2.057A5.215 5.215 0 0 0 24 12.483V1.005A1.001 1.001 0 0 0 23.013 0Z", "#0052CC") }, { id: "intercom", name: "Intercom", vendor: "Intercom", description: "See conversations next to the customer and reply from one place.", categories: ["communication", "crm"], logo: mark("M21 0H3C1.343 0 0 1.343 0 3v18c0 1.658 1.343 3 3 3h18c1.658 0 3-1.342 3-3V3c0-1.657-1.342-3-3-3zm-5.801 4.399c0-.44.36-.8.802-.8.44 0 .8.36.8.8v10.688c0 .442-.36.801-.8.801-.443 0-.802-.359-.802-.801V4.399zM11.2 3.994c0-.44.357-.799.8-.799s.8.359.8.799v11.602c0 .44-.357.8-.8.8s-.8-.36-.8-.8V3.994zm-4 .405c0-.44.359-.8.799-.8.443 0 .802.36.802.8v10.688c0 .442-.36.801-.802.801-.44 0-.799-.359-.799-.801V4.399zM3.199 6c0-.442.36-.8.802-.8.44 0 .799.358.799.8v7.195c0 .441-.359.8-.799.8-.443 0-.802-.36-.802-.8V6zM20.52 18.202c-.123.105-3.086 2.593-8.52 2.593-5.433 0-8.397-2.486-8.521-2.593-.335-.288-.375-.792-.086-1.128.285-.334.79-.375 1.125-.09.047.041 2.693 2.211 7.481 2.211 4.848 0 7.456-2.186 7.479-2.207.334-.289.839-.25 1.128.086.289.336.25.84-.086 1.128zm.281-5.007c0 .441-.36.8-.801.8-.441 0-.801-.36-.801-.8V6c0-.442.361-.8.801-.8.441 0 .801.357.801.8v7.195z", "#ffffff"), tile: "#1F8DED" }, { id: "airtable", name: "Airtable", vendor: "Airtable", description: "Mirror bases as tables and keep fields in sync automatically.", categories: ["storage"], logo: mark("M11.992 1.966c-.434 0-.87.086-1.28.257L1.779 5.917c-.503.208-.49.908.012 1.116l8.982 3.558a3.266 3.266 0 0 0 2.454 0l8.982-3.558c.503-.196.503-.908.012-1.116l-8.957-3.694a3.255 3.255 0 0 0-1.272-.257zM23.4 8.056a.589.589 0 0 0-.222.045l-10.012 3.877a.612.612 0 0 0-.38.564v8.896a.6.6 0 0 0 .821.552L23.62 18.1a.583.583 0 0 0 .38-.551V8.653a.6.6 0 0 0-.6-.596zM.676 8.095a.644.644 0 0 0-.48.19C.086 8.396 0 8.53 0 8.69v8.355c0 .442.515.737.908.54l6.27-3.006.307-.147 2.969-1.436c.466-.22.43-.908-.061-1.092L.883 8.138a.57.57 0 0 0-.207-.044z", "#18BFFF") }, ]` | The apps |
| `categories` | – | `DirectoryCategory[]` | `[ { id: "essentials", label: "Essentials", icon: directoryCategoryIcons.essentials }, { id: "all", label: "All apps", icon: directoryCategoryIcons.all }, { id: "analytics", label: "Analytics", icon: directoryCategoryIcons.analytics }, { id: "automation", label: "Automation", icon: directoryCategoryIcons.automation }, { id: "billing", label: "Billing", icon: directoryCategoryIcons.billing }, { id: "communication", label: "Communication", icon: directoryCategoryIcons.communication }, { id: "crm", label: "CRM", icon: directoryCategoryIcons.crm }, { id: "design", label: "Design", icon: directoryCategoryIcons.design }, { id: "development", label: "Development", icon: directoryCategoryIcons.development }, { id: "docs", label: "Docs", icon: directoryCategoryIcons.docs }, { id: "product", label: "Product", icon: directoryCategoryIcons.product }, { id: "scheduling", label: "Scheduling", icon: directoryCategoryIcons.scheduling }, { id: "storage", label: "Storage", icon: directoryCategoryIcons.storage }, ]` | The categories in the side list – "essentials" (apps marked essential) and "all" are built in |
| `connected` | – | `string[] \| undefined` | `undefined` | Ids of the connected apps; unset, it starts from each app's `connected` |
| `onToggle` | – | `DirectoryToggle \| undefined` | `undefined` | Connects or disconnects an app. Return a promise for the real work: the card shows Connecting… until it settles, and a rejection leaves the app as it was with its message to retry from. Without a promise, connecting shows a short Connecting… state first |
| `connectedIds` | – | `string[]` | – | The connected ids in effect |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-connected-change` | – | Yes | An app was connected or disconnected (`{ connected, app, on }`: DirectoryConnectedChange); cancelable – prevented, `connected` stays as it was |
| `tc-learn-more` | – | Yes | "Learn more" was pressed (detail: null); cancelable – prevented, the link doesn't open |

#### Component tokens

*Custom properties on the element – set them on the element or an ancestor to adjust it.*

| Custom property | Value | Look |
| --- | --- | --- |
| `--tc-adir-space-1px` | `1px` | both |
| `--tc-adir-space-11px` | `11px` | both |
| `--tc-adir-space-44px` | `44px` | both |
| `--tc-adir-space-5px` | `5px` | both |
| `--tc-adir-space-7px` | `7px` | both |
| `--tc-app-directory-tile-filled-ring` | `light-dark(rgba(0, 0, 0, 0.06), rgba(255, 255, 255, 0.1))` | both |
| `--tc-app-directory-discover-bg` | `light-dark(#fcfcfc, #1c1c1f)` | both |

#### Design tokens it reads (100)

`--tc-accent-text`, `--tc-action-secondary-bg`, `--tc-action-secondary-fg`, `--tc-action-secondary-shadow`, `--tc-action-secondary-shadow-hover`, `--tc-border-default`, `--tc-border-selected`, `--tc-border-strong`, `--tc-card-radius`, `--tc-card-shadow`, `--tc-card-shadow-hover`, `--tc-control-font-size`, `--tc-control-font-weight`, `--tc-control-h-sm`, `--tc-control-px-sm`, `--tc-control-radius-sm`, `--tc-duration-base`, `--tc-duration-fast`, `--tc-duration-reveal`, `--tc-duration-slow`, `--tc-duration-slower`, `--tc-ease-move`, `--tc-ease-standard`, `--tc-field-bg`, `--tc-field-font-size`, `--tc-field-h`, `--tc-field-px`, `--tc-field-radius`, `--tc-field-shadow`, `--tc-field-shadow-focus`, `--tc-field-shadow-hover`, `--tc-fill-default`, `--tc-fill-hover`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-focus-ring-width`, `--tc-font-sans`, `--tc-font-size-3xl`, `--tc-font-size-lg`, `--tc-font-size-lg-plus`, `--tc-font-size-md`, `--tc-font-size-sm`, `--tc-font-size-xl`, `--tc-font-weight-medium`, `--tc-font-weight-regular`, `--tc-font-weight-semibold`, `--tc-hairline`, `--tc-line-height-display`, `--tc-line-height-loose`, `--tc-line-height-normal`, `--tc-line-height-relaxed`, `--tc-line-height-snug`, `--tc-line-height-tight`, `--tc-menu-bg`, `--tc-menu-item-font-size`, `--tc-menu-item-h`, `--tc-menu-item-hover`, `--tc-menu-item-px`, `--tc-menu-item-radius`, `--tc-menu-item-selected-fg`, `--tc-menu-padding`, `--tc-menu-radius`, `--tc-menu-shadow`, `--tc-radius-2xl`, `--tc-radius-lg`, `--tc-radius-md`, `--tc-shadow-control`, `--tc-space-0-5`, `--tc-space-1`, `--tc-space-1-5`, `--tc-space-10`, `--tc-space-12`, `--tc-space-2`, `--tc-space-2-5`, `--tc-space-3`, `--tc-space-3-5`, `--tc-space-4`, `--tc-space-4-5`, `--tc-space-5`, `--tc-space-6`, `--tc-space-7`, `--tc-space-8`, `--tc-status-danger-bg`, `--tc-status-danger-border`, `--tc-status-danger-fg`, `--tc-status-success-bg`, `--tc-status-success-border`, `--tc-status-success-fg`, `--tc-surface-on-tray`, `--tc-surface-overlay`, `--tc-surface-raised`, `--tc-surface-tray`, `--tc-text-muted`, `--tc-text-placeholder`, `--tc-text-primary`, `--tc-text-secondary`, `--tc-tracking-tight`, `--tc-tray-inset`, `--tc-tray-radius`, `--tc-z-dropdown`

#### Functions

*Exported from the module next to the element.*

| Function | Description |
| --- | --- |
| `directoryCategoryIcons: object` | The category icons the default categories use |
| `defaultDirectoryCategories: DirectoryCategory[]` | The default categories: Essentials, All apps and eleven kinds |
| `defaultDirectoryApps: DirectoryApp[]` | The default apps: twenty-odd popular integrations |

## Frameworks

*The site shows these one framework at a time, behind tabs; here they're all written out. [Set-up for each framework](../foundations/frameworks.md)*

### Set-up

- **HTML:** Import the module once – it registers the tag – and load `@adamstavely/trenchcoat/tokens.css`. Nothing else to set up.
- **React / Next.js:** The wrappers in `@adamstavely/trenchcoat/react` take React props and callbacks. In Next.js (App Router) they render on the client only: use them from a `"use client"` file.
- **Vue / Nuxt:** Tell the template compiler that `tc-` tags are custom elements: `compilerOptions.isCustomElement` in the Vue plugin, or `vue.compilerOptions` in `nuxt.config.ts`.
- **Angular:** Import the element's directive from its own entry point, `@adamstavely/trenchcoat/angular/<name>` (it loads that element only, so a lazy route keeps it), into the component's `imports` – no `CUSTOM_ELEMENTS_SCHEMA`. The directive registers the tag, and strict templates check every binding and event.
- **Svelte:** Import the module in the component's script. Svelte sets a property when the element has one, so lists and objects pass as they are.

### Data properties

*Lists, objects and functions are properties, not attributes – bind them as properties:*

| Property | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- |
| `apps` | `el.apps = …;` | `<… apps={…} />` | `<tc-app-directory :apps="…">` | `<tc-app-directory [apps]="…">` | `<tc-app-directory {apps}>` |
| `categories` | `el.categories = …;` | `<… categories={…} />` | `<tc-app-directory :categories="…">` | `<tc-app-directory [categories]="…">` | `<tc-app-directory {categories}>` |
| `connected` | `el.connected = …;` | `<… connected={…} />` | `<tc-app-directory :connected="…">` | `<tc-app-directory [connected]="…">` | `<tc-app-directory {connected}>` |
| `onToggle` | `el.onToggle = …;` | `<… onToggle={…} />` | `<tc-app-directory :onToggle="…">` | `<tc-app-directory [onToggle]="…">` | `<tc-app-directory {onToggle}>` |

*Also attributes: `heading`, `subtitle`, `learn-more-href` – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-connected-change` | Yes | `el.addEventListener("tc-connected-change", (e) => …)` | `ref.current.addEventListener("tc-connected-change", …)` | `@tc-connected-change="…"` | `(tc-connected-change)="…($event)"` | `el.addEventListener("tc-connected-change", …)` |
| `tc-learn-more` | Yes | `el.addEventListener("tc-learn-more", (e) => …)` | `onTcLearnMore={…}` | `@tc-learn-more="…"` | `(tc-learn-more)="…($event)"` | `el.addEventListener("tc-learn-more", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `connected` itself unless a listener calls `preventDefault()` on `tc-connected-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-app-directory id="app-directory"></tc-app-directory>

<script type="module">
  import "@adamstavely/trenchcoat/app-directory";

  const el = document.querySelector("#app-directory");
  el.addEventListener("tc-connected-change", (e) => {
    e.preventDefault(); // the element keeps its connected…
    if (allowed(e.detail.connected)) el.connected = e.detail.connected; // …until the app sets it
  });
  const allowed = (next) => true; // your rule
</script>
```

#### React / Next.js

*The wrapper doesn't take this value with a callback of its own – see the props below, or use the element through a ref.*

#### Vue / Nuxt

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import "@adamstavely/trenchcoat/app-directory";
import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";

const props = defineProps<{ initial: TcAppDirectory["connected"] }>();
const connected = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onConnectedChange = (e: CustomEvent<{ connected: TcAppDirectory["connected"] }>) => {
  e.preventDefault();
  connected.value = e.detail.connected;
};
</script>

<template>
  <tc-app-directory :connected="connected" @tc-connected-change="onConnectedChange"></tc-app-directory>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { AppDirectory } from "@adamstavely/trenchcoat/angular/app-directory";
import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";

@Component({
  selector: "app-controlled-app-directory",
  imports: [AppDirectory],
  template: `<tc-app-directory [connected]="connected()" (tc-connected-change)="onConnectedChange($event)"></tc-app-directory>`,
})
export class ControlledAppDirectory {
  readonly initial = input.required<TcAppDirectory["connected"]>();
  readonly connected = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onConnectedChange(e: CustomEvent<{ connected: TcAppDirectory["connected"] }>) {
    e.preventDefault();
    this.connected.set(e.detail.connected);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/app-directory";
  import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";

  let { initial }: { initial: TcAppDirectory["connected"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let connected = $derived(initial);
  let el: TcAppDirectory;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      connected = (e as CustomEvent<{ connected: TcAppDirectory["connected"] }>).detail.connected;
    };
    el.addEventListener("tc-connected-change", on);
    return () => el.removeEventListener("tc-connected-change", on);
  });
</script>

<tc-app-directory bind:this={el} {connected}></tc-app-directory>
```

### Slots and children

No slots: everything it shows comes from its properties.

### Server rendering

- **HTML:** Server-rendered HTML can contain the tag; it upgrades when the module loads in the browser. Set properties from script after that – there's no server rendering of the element's own content in this version.
- **React / Next.js:** No server rendering in this version. In Next.js, load the component with `dynamic(() => import("./…"), { ssr: false })` from a `"use client"` file, with a placeholder the size of the component so the page doesn't shift (`examples/next`).
- **Vue / Nuxt:** In Nuxt, import the module from a client-only plugin (`plugins/trenchcoat.client.ts`) and wrap the tag in `<ClientOnly>` (`examples/nuxt`).
- **Angular:** Angular SSR imports the directive as it is – every module loads in Node without a DOM. The server sends the tag and its attributes, and the element renders when it upgrades on the client; if hydration reports a mismatch inside it, add `ngSkipHydration` to the component that holds it. To keep its code out of the server bundle, put it in a `@defer` block. (`examples/angular` renders on the client.)
- **Svelte:** In SvelteKit, import the module in `onMount` or behind `browser` from `$app/environment`; the server sends the bare tag. (`examples/svelte` is client-only.)

### TypeScript

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-app-directory")` returns a `TcAppDirectory` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";`
- **React / Next.js:** Props: `import type { AppDirectoryProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof AppDirectory>`. The element class, for refs: `import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcAppDirectory["apps"]` with `import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";`
- **Angular:** The directive types the template: `[apps]` takes `TcAppDirectory["apps"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcAppDirectory } from "@adamstavely/trenchcoat/app-directory";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading, and the region's name – "Integrations" by default |
| `apps` | `DirectoryApp[]` | The apps – logos can be React nodes |
| `categories` | `DirectoryCategory[]` | The categories in the side list – icons can be React nodes |
| `connected` | `string[]` | Ids of the connected apps (controlled). Leave both unset to start from each app's `connected` |
| `defaultConnected` | `string[]` | The connected ids at first, when `connected` isn't set |
| `onConnectedChange` | `(connected: string[]) => void` | Called with the new list once an app is connected or disconnected |
| `onToggle` | `(app: DirectoryApp, connected: boolean) => void \| Promise<unknown>` | Called when a visitor connects or disconnects an app; return a promise for the real work (e.g. an OAuth round trip): the card shows Connecting… until it settles, and a rejection leaves the app as it was with an error |

*Renamed or hidden on the wrapper: `heading`, `apps`, `categories`, `connected`, `onToggle`, `children`*

## Accessibility

Follows the WAI-ARIA [Menu button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/).

### Keyboard

| Key | What it does |
|---|---|
| Tab | Moves through the search field, the filter, the categories and each card's Connect button |
| Enter / Space | Picks a category, connects or disconnects an app, opens the filter menu |
| ↓ / ↑ | In the filter menu: moves between All apps, Connected and Not connected |
| Home / End | In the filter menu: moves to the first or last option |
| Escape | Closes the filter menu and returns focus to its trigger |

When a card or the empty state goes away under focus – after a filter, Clear search or View all – focus moves to the
next card's Connect button or to the control that replaced it, never to the page.

### Screen readers

The element is a region named by the heading. Categories are a navigation landmark, and the current one is
`aria-current`. Each Connect button is named by its visible words plus the app – "Connect Notion", "Connected
Slack" – so voice control matches what's on screen. A Connecting… button is `aria-disabled`. A failed attempt is an
alert. One status region, there from the start, announces each change: "Slack connected".

### Every piece

- Passes axe (WCAG 2.2 A and AA) light and dark, in Chromium, Firefox and WebKit.
- Forced colours (Windows High Contrast): controls keep a system-colour border, selection is Highlight, focus shows an outline.
- Reduced motion: animations stop or shorten under `prefers-reduced-motion`.
- Not yet tested with a screen reader by a person (VoiceOver, NVDA).

## Browser support

| Browser | Works fully from | Set by |
| --- | --- | --- |
| Chrome / Edge | **123** | light-dark() |
| Firefox | **121** | :has() |
| Safari (macOS) | **17.5** | light-dark() |
| Safari (iOS, iPadOS) | **17.5** | light-dark() |

*Tested in Chromium 156, Firefox 157 and WebKit 27.2 – the engines behind Chrome and Edge, Firefox, and Safari – where every element's tests and axe checks run (Playwright 1.64.0). The versions come from the platform features the piece uses, from MDN's browser-compat-data; [how they're worked out](../foundations/browser-support.md).*

### Features it needs

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Why |
| --- | --- | --- | --- | --- | --- | --- |
| light-dark() | 123 | 120 | 17.5 | 17.5 | itself, tokens.css | Every colour token is a light / dark pair; without it no colour token resolves. |
| color-mix() | 111 | 113 | 16.2 | 16.2 | button, tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | itself | Components adapt to the width they're given, not the window's. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, button, internal/kit | Focus rings for keyboard users. |
| :has() | 105 | 121 | 15.4 | 15.4 | button | Layout and state that depend on what's inside a part (an icon present, a focused field). |
| inset | 87 | 66 | 14.1 | 14.1 | button | – |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, button, internal/base, tokens.css | Every rule is keyed on :where() so the page can override it. |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | itself, button | – |
| IntersectionObserver | 51 (Edge 15) | 55 | 12.1 | 12.2 | internal/controllers | – |
| CSS masks (with the -webkit- prefix) | Any (Edge 79) | 53 | 4 | 3.2 | button | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| scrollbar-width | 121 | 64 | 18.2 | 18.2 | itself | Scrollbars keep the browser's default width. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/card-head, internal/kit, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-11-16 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This piece alone** | 55.0 KB | 19.5 KB |
| Lit · the library every element is built on, the parts it uses | 20.8 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 2.3 KB | – |
| `internal/base` · Shared Trenchcoat code | 1.8 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/safe-url` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/safe-media` · Shared Trenchcoat code | 0.1 KB | – |
| [button](../components/button.md) · Element it renders | 12.7 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **76.3 KB** | **25.1 KB** |
| With Lit – the first component on a page | 98.1 KB | 32.0 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **2.0 ms** | default properties, 256 DOM nodes – to layout, median of 7 |
| Typical update | **0.3 ms** | re-render with the same data |
| First on the page | 14 ms | default properties; includes adding its CSS to the document |

*Render budget (smoke test, the gallery demo over 5 simulated seconds): 1 React commits (standard), with 30 % headroom. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame, cancelled`.
- Timers: `setTimeout`.
- 4 infinite CSS animations.
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver`, `ResizeObserver` (button), `MutationObserver` (button), `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `IntersectionObserver` (internal/controllers – OffScreenController).
- Listens on the page: `window pointerdown`.
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Write descriptions as what the integration does for the team, in one sentence: "Link pull requests and see deploy
  status next to every task."
- Name the vendor as the company, not a product line.
- Keep `essential` for the handful most teams want – Essentials is the first view.
- Throw from `onToggle` (or reject its promise) with a message people can act on: "Slack said no – ask an admin to
  allow the app."

## Do and don't

### Do

- Return a promise from `onToggle` for the real authorization, so the card stays pending and failures show.
- Control `connected` from your data once connections live on the server.
- Give logos as small square SVGs; brand colours go in `tile`.

### Don't

- Don't use it for a handful of choices – a short list or `integration-picker` is quicker.
- Don't write long descriptions – the card clamps them to two lines.
- Don't rename "Connect" to marketing copy – the button's words are its name.

## Related

- [Integration Picker](../components/integration-picker.md) – Integrations page of a command menu – search, a list of services and the picked one with its connection on two tiles
- [Integration Settings](../components/integration-settings.md) – Settings card for a connected service – on/off switch, API key, validated site address, time zone and a save bar
- [Provider connection](../components/provider-connection.md) – A model provider connection read as a path – endpoint, credential, deployment – with each hop's health from an app-run test, the last check and the models it reports
- [MCP connection manager](../components/mcp-connection-manager.md) – MCP servers at a glance – status and what each exposes; add one (transport, auth, test), inspect its tools, resources and prompts, connect, retry and remove

## Changelog

- All 18 blocks are now elements – `tc-agent-gallery`, `tc-ai-side-pane`, `tc-ai-workspace`, `tc-app-directory`, `tc-client-context`, `tc-evidence-gallery`, `tc-header-nav`, `tc-invoice-credit`, `tc-kpi-board`, `tc-logo-marquee`, `tc-metrics-dashboard`, `tc-oversight-home`, `tc-pricing-plans`, `tc-publish-readiness`, `tc-red-team-finding`, `tc-task-board`, `tc-testimonial-wall`, `tc-uncertainty-mix` – so Angular (`trenchcoat/angular`), Vue, Svelte, plain HTML and generative UI get them like any component, with docs pages.
