---
documentationVersion: 1
visuallyjsVersion: 2
ready: true
---

# AV Schematic in vanilla TypeScript

Build audiovisual wiring diagrams with a searchable library of devices, custom device templates, connector compatibility validation, automatic cable styling by signal type, editable orthogonal cable routing and DXF export for CAD applications.

> **For coding agents.** This guide explains how the starter works and where to make changes. If you already have it running, jump to [Architecture](#architecture).

## Architecture

`Workspace` brings the device library, surface and property panes together. `createEditor` coordinates selection and keeps reusable library templates separate from device instances on the drawing.

[App.ts](src/App.ts) calls `createEditor` once per workspace and passes it a redraw callback. The resulting `readEditor` function supplies the latest values to `draw`. The editor can update a form without replacing the surface that owns the current selection.

## Project structure

- [main.ts](src/main.ts) starts the app in the page root.
- [App.ts](src/App.ts) composes the controls and views.
- [diagram.ts](src/diagram.ts) creates the surface in `canvas` and queues dependent tools with `whenReady`.
- [dom.ts](src/dom.ts) builds elements with `domElement` and attaches native event handlers.
- [editor.ts](src/editor.ts) coordinates device selection, library storage and export.

## Initialisation

[Vite](vite.config.ts) loads [main.ts](src/main.ts) through [index.html](index.html). The entry point imports the styles and uses `append` from [dom.ts](src/dom.ts) to mount `App` on the `app` element. The `canvas` helper queues a microtask and checks that its host is connected before mounting the surface. `createSurface` binds the model and rendering options to that element. The [sample data](public/dataset.json) is served at `/dataset.json`.

## Data model

The [sample dataset](public/dataset.json) includes these fields on its first node.

```json
{
  "id": "mic-1",
  "left": 60,
  "top": 60,
  "type": "device",
  "deviceId": "MIC-1"
}
```

The graph uses `id` for connections and `deviceId` for the equipment designation. Keep the internal id stable when renumbering equipment. The position belongs to the placed instance.

## Rendering

[Device.ts](src/Device.ts) renders equipment. The workspace builds form fields with `domElement` and sends changes back through the editor. When editing a port, check both the device form and the cable endpoint on the canvas.

## User interactions

Select a device and open Properties. The button calls `setPropertiesOpen` and updates both the expanded state and the pane visibility. Editing the placed device routes changes to `updateNode` on the model. Editing a library template changes the reusable definition instead.

## Custom functionality

`saveTemplate` updates the reusable library. The editor persists library entries in browser storage, separately from the graph. `downloadDxf` uses text measurements to place port labels in the exported drawing.

## Extending the application

Renumber the first microphone in [dataset.json](public/dataset.json) by editing `deviceId`. Reload and inspect the new designation. Check that the microphone still occupies its original position and that its cable endpoints remain attached.

## Related documentation

See [Building a rich content app](https://visuallyjs.com/docs/apps/building-an-app?lib=vanilla) for component setup and [Adding interactivity](https://visuallyjs.com/docs/apps/adding-interactivity?lib=vanilla) for event handling.
