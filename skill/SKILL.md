---
name: pinterest-ui-research
description: "Use when creating, redesigning, or replicating a UI/UX interface from Pinterest visual references via the pinterest-ui-research MCP server. Pulls user-selected UI references from PinScope UI, dissects every visual detail into a reusable JSON UI specification (pinterest_save_ui_spec), and translates the reference faithfully into production interface code."
metadata:
  category: ui-engineering
  mcp_server: pinterest-ui-research
  version: "3.0.0"
---

# Pinterest UI Research — Reference-to-Interface Replication Skill

This skill teaches AI agents how to **create production UI/UX interfaces by faithfully replicating real Pinterest design references** selected by the user in **PinScope UI** (connected over the `pinterest-ui-research` MCP server).

PinScope UI is the user's control panel for curating references and watching your research live. **Your job when this skill is active is to build interfaces that match the chosen reference's exact visual craft, structure, palette, typography, spacing, and tactile polish.**

---

## Core Workflow: Reference -> JSON Spec -> Faithful Interface

### Phase 1 — Acquire the Visual Reference (MCP)
1. **Always call `pinterest_get_selected_references` first.**
   - Inspect `references` and `pendingSpecRequests`.
   - If the user selected one or more references in PinScope UI, treat those exact references (their `imageUrl`, `dominantColor`, `note`, `tags`, and any existing `uiSpec`) as your primary visual contract.
2. **Search Pinterest only if no reference is selected or more angles are needed.**
   - Call `pinterest_search_ui` with concrete interface terms (`"obsidian dark dashboard sidebar ui"`, `"anodized metal floating command bar"`, `"editorial fintech mobile cards"` — never vague hype words).
   - Call `pinterest_inspect_pin` with a concise design reason so the user sees what you are evaluating.
   - Bookmark only the strongest 1 to 3 pins via `pinterest_select_reference`.

### Phase 2 — Visual Dissection & Bidirectional JSON Spec (`pinterest_save_ui_spec`)
When a selected reference does not yet have a `uiSpec` (or is listed in `pendingSpecRequests`), inspect the reference image visually and extract **every structural and visual detail**, then call **`pinterest_save_ui_spec`** to persist the JSON blueprint back into PinScope UI for reuse:

```json
{
  "referenceName": "Descriptive title of the UI pattern",
  "styleDirection": {
    "character": ["concrete", "material", "adjectives"],
    "theme": "dark | light",
    "density": "compact | balanced | spacious",
    "signatureDetail": "The single craft detail that defines this interface"
  },
  "palette": {
    "surfaceDeep": "#0a0a0b",
    "surfacePage": "#0e0e10",
    "surfaceCard": "#141416",
    "surfaceRaised": "#1c1c1f",
    "borderHairline": "rgba(255,255,255,0.07)",
    "rimHighlight": "rgba(255,255,255,0.22)",
    "textPrimary": "#f4f4f5",
    "textSecondary": "#a1a1aa",
    "textMuted": "#6e6e77",
    "accent": "#3b82f6",
    "semanticPositive": "#4ade80",
    "semanticNegative": "#ef4444"
  },
  "typography": {
    "interfaceFamily": "Inter / SF Pro Display",
    "monoFamily": "JetBrains Mono",
    "weights": [400, 500, 600],
    "scale": {
      "pageTitle": "24px / 1.2 / 500",
      "sectionTitle": "15px / 1.3 / 500",
      "body": "14px / 1.5 / 400",
      "meta": "12px / 1.3 / 400 tabular-nums"
    },
    "rules": [
      "Sentence case everywhere",
      "Use tabular-nums on all metrics, counters, and tables",
      "Hierarchy comes from size and contrast, not 800-weight bold headings"
    ]
  },
  "layout": {
    "shell": "Exact layout architecture (e.g., collapsible sidebar + inset rounded main sheet, or floating command capsule)",
    "spacingGrid": "4px base scale (4, 8, 12, 16, 20, 24, 32)",
    "radii": {
      "control": "8px",
      "card": "14px",
      "pill": "9999px",
      "panel": "16px"
    }
  },
  "components": [
    {
      "name": "Component name",
      "anatomy": "Exact element order, icon sizes, paddings, borders, and alignment",
      "surface": "Background fill, directional sheen, hairline border, or shadow",
      "states": "Default, hover, active, focus, and loading skeleton behavior"
    }
  ],
  "motion": {
    "easing": "cubic-bezier(0.22, 1, 0.36, 1)",
    "feedbackDuration": "150ms",
    "entranceDuration": "280ms",
    "rules": ["Press scale 0.97", "Animate only opacity, transform, color, and border"]
  },
  "implementationChecklist": [
    "Concrete verification check 1",
    "Concrete verification check 2"
  ]
}
```

### Phase 3 — Faithful Interface Implementation (Pixel & Craft Discipline)
When building the user's interface from the reference + JSON spec:

1. **Reproduce the Reference's Exact Surface Hierarchy**
   - Match the real background-to-card-to-raised contrast steps from the reference (`surfaceDeep` -> `surfacePage` -> `surfaceCard` -> `surfaceRaised`).
   - Replicate subtle lighting cues (1px top hairline highlights, directional specular rims on anodized/glass controls, inset sheets, or soft neutral elevation shadows).
   - Never substitute a generic template palette or purple-to-blue gradients.

2. **Match Proportions, Density, and Geometry**
   - Respect the reference's exact proportions: sidebar width, row height (32px–36px nav rows, 44px–48px table rows, 64px floating capsules), card padding (16px–24px), and nested border radii (`innerRadius = max(4, outerRadius - padding)`).
   - Align every icon in a single vertical column using one consistent line icon set (`lucide-react`, 16px–20px, `strokeWidth={1.5}`).

3. **Typography & Copy Restraint**
   - Match the reference's type rhythm: clean sentence case, no uppercase wide-tracked labels, no exclamation marks or hype copy, no emojis as UI icons.
   - Use `tabular-nums` for every figure, badge count, price, and timestamp.

4. **States, Loading, and Tactile Motion**
   - Include real interactive states (hover surface step, `active:scale-[0.97]` press feedback, keyboard focus ring, and matching monochrome skeleton loaders during async fetches).
   - Use one smooth easing curve (`cubic-bezier(0.22, 1, 0.36, 1)`), 150ms for feedback, 260ms–320ms for entrances. Zero bouncy springs or looping `animate-pulse` decorations.

5. **Adapt Content, Preserve Craft**
   - Keep the user's real product name, data, and features — never copy another brand's logo or placeholder lorem ipsum — while reproducing the reference's exact visual language, layout rhythm, and component craft.

---

## MCP Tools Quick Reference

| Tool | Role |
| --- | --- |
| `pinterest_get_selected_references` | Read user-selected references, notes, `pendingSpecRequests`, and saved `uiSpec` JSON |
| `pinterest_save_ui_spec` | Persist your extracted JSON UI specification back onto a reference in PinScope UI |
| `pinterest_search_ui` | Search Pinterest live for additional UI references |
| `pinterest_inspect_pin` | Log pin inspection reasoning live to the user's panel |
| `pinterest_select_reference` | Save a discovered pin to Selected References |
| `pinterest_remove_reference` | Remove a pin from Selected References |
| `pinterest_get_boards` | List user's Pinterest boards (when API v5 OAuth is connected) |
| `pinterest_get_session_status` | Inspect session status and recent research events |
