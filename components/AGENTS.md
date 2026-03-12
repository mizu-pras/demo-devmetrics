# AGENTS.md - components/

Scope: Reusable UI under `components/charts` and `components/layout`.

## Component boundaries
- Keep chart components in `components/charts/` as reusable wrappers, not page-specific containers.
- Keep global shell/navigation controls in `components/layout/` (`Sidebar`, `Topbar`, `DateRangePicker`).
- Preserve PascalCase filenames and matching component names.
- Use named exports from component modules.

## Styling and class rules
- Use Tailwind classes with project tokens and HSL CSS vars (example: `hsl(var(--primary))`).
- Do not introduce a `cn()` helper; follow existing inline array/join class merge pattern.
- Keep loading and empty states visually consistent with existing dashboard cards.

## Chart-specific guidance
- Maintain `loading` prop behavior on all chart wrappers (`MetricCard`, `LineChart`, `BarChart`, `HeatmapChart`).
- Keep Recharts usage inside responsive containers to avoid dashboard overflow.
- Accept pre-shaped data via props; avoid embedding server calls inside chart components.
- Keep tooltip/legend formatting consistent across chart types where metrics are comparable.
- Avoid hardcoding colors that bypass CSS variable theme tokens.

## Layout component guidance
- `DateRangePicker` is tied to global date-range context; do not fork private date state in sibling layout components.
- `Sidebar` and `Topbar` should remain navigation chrome, not data-fetching components.
- Preserve mobile behavior and collapse rules when changing nav structures.

## Change checklist for components/
- Confirm new/changed components still compile with strict TypeScript props.
- Confirm chart `loading` skeleton path remains available.
- Confirm responsive behavior in both desktop dashboard grid and narrow mobile widths.
- Confirm exports remain named and discoverable by existing imports.

## Common pitfalls to avoid
- Mixing data-fetch logic into presentational chart/layout components.
- Breaking class merge conventions by introducing utility abstractions not used elsewhere.
- Regressing responsiveness by removing `ResponsiveContainer` patterns.
- Introducing one-off visual tokens instead of existing HSL CSS variables.
