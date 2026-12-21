import { domElement, panel } from './dom'
import { canvas, controls, miniview, gridBackground, palette } from './diagram'
import { createEditor, grid, modelOptions, surfaceOptions } from './editor'
export default function App({ url }) {
  return Workspace({
    url,
  })
}
function Workspace({ url }) {
  const readEditor = createEditor(url, () => redraw())

  const { host, refresh: redraw, show } = panel('Workspace', draw)
  function draw() {
    const editor = readEditor()
    function libraryItem(item, segments = undefined) {
      return domElement(
        'button',
        {
          className: ['vjs-avs-library-item', editor.dark && 'dark'].filter(Boolean).join(' '),
          type: 'button',
          'data-vjs-type': 'device',
          'data-library-id': item.libraryId,
          onClick: () => {
            editor.editTemplate(item.libraryId)
          },
        },
        domElement(
          'span',
          {
            className: 'vjs-avs-library-item-text',
          },
          domElement(
            'strong',
            {},
            segments
              ? segments.map((segment, index) =>
                  segment.match ? domElement('mark', {}, segment.text) : domElement('span', {}, segment.text),
                )
              : [item.template.manufacturer, ' ', item.template.model],
          ),
          domElement('small', {}, item.template.category),
        ),
        domElement(
          'svg',
          {
            className: 'icon drag-grip',
            viewBox: '0 0 16 16',
            fill: 'currentColor',
            'aria-hidden': 'true',
          },
          domElement('circle', {
            cx: '6',
            cy: '4.5',
            r: '1',
          }),
          domElement('circle', {
            cx: '10',
            cy: '4.5',
            r: '1',
          }),
          domElement('circle', {
            cx: '6',
            cy: '8',
            r: '1',
          }),
          domElement('circle', {
            cx: '10',
            cy: '8',
            r: '1',
          }),
          domElement('circle', {
            cx: '6',
            cy: '11.5',
            r: '1',
          }),
          domElement('circle', {
            cx: '10',
            cy: '11.5',
            r: '1',
          }),
        ),
      )
    }
    function deviceForm(item, template) {
      return [
        domElement(
          'div',
          {
            className: 'field-group',
          },
          !template
            ? domElement(
                'label',
                {},
                'Device ID',
                domElement('input', {
                  value: item.deviceId ?? '',
                  onChange: (event) => {
                    editor.editDevice(item, {
                      deviceId: event.currentTarget.value,
                    })
                  },
                }),
              )
            : null,
          domElement(
            'label',
            {},
            'Manufacturer',
            domElement('input', {
              value: item.manufacturer ?? '',
              onChange: (event) => {
                editor.editDevice(item, {
                  manufacturer: event.currentTarget.value,
                })
              },
            }),
          ),
          domElement(
            'label',
            {},
            'Model',
            domElement('input', {
              value: item.model ?? '',
              onChange: (event) => {
                editor.editDevice(item, {
                  model: event.currentTarget.value,
                })
              },
            }),
          ),
          domElement(
            'label',
            {},
            'Category',
            domElement('input', {
              list: 'device-categories',
              value: item.category ?? '',
              onChange: (event) => {
                editor.editDevice(item, {
                  category: event.currentTarget.value,
                })
              },
            }),
          ),
          !template
            ? domElement(
                'label',
                {},
                'Location',
                domElement('input', {
                  value: item.location ?? '',
                  onChange: (event) => {
                    editor.editDevice(item, {
                      location: event.currentTarget.value,
                    })
                  },
                }),
              )
            : null,
        ),
        domElement(
          'h3',
          {
            className: 'section-heading',
          },
          'Ports',
        ),
        template
          ? [
              portList(item, item.ports),
              domElement(
                'button',
                {
                  className: 'btn-full',
                  type: 'button',
                  onClick: () => {
                    editor.addPort(item)
                  },
                },
                domElement(
                  'svg',
                  {
                    className: 'icon',
                    viewBox: '0 0 16 16',
                    fill: 'none',
                    stroke: 'currentColor',
                    strokeWidth: '1.6',
                    strokeLinecap: 'round',
                    'aria-hidden': 'true',
                  },
                  domElement('path', {
                    d: 'M8 3.5v9M3.5 8h9',
                  }),
                ),
                'Add port',
              ),
            ]
          : [
              domElement(
                'div',
                {
                  className: 'port-tabs',
                  role: 'tablist',
                  'aria-label': 'Port direction',
                  onKeyDown: (event) => {
                    editor.onPortTabKey(event)
                  },
                },
                editor.portTabs.map((direction) =>
                  domElement(
                    'button',
                    {
                      key: direction,
                      type: 'button',
                      role: 'tab',
                      id: 'port-tab-' + direction,
                      'aria-selected': editor.activePortTab === direction,
                      tabIndex: editor.activePortTab === direction ? 0 : -1,
                      onClick: () => {
                        editor.setActivePortTab(direction)
                      },
                    },
                    domElement('span', {}, direction === 'input' ? 'Input ports' : 'Output ports'),
                    domElement(
                      'span',
                      {
                        className: 'tab-count',
                      },
                      editor.portsFor(item, direction).length,
                    ),
                  ),
                ),
              ),
              editor.portTabs.map((direction) =>
                domElement(
                  'div',
                  {
                    key: direction,
                    role: 'tabpanel',
                    id: 'port-panel-' + direction,
                    'aria-labelledby': 'port-tab-' + direction,
                    hidden: editor.activePortTab !== direction,
                  },
                  editor.activePortTab === direction
                    ? portList(item, editor.portsFor(item, direction), direction)
                    : null,
                ),
              ),
            ],
      ]
    }
    function portList(item, ports, direction = undefined) {
      return domElement(
        'div',
        {
          className: 'port-cards',
        },
        ports.length
          ? ports.map((port, i, items) => {
              const last = i === items.length - 1
              return domElement(
                'div',
                {
                  key: port.id,
                  className: 'port-card',
                },
                domElement(
                  'div',
                  {
                    className: 'port-row-top',
                  },
                  domElement('input', {
                    'aria-label': 'Port label',
                    placeholder: 'Port label',
                    value: port.label ?? '',
                    onChange: (event) => {
                      editor.editPort(item, port, {
                        label: event.currentTarget.value,
                      })
                    },
                  }),
                  domElement(
                    'select',
                    {
                      'aria-label': 'Port direction',
                      value: port.direction ?? '',
                      onChange: (event) => {
                        editor.editPort(item, port, {
                          direction: event.currentTarget.value,
                        })
                      },
                    },
                    domElement(
                      'option',
                      {
                        value: 'input',
                      },
                      'Input',
                    ),
                    domElement(
                      'option',
                      {
                        value: 'output',
                      },
                      'Output',
                    ),
                  ),
                ),
                domElement(
                  'div',
                  {
                    className: 'port-row-bottom',
                  },
                  domElement('input', {
                    list: 'connector-types',
                    'aria-label': 'Connector type',
                    placeholder: 'Connector',
                    value: port.connectorType ?? '',
                    onChange: (event) => {
                      editor.editPort(item, port, {
                        connectorType: event.currentTarget.value,
                      })
                    },
                  }),
                  domElement(
                    'div',
                    {
                      className: 'port-actions',
                    },
                    domElement(
                      'button',
                      {
                        className: 'btn-icon',
                        type: 'button',
                        'aria-label': 'Move port up',
                        title: 'Move up',
                        disabled: i === 0,
                        onClick: () => {
                          editor.movePort(item, port, -1, direction)
                        },
                      },
                      domElement(
                        'svg',
                        {
                          className: 'icon',
                          viewBox: '0 0 16 16',
                          fill: 'none',
                          stroke: 'currentColor',
                          strokeWidth: '1.6',
                          strokeLinecap: 'round',
                          strokeLinejoin: 'round',
                          'aria-hidden': 'true',
                        },
                        domElement('path', {
                          d: 'm4 10 4-4 4 4',
                        }),
                      ),
                    ),
                    domElement(
                      'button',
                      {
                        className: 'btn-icon',
                        type: 'button',
                        'aria-label': 'Move port down',
                        title: 'Move down',
                        disabled: last,
                        onClick: () => {
                          editor.movePort(item, port, 1, direction)
                        },
                      },
                      domElement(
                        'svg',
                        {
                          className: 'icon',
                          viewBox: '0 0 16 16',
                          fill: 'none',
                          stroke: 'currentColor',
                          strokeWidth: '1.6',
                          strokeLinecap: 'round',
                          strokeLinejoin: 'round',
                          'aria-hidden': 'true',
                        },
                        domElement('path', {
                          d: 'm4 6 4 4 4-4',
                        }),
                      ),
                    ),
                    domElement(
                      'button',
                      {
                        className: 'btn-icon btn-danger-ghost',
                        type: 'button',
                        'aria-label': 'Remove port',
                        title: 'Remove port',
                        onClick: () => {
                          editor.removePort(item, port)
                        },
                      },
                      domElement(
                        'svg',
                        {
                          className: 'icon',
                          viewBox: '0 0 16 16',
                          fill: 'none',
                          stroke: 'currentColor',
                          strokeWidth: '1.5',
                          strokeLinecap: 'round',
                          strokeLinejoin: 'round',
                          'aria-hidden': 'true',
                        },
                        domElement('path', {
                          d: 'M2.5 4.5h11M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.7 8.5a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.7-8.5',
                        }),
                      ),
                    ),
                  ),
                ),
              )
            })
          : domElement(
              'p',
              {
                className: 'empty-state',
              },
              direction ? 'No ' + direction + ' ports' : 'No ports',
            ),
      )
    }
    return domElement(
      'div',
      {},
      domElement(
        'main',
        {
          className: ['vjs-avs-container', editor.dark && 'dark'].filter(Boolean).join(' '),
        },
        domElement(
          'header',
          {
            className: 'vjs-avs-toolbar',
          },
          domElement('h1', {}, 'AV Schematic'),
          domElement(
            'button',
            {
              type: 'button',
              'aria-expanded': editor.libraryOpen,
              onClick: () => {
                editor.setLibraryOpen(!editor.libraryOpen)
              },
            },
            domElement(
              'svg',
              {
                className: 'icon',
                viewBox: '0 0 16 16',
                fill: 'none',
                stroke: 'currentColor',
                strokeWidth: '1.5',
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
                'aria-hidden': 'true',
              },
              domElement('rect', {
                x: '2',
                y: '2.5',
                width: '12',
                height: '11',
                rx: '1.5',
              }),
              domElement('path', {
                d: 'M6 2.5v11',
              }),
            ),
            'Library',
          ),
          domElement(
            'button',
            {
              type: 'button',
              'aria-expanded': editor.propertiesOpen,
              onClick: () => {
                editor.setPropertiesOpen(!editor.propertiesOpen)
              },
            },
            domElement(
              'svg',
              {
                className: 'icon',
                viewBox: '0 0 16 16',
                fill: 'none',
                stroke: 'currentColor',
                strokeWidth: '1.5',
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
                'aria-hidden': 'true',
              },
              domElement('rect', {
                x: '2',
                y: '2.5',
                width: '12',
                height: '11',
                rx: '1.5',
              }),
              domElement('path', {
                d: 'M10 2.5v11',
              }),
            ),
            'Properties',
          ),
          domElement(
            'button',
            {
              type: 'button',
              onClick: () => {
                editor.toggleTheme()
              },
            },
            editor.dark
              ? [
                  domElement(
                    'svg',
                    {
                      className: 'icon',
                      viewBox: '0 0 16 16',
                      fill: 'none',
                      stroke: 'currentColor',
                      strokeWidth: '1.5',
                      strokeLinecap: 'round',
                      strokeLinejoin: 'round',
                      'aria-hidden': 'true',
                    },
                    domElement('circle', {
                      cx: '8',
                      cy: '8',
                      r: '3',
                    }),
                    domElement('path', {
                      d: 'M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1',
                    }),
                  ),
                  'Light theme',
                ]
              : [
                  domElement(
                    'svg',
                    {
                      className: 'icon',
                      viewBox: '0 0 16 16',
                      fill: 'none',
                      stroke: 'currentColor',
                      strokeWidth: '1.5',
                      strokeLinecap: 'round',
                      strokeLinejoin: 'round',
                      'aria-hidden': 'true',
                    },
                    domElement('path', {
                      d: 'M13.5 9.8A5.5 5.5 0 0 1 6.2 2.5a5.5 5.5 0 1 0 7.3 7.3Z',
                    }),
                  ),
                  'Dark theme',
                ],
          ),
          domElement(
            'button',
            {
              type: 'button',
              onClick: () => {
                editor.downloadDxf()
              },
            },
            domElement(
              'svg',
              {
                className: 'icon',
                viewBox: '0 0 16 16',
                fill: 'none',
                stroke: 'currentColor',
                strokeWidth: '1.5',
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
                'aria-hidden': 'true',
              },
              domElement('path', {
                d: 'M9.5 2H4a1.5 1.5 0 0 0-1.5 1.5v9A1.5 1.5 0 0 0 4 14h8a1.5 1.5 0 0 0 1.5-1.5V6L9.5 2Z',
              }),
              domElement('path', {
                d: 'M9.5 2v4h4',
              }),
              domElement('path', {
                d: 'M8 8.5v3.5m0 0-1.5-1.5M8 12l1.5-1.5',
              }),
            ),
            'Export DXF',
          ),
        ),
        domElement(
          'div',
          {
            className: [
              'vjs-avs-workspace',
              !editor.libraryOpen && 'vjs-avs-library-closed',
              !editor.propertiesOpen && 'vjs-avs-properties-closed',
            ]
              .filter(Boolean)
              .join(' '),
          },
          domElement(
            'aside',
            {
              className: 'vjs-avs-pane vjs-avs-library-pane',
              hidden: !editor.libraryOpen,
            },
            domElement(
              'div',
              {
                className: 'vjs-avs-pane-header',
              },
              domElement('h2', {}, 'Device library'),
              domElement(
                'div',
                {
                  className: 'search-field',
                },
                domElement(
                  'svg',
                  {
                    className: 'icon search-icon',
                    viewBox: '0 0 16 16',
                    fill: 'none',
                    stroke: 'currentColor',
                    strokeWidth: '1.5',
                    strokeLinecap: 'round',
                    strokeLinejoin: 'round',
                    'aria-hidden': 'true',
                  },
                  domElement('circle', {
                    cx: '7',
                    cy: '7',
                    r: '4.5',
                  }),
                  domElement('path', {
                    d: 'm10.5 10.5 3 3',
                  }),
                ),
                domElement('input', {
                  type: 'search',
                  placeholder: 'Search devices',
                  'aria-label': 'Search devices',
                  value: editor.query ?? '',
                  onChange: (event) => {
                    editor.setQuery(event.currentTarget.value)
                  },
                }),
              ),
              domElement(
                'button',
                {
                  className: 'btn-primary btn-full',
                  type: 'button',
                  onClick: () => {
                    editor.editTemplate()
                  },
                },
                domElement(
                  'svg',
                  {
                    className: 'icon',
                    viewBox: '0 0 16 16',
                    fill: 'none',
                    stroke: 'currentColor',
                    strokeWidth: '1.6',
                    strokeLinecap: 'round',
                    'aria-hidden': 'true',
                  },
                  domElement('path', {
                    d: 'M8 3.5v9M3.5 8h9',
                  }),
                ),
                'Add template',
              ),
            ),
            palette(
              {
                className: 'vjs-avs-pane-body',
                dataGenerator: editor.paletteData,
                canvasDropFilter: (data) => data.type === 'device',
                allowDropOnNode: true,
                allowDropOnEdge: false,
                allowDropOnGroup: false,
                allowRotation: false,
                autoEdgeConnect: false,
                selectAfterAdd: false,
              },
              editor.draft
                ? [
                    domElement(
                      'h3',
                      {
                        className: 'section-heading',
                      },
                      editor.draftId ? 'Edit template' : 'New template',
                    ),
                    deviceForm(editor.draft, true),
                  ]
                : editor.searchQuery
                  ? domElement(
                      'div',
                      {
                        className: 'vjs-avs-library-items',
                      },
                      editor.filteredLibrary.length
                        ? editor.filteredLibrary.map((result) => libraryItem(result.item, result.segments))
                        : domElement(
                            'p',
                            {
                              className: 'empty-state',
                            },
                            'No matching devices',
                          ),
                    )
                  : editor.libraryGroups.length
                    ? editor.libraryGroups.map((group) =>
                        domElement(
                          'details',
                          {
                            key: group.key,
                            className: 'library-group',
                            open: editor.isCategoryOpen(group.key),
                            onToggle: (event) => editor.setCategoryOpen(group.key, event.currentTarget.open),
                          },
                          domElement(
                            'summary',
                            {},
                            domElement(
                              'span',
                              {
                                className: 'library-label',
                              },
                              group.label,
                            ),
                            domElement(
                              'span',
                              {
                                className: 'library-count',
                              },
                              group.items.length,
                            ),
                          ),
                          domElement(
                            'div',
                            {
                              className: 'vjs-avs-library-items',
                            },
                            group.items.map((item) => libraryItem(item)),
                          ),
                        ),
                      )
                    : domElement(
                        'p',
                        {
                          className: 'empty-state',
                        },
                        'No devices in library',
                      ),
            ),
            editor.draft
              ? domElement(
                  'div',
                  {
                    className: 'vjs-avs-pane-footer',
                  },
                  domElement(
                    'button',
                    {
                      className: 'btn-primary',
                      type: 'button',
                      onClick: () => {
                        editor.saveTemplate()
                      },
                    },
                    domElement(
                      'svg',
                      {
                        className: 'icon',
                        viewBox: '0 0 16 16',
                        fill: 'none',
                        stroke: 'currentColor',
                        strokeWidth: '1.6',
                        strokeLinecap: 'round',
                        strokeLinejoin: 'round',
                        'aria-hidden': 'true',
                      },
                      domElement('path', {
                        d: 'M3.5 8.5 6.5 11.5 12.5 4.5',
                      }),
                    ),
                    'Save',
                  ),
                  domElement(
                    'button',
                    {
                      type: 'button',
                      onClick: () => {
                        editor.discardTemplate()
                      },
                    },
                    domElement(
                      'svg',
                      {
                        className: 'icon',
                        viewBox: '0 0 16 16',
                        fill: 'none',
                        stroke: 'currentColor',
                        strokeWidth: '1.6',
                        strokeLinecap: 'round',
                        'aria-hidden': 'true',
                      },
                      domElement('path', {
                        d: 'M4 4l8 8M12 4l-8 8',
                      }),
                    ),
                    'Discard',
                  ),
                  editor.draftId
                    ? domElement(
                        'button',
                        {
                          className: 'btn-danger',
                          type: 'button',
                          'aria-label': 'Delete template',
                          title: 'Delete template',
                          onClick: () => {
                            editor.deleteTemplate()
                          },
                        },
                        domElement(
                          'svg',
                          {
                            className: 'icon',
                            viewBox: '0 0 16 16',
                            fill: 'none',
                            stroke: 'currentColor',
                            strokeWidth: '1.5',
                            strokeLinecap: 'round',
                            strokeLinejoin: 'round',
                            'aria-hidden': 'true',
                          },
                          domElement('path', {
                            d: 'M2.5 4.5h11M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.7 8.5a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.7-8.5',
                          }),
                        ),
                      )
                    : null,
                )
              : null,
          ),
          domElement(
            'section',
            {
              className: 'vjs-avs-canvas',
            },
            canvas(
              {
                className: 'avs-surface',
                options: surfaceOptions,
                modelOptions,
              },
              controls({}),
              gridBackground({
                grid,
              }),
              domElement(
                'div',
                {
                  className: 'avs-miniview',
                },
                miniview({
                  trackSelection: true,
                }),
              ),
            ),
          ),
          domElement(
            'aside',
            {
              className: 'vjs-avs-pane vjs-avs-properties-pane',
              hidden: !editor.propertiesOpen,
            },
            domElement(
              'div',
              {
                className: 'vjs-avs-pane-header',
              },
              domElement('h2', {}, 'Properties'),
            ),
            domElement(
              'div',
              {
                className: 'avs-inspector',
              },
              editor.selectedDevice || editor.selectedCable
                ? [
                    domElement(
                      'div',
                      {
                        className: 'vjs-avs-pane-body',
                      },
                      editor.selectedDevice
                        ? deviceForm(editor.selectedDevice, false)
                        : editor.selectedCable
                          ? [
                              domElement(
                                'h3',
                                {
                                  className: 'section-heading',
                                },
                                'Cable',
                              ),
                              domElement(
                                'div',
                                {
                                  className: 'field-group',
                                },
                                domElement(
                                  'label',
                                  {},
                                  'Cable ID',
                                  domElement('input', {
                                    value: editor.selectedCable.cableId ?? '',
                                    onChange: (event) => {
                                      editor.editCable({
                                        cableId: event.currentTarget.value,
                                      })
                                    },
                                  }),
                                ),
                                domElement(
                                  'label',
                                  {},
                                  'Signal type',
                                  domElement(
                                    'select',
                                    {
                                      value: editor.selectedCable.cableType ?? '',
                                      onChange: (event) => {
                                        editor.editCable({
                                          cableType: event.currentTarget.value || undefined,
                                        })
                                      },
                                    },
                                    domElement(
                                      'option',
                                      {
                                        value: '',
                                      },
                                      'Unspecified',
                                    ),
                                    editor.signalTypes.map((type) =>
                                      domElement(
                                        'option',
                                        {
                                          key: type,
                                          value: type,
                                        },
                                        type,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ]
                          : null,
                    ),
                    editor.selectedDevice
                      ? domElement(
                          'div',
                          {
                            className: 'vjs-avs-pane-footer',
                          },
                          domElement(
                            'button',
                            {
                              className: 'btn-primary',
                              type: 'button',
                              onClick: () => {
                                editor.addPort(editor.selectedDevice, editor.activePortTab)
                              },
                            },
                            domElement(
                              'svg',
                              {
                                className: 'icon',
                                viewBox: '0 0 16 16',
                                fill: 'none',
                                stroke: 'currentColor',
                                strokeWidth: '1.6',
                                strokeLinecap: 'round',
                                'aria-hidden': 'true',
                              },
                              domElement('path', {
                                d: 'M8 3.5v9M3.5 8h9',
                              }),
                            ),
                            'Add ',
                            editor.activePortTab,
                            ' port',
                          ),
                          domElement(
                            'button',
                            {
                              className: 'btn-danger',
                              type: 'button',
                              onClick: () => {
                                editor.deleteDevice()
                              },
                            },
                            domElement(
                              'svg',
                              {
                                className: 'icon',
                                viewBox: '0 0 16 16',
                                fill: 'none',
                                stroke: 'currentColor',
                                strokeWidth: '1.5',
                                strokeLinecap: 'round',
                                strokeLinejoin: 'round',
                                'aria-hidden': 'true',
                              },
                              domElement('path', {
                                d: 'M2.5 4.5h11M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.7 8.5a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.7-8.5',
                              }),
                            ),
                            'Delete device',
                          ),
                        )
                      : editor.selectedCable
                        ? domElement(
                            'div',
                            {
                              className: 'vjs-avs-pane-footer',
                            },
                            domElement(
                              'button',
                              {
                                type: 'button',
                                onClick: () => {
                                  editor.resetRouting()
                                },
                              },
                              domElement(
                                'svg',
                                {
                                  className: 'icon',
                                  viewBox: '0 0 16 16',
                                  fill: 'none',
                                  stroke: 'currentColor',
                                  strokeWidth: '1.5',
                                  strokeLinecap: 'round',
                                  strokeLinejoin: 'round',
                                  'aria-hidden': 'true',
                                },
                                domElement('path', {
                                  d: 'M3 7a5 5 0 1 1 1.5 3.6M3 3.5V7h3.5',
                                }),
                              ),
                              'Reset routing',
                            ),
                            domElement(
                              'button',
                              {
                                className: 'btn-danger',
                                type: 'button',
                                onClick: () => {
                                  editor.deleteCable()
                                },
                              },
                              domElement(
                                'svg',
                                {
                                  className: 'icon',
                                  viewBox: '0 0 16 16',
                                  fill: 'none',
                                  stroke: 'currentColor',
                                  strokeWidth: '1.5',
                                  strokeLinecap: 'round',
                                  strokeLinejoin: 'round',
                                  'aria-hidden': 'true',
                                },
                                domElement('path', {
                                  d: 'M2.5 4.5h11M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.7 8.5a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.7-8.5',
                                }),
                              ),
                              'Delete cable',
                            ),
                          )
                        : null,
                  ]
                : domElement(
                    'div',
                    {
                      className: 'vjs-avs-pane-body',
                    },
                    domElement(
                      'p',
                      {
                        className: 'empty-state',
                      },
                      'Select a device or cable on the canvas to inspect and edit its properties.',
                    ),
                  ),
            ),
          ),
        ),
      ),
      domElement(
        'datalist',
        {
          id: 'device-categories',
        },
        editor.deviceTypes.map((type) =>
          domElement('option', {
            key: type.name,
            value: type.name,
          }),
        ),
      ),
      domElement(
        'datalist',
        {
          id: 'connector-types',
        },
        editor.connectors.map((type) =>
          domElement('option', {
            key: type,
            value: type,
          }),
        ),
      ),
    )
  }
  return show()
}
