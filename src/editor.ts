import { getSurface, whenReady, vertexTemplate } from './diagram'
import {
  Port,
  uuid,
  EVENT_DESELECT,
  EVENT_SELECT,
  EVENT_SELECTION_CLEARED,
  EVENT_EDGE_REMOVED,
  EVENT_NODE_REMOVED,
  EVENT_CANVAS_CLICK,
  EVENT_EDGE_CLICK,
  EVENT_VERTEX_TAP,
  EVENT_DATA_LOAD_END,
  CONNECTOR_TYPE_ORTHOGONAL,
  PLUGIN_TYPE_KEYBOARD_SHORTCUTS,
  PLUGIN_TYPE_LINE_CROSSINGS,
} from '@visuallyjs/browser-ui'
import { Device } from './Device'
import edgeMappings from './edge-mappings'
import { DEVICE_LIBRARY, createBlankTemplate } from './devices'
import { Exporter } from '@visuallyjs/browser-ui-export'
import {
  SIGNAL_TYPES,
  CONNECTOR_TYPES,
  CONNECTOR_TO_SIGNAL,
  DEVICE_TYPES,
  generateCableId,
  generateDeviceId,
} from './definitions'
export const grid = {
  width: 20,
  height: 20,
}
export const surfaceOptions = {
  zoomToFit: true,
  plugins: [PLUGIN_TYPE_KEYBOARD_SHORTCUTS, PLUGIN_TYPE_LINE_CROSSINGS],
  edges: {
    activeFiltering: true,
    allowLoopback: true,
    connector: {
      type: CONNECTOR_TYPE_ORTHOGONAL,
      options: {
        cornerRadius: 4,
        stub: 20,
      },
    },
    editable: true,
    detachable: true,
    allowUnattached: true,
    propertyMappings: edgeMappings(),
    types: {
      default: {
        overlays: [
          {
            type: 'Label',
            options: {
              id: 'cable-start-label',
              location: 0.2,
              label: '{{cableId}}',
            },
          },
          {
            type: 'Label',
            options: {
              id: 'cable-end-label',
              location: 0.8,
              label: '{{cableId}}',
            },
          },
        ],
      },
    },
  },
  vertices: {
    nodeTypes: {
      device: {
        template: vertexTemplate('app-editor-1', Device),
      },
    },
  },
}
function portSpec(port) {
  const parentData = port.getParent()?.data
  return parentData?.ports?.find((p) => p.id === port.id) ?? port.data
}
function canConnect(source, target) {
  if (source === target) return false
  if (source instanceof Port && target instanceof Port) {
    if (source.getParent() === target.getParent()) return false
    const src = portSpec(source)
    const tgt = portSpec(target)
    if (!src || !tgt) return false
    if (src.direction !== 'output' || tgt.direction !== 'input') return false
    if (src.connectorType !== tgt.connectorType) return false
  }
  return true
}
export const modelOptions = {
  beforeStartConnect: (source) => {
    if (source instanceof Port) {
      const connectorType = portSpec(source)?.connectorType
      const cableType = connectorType ? CONNECTOR_TO_SIGNAL[connectorType] : undefined
      if (cableType)
        return {
          cableType,
        }
    }
    return true
  },
  beforeConnect: (source, target) => canConnect(source, target),
  beforeMoveConnection: (source, target) => canConnect(source, target),
  nodeFactory: (model, _type, data, complete) => {
    const device = data
    complete({
      ...data,
      id: uuid(),
      deviceId: generateDeviceId(device.category, model),
    })
    return true
  },
  edgeFactory: (model, _type, data, complete) => {
    const cable = data
    complete({
      ...data,
      type: 'cable',
      cableId: cable.cableId || generateCableId(model),
    })
    return true
  },
}
const LIBRARY_STORAGE_KEY = 'av-schematic-library'
function loadLibrary() {
  try {
    const raw = localStorage.getItem(LIBRARY_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Ignore malformed or unavailable localStorage and fall back to defaults.
  }
  return structuredClone(DEVICE_LIBRARY)
}
import { connected } from './dom'
export function createEditor(url, redraw) {
  let library = loadLibrary()
  function setLibrary(next) {
    const value = typeof next === 'function' ? next(library) : next
    if (!Object.is(library, value)) {
      library = value
      redraw()
    }
  }
  let libraryOpen = true
  function setLibraryOpen(next) {
    const value = typeof next === 'function' ? next(libraryOpen) : next
    if (!Object.is(libraryOpen, value)) {
      libraryOpen = value
      redraw()
    }
  }
  let propertiesOpen = true
  function setPropertiesOpen(next) {
    const value = typeof next === 'function' ? next(propertiesOpen) : next
    if (!Object.is(propertiesOpen, value)) {
      propertiesOpen = value
      redraw()
    }
  }
  let dark = (() => localStorage.getItem('av-schematic-theme') === 'dark')()
  function setDark(next) {
    const value = typeof next === 'function' ? next(dark) : next
    if (!Object.is(dark, value)) {
      dark = value
      redraw()
    }
  }
  let query = ''
  function setQuery(next) {
    const value = typeof next === 'function' ? next(query) : next
    if (!Object.is(query, value)) {
      query = value
      redraw()
    }
  }
  let activePortTab = 'input'
  function setActivePortTab(next) {
    const value = typeof next === 'function' ? next(activePortTab) : next
    if (!Object.is(activePortTab, value)) {
      activePortTab = value
      redraw()
    }
  }
  let draft = null
  function setDraft(next) {
    const value = typeof next === 'function' ? next(draft) : next
    if (!Object.is(draft, value)) {
      draft = value
      redraw()
    }
  }
  let draftId = null
  function setDraftId(next) {
    const value = typeof next === 'function' ? next(draftId) : next
    if (!Object.is(draftId, value)) {
      draftId = value
      redraw()
    }
  }
  let selection: Record<string, any> = {}
  function setSelection(next) {
    const value = typeof next === 'function' ? next(selection) : next
    if (!Object.is(selection, value)) {
      selection = value
      redraw()
    }
  }
  let collapsedCategories = (() => new Set())()
  function setCollapsedCategories(next) {
    const value = typeof next === 'function' ? next(collapsedCategories) : next
    if (!Object.is(collapsedCategories, value)) {
      collapsedCategories = value
      redraw()
    }
  }
  // PaletteComponent captures its data generator when it attaches.
  const currentLibrary = {
    current: library,
  }
  const host = document.body
  let started = false
  function read() {
    currentLibrary.current = library
    connected(host, () => {
      try {
        localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(library))
      } catch {
        // Ignore storage quota or private-mode errors.
      }
    })
    if (!started)
      whenReady(() =>
        connected(host, () => {
          if (!getSurface() || !getSurface()?.model) return
          getSurface().setGrid(grid)
          function sync(openProperties) {
            if (!getSurface() || !getSurface()?.model) return
            const current = getSurface()?.model.getSelection()
            const nodes = current.getNodes()
            const edges = current.getEdges()
            const node = nodes.length === 1 && !edges.length ? nodes[0] : undefined
            const edge = edges.length === 1 && !nodes.length ? edges[0] : undefined
            setSelection({
              node,
              edge,
              device: node && {
                ...node.data,
              },
              cable: edge && {
                ...edge.data,
              },
            })
            if (openProperties && (nodes.length || edges.length)) setPropertiesOpen(true)
            const connected = new Set([
              ...nodes.flatMap((item) => item.getAllEdges().map((cable) => cable.id)),
              ...edges.map((item) => item.id),
            ])
            for (const element of getSurface().getContainer().querySelectorAll('[data-vjs-edge]')) {
              element.classList.toggle(
                'av-connected-cable',
                connected.has(element.getAttribute('data-vjs-edge') ?? ''),
              )
            }
          }
          const onSelect = () => sync(true)
          const onChange = () => sync(false)
          const onEdge = ({ obj }) => getSurface()?.model.setSelection(obj)
          const onVertex = ({ obj }) =>
            getSurface()?.model.setSelection(obj instanceof Port ? obj.getParent() : obj)
          const onCanvas = () => getSurface()?.model.clearSelection()
          const selectionEvents = [EVENT_SELECT, EVENT_DESELECT, EVENT_SELECTION_CLEARED]
          const changeEvents = [
            EVENT_NODE_REMOVED,
            EVENT_EDGE_REMOVED,
            'node:updated',
            'edge:updated',
            'edge:added',
            EVENT_DATA_LOAD_END,
          ]
          selectionEvents.forEach((event) => getSurface()?.model.bind(event, onSelect))
          changeEvents.forEach((event) => getSurface()?.model.bind(event, onChange))
          getSurface().bind(EVENT_EDGE_CLICK, onEdge)
          getSurface().bind(EVENT_VERTEX_TAP, onVertex)
          getSurface().bind(EVENT_CANVAS_CLICK, onCanvas)
          onChange()
          return () => {
            selectionEvents.forEach((event) => getSurface()?.model.unbind(event, onSelect))
            changeEvents.forEach((event) => getSurface()?.model.unbind(event, onChange))
            getSurface().unbind(EVENT_EDGE_CLICK, onEdge)
            getSurface().unbind(EVENT_VERTEX_TAP, onVertex)
            getSurface().unbind(EVENT_CANVAS_CLICK, onCanvas)
          }
        }),
      )
    if (!started)
      whenReady(() =>
        connected(host, () => {
          if (!getSurface()?.model) return
          const request = new AbortController()
          async function load() {
            try {
              const response = await fetch(url, {
                signal: request.signal,
              })
              if (!response.ok) throw new Error(`HTTP ${response.status}`)
              const data = await response.json()
              if (!request.signal.aborted)
                getSurface()?.model?.load({
                  data,
                  incremental: false,
                })
            } catch (error) {
              if (!request.signal.aborted) console.error('Could not load schematic dataset', error)
            }
          }
          void load()
          return () => request.abort()
        }),
      )
    started = true
    const groups = new Map()
    for (const item of library) {
      const key = item.template.category?.trim() || ''
      const items = groups.get(key) ?? []
      items.push(item)
      groups.set(key, items)
    }
    const categoryKeys = new Set([...DEVICE_TYPES.map((type) => type.name), ...groups.keys()].filter(Boolean))
    const libraryGroups = [...categoryKeys, ''].flatMap((key) => {
      const items = groups.get(key)
      const label = key ? key.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()) : 'Other'
      return items
        ? [
            {
              key,
              label,
              items,
            },
          ]
        : []
    })
    function setCategoryOpen(key, open) {
      setCollapsedCategories((previous) => {
        if (previous.has(key) === !open) return previous
        const next = new Set(previous)
        if (open) next.delete(key)
        else next.add(key)
        return next
      })
    }
    const searchQuery = query.trim()
    function filterLibrary(query) {
      if (!query) return []
      const matcher = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu')
      return library.flatMap((item) => {
        const { manufacturer, model } = item.template
        const matches = [manufacturer, model].map((text) => ({
          text,
          ranges: [...text.matchAll(matcher)],
        }))
        if (matches.every(({ ranges }) => ranges.length === 0)) return []
        const segments = []
        for (const [index, { text, ranges }] of matches.entries()) {
          if (index > 0)
            segments.push({
              text: ' ',
              match: false,
            })
          let end = 0
          for (const match of ranges) {
            if (match.index > end)
              segments.push({
                text: text.slice(end, match.index),
                match: false,
              })
            segments.push({
              text: match[0],
              match: true,
            })
            end = match.index + match[0].length
          }
          if (end < text.length)
            segments.push({
              text: text.slice(end),
              match: false,
            })
        }
        return [
          {
            item,
            segments,
          },
        ]
      })
    }
    const { node: selectedNode, edge: selectedEdge, device: selectedDevice, cable: selectedCable } = selection
    function editCable(changes) {
      if (selectedEdge) getSurface()?.model?.updateEdge(selectedEdge, changes)
    }
    function deleteCable() {
      if (selectedEdge) getSurface()?.model?.removeEdge(selectedEdge)
    }
    function resetRouting() {
      if (selectedEdge) getSurface()?.clearPathEdits(selectedEdge)
    }
    function deleteDevice() {
      if (selectedNode) getSurface()?.model?.removeNode(selectedNode)
    }
    // PaletteComponent captures its data generator when it attaches.
    const paletteData = (element) => {
      const libraryId = element.getAttribute('data-library-id')
      const template = currentLibrary.current.find((item) => item.libraryId === libraryId)?.template
      return template ? structuredClone(template) : {}
    }
    function editTemplate(id = undefined) {
      setDraftId(id ?? null)
      const template = library.find((item) => item.libraryId === id)?.template
      setDraft(
        template
          ? {
              ...createBlankTemplate(),
              ...structuredClone(template),
            }
          : createBlankTemplate(),
      )
    }
    function saveTemplate() {
      if (!draft) return
      const libraryId = draftId ?? uuid()
      const entry = {
        libraryId,
        template: draft,
      }
      setLibrary((previous) =>
        draftId
          ? previous.map((item) => (item.libraryId === libraryId ? entry : item))
          : [...previous, entry],
      )
      setDraft(null)
    }
    function deleteTemplate() {
      setLibrary((previous) => previous.filter((item) => item.libraryId !== draftId))
      setDraft(null)
    }
    function editDevice(device, changes) {
      if (device === draft)
        setDraft({
          ...device,
          ...changes,
        })
      else if (selectedNode) getSurface()?.model?.updateNode(selectedNode, changes)
    }
    function editPort(device, port, changes) {
      editDevice(device, {
        ports: device.ports.map((item) =>
          item.id === port.id
            ? {
                ...item,
                ...changes,
              }
            : item,
        ),
      })
    }
    function addPort(device, direction = 'input') {
      editDevice(device, {
        ports: [
          ...device.ports,
          {
            id: uuid(),
            label: 'New port',
            direction,
          },
        ],
      })
    }
    function removePort(device, port) {
      const node = selectedNode
      if (device !== draft && node) getSurface()?.model.removePort(node, port.id)
      editDevice(device, {
        ports: device.ports.filter((item) => item.id !== port.id),
      })
    }
    function portsFor(device, direction) {
      return device.ports.filter((port) => port.direction === direction)
    }
    function onPortTabKey(event) {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      const next =
        event.key === 'Home'
          ? 'input'
          : event.key === 'End'
            ? 'output'
            : activePortTab === 'input'
              ? 'output'
              : 'input'
      setActivePortTab(next)
      const tabList = event.currentTarget
      tabList.querySelector('#port-tab-' + next)?.focus()
    }
    function movePort(device, port, offset, direction) {
      const ports = [...device.ports]
      const visible = direction ? portsFor(device, direction) : ports
      const index = ports.indexOf(port)
      const neighbor = visible[visible.indexOf(port) + offset]
      const other = ports.indexOf(neighbor)
      if (other < 0 || other >= ports.length) return
      ;[ports[index], ports[other]] = [ports[other], ports[index]]
      editDevice(device, {
        ports,
      })
    }
    function toggleTheme() {
      setDark(!dark)
      localStorage.setItem('av-schematic-theme', dark ? 'light' : 'dark')
    }
    function downloadDxf() {
      if (!getSurface()) return
      const measure = document.createElement('canvas').getContext('2d')
      const zoom = getSurface().getZoom()
      const { dxf, warnings } = new Exporter(getSurface()).exportDxf({
        units: 'mm',
        scale: 0.3,
        renderVertex: (vertex) => {
          if (vertex.kind !== 'node') return undefined
          const data = vertex.data
          const { width, height } = vertex.bounds
          const deviceRect = vertex.element.getBoundingClientRect()
          const artwork = []
          const outline = (x, y, w, h) => {
            artwork.push({
              type: 'polyline',
              closed: true,
              points: [
                {
                  x,
                  y,
                },
                {
                  x: x + w,
                  y,
                },
                {
                  x: x + w,
                  y: y + h,
                },
                {
                  x,
                  y: y + h,
                },
              ],
            })
          }
          outline(0, 0, width, height)
          artwork.push(
            {
              type: 'text',
              position: {
                x: 8,
                y: 19,
              },
              height: 14,
              text: data.deviceId,
            },
            {
              type: 'text',
              position: {
                x: 8,
                y: 35,
              },
              height: 12,
              text: [data.manufacturer, data.model].join(' '),
            },
          )
          for (const port of vertex.ports) {
            const details = (
              data.ports as Array<{
                id: string
                name: string
                label: string
                direction: string
                connectorType: string
              }>
            ).find((item) => item.id === port.id)
            if (!details) continue
            outline(port.x, port.y, port.width, port.height)
            const output = details.direction === 'output'
            const jack = vertex.element.querySelector(`[data-vjs-port="${CSS.escape(port.id)}"]`)
            const label = jack?.nextElementSibling
            const type = label?.querySelector('small')
            const labelRect = label?.getBoundingClientRect()
            const x = labelRect
              ? ((output ? labelRect.right : labelRect.left) - deviceRect.left) / zoom
              : output
                ? port.x - 6
                : port.x + port.width + 6
            const align = output ? 'end' : 'start'
            // CAD TEXT height measures capitals, while CSS font-size measures the em.
            const textGeometry = (element, fallbackSize, fallbackY) => {
              const node = element?.firstChild
              if (!element || node?.nodeType !== globalThis.Node.TEXT_NODE || !measure) {
                return {
                  height: fallbackSize * 0.72,
                  baseline: fallbackY,
                }
              }
              const style = getComputedStyle(element)
              measure.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
              const metrics = measure.measureText('H')
              const range = document.createRange()
              range.selectNodeContents(node)
              const rect = range.getBoundingClientRect()
              const baseline =
                (rect.top + rect.height / 2 - deviceRect.top) / zoom +
                (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2
              return {
                height: metrics.actualBoundingBoxAscent || fallbackSize * 0.72,
                baseline,
              }
            }
            const name = textGeometry(label, 11, port.y + 5)
            const connector = textGeometry(type, 10, port.y + 17)
            const connectorBaseline = Math.max(connector.baseline, name.baseline + connector.height + 2)
            artwork.push(
              {
                type: 'text',
                position: {
                  x,
                  y: name.baseline,
                },
                height: name.height,
                text: details.label,
                align,
              },
              {
                type: 'text',
                position: {
                  x,
                  y: connectorBaseline,
                },
                height: connector.height,
                text: details.connectorType ?? '',
                align,
              },
            )
          }
          return artwork
        },
      })
      if (warnings.length) console.warn('DXF export warnings', warnings)
      const url = URL.createObjectURL(
        new Blob([dxf], {
          type: 'application/dxf',
        }),
      )
      const link = document.createElement('a')
      link.href = url
      link.download = 'av-schematic.dxf'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
    return {
      libraryOpen,
      setLibraryOpen,
      propertiesOpen,
      setPropertiesOpen,
      dark,
      toggleTheme,
      query,
      setQuery,
      searchQuery,
      filteredLibrary: filterLibrary(searchQuery),
      draft,
      draftId,
      editTemplate,
      saveTemplate,
      deleteTemplate,
      discardTemplate: () => setDraft(null),
      libraryGroups,
      setCategoryOpen,
      isCategoryOpen: (key) => !collapsedCategories.has(key),
      paletteData,
      selectedDevice,
      selectedCable,
      editDevice,
      deleteDevice,
      editCable,
      deleteCable,
      resetRouting,
      editPort,
      addPort,
      movePort,
      removePort,
      portsFor,
      onPortTabKey,
      activePortTab,
      setActivePortTab,
      portTabs: ['input', 'output'],
      deviceTypes: DEVICE_TYPES,
      connectors: CONNECTOR_TYPES,
      signalTypes: SIGNAL_TYPES,
      downloadDxf,
    }
  }
  return read
}
