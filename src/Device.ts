import { domElement } from './dom'
export function Device({ data, ui, vertex }) {
  const frame = requestAnimationFrame(() => {
    const element = ui.getRenderedElement(vertex)
    if (element?.isConnected) ui.$revalidateElement(element)
  })
  const device = vertex.data
  return domElement(
    'article',
    {
      className: 'device',
    },
    domElement(
      'header',
      {},
      domElement('strong', {}, device.deviceId),
      domElement('small', {}, device.manufacturer, ' ', device.model),
    ),
    device.location?.trim() &&
      domElement(
        'div',
        {
          className: 'device-location',
        },
        device.location,
      ),
    domElement(
      'div',
      {
        className: 'ports',
      },
      ['input', 'output'].map((direction) =>
        domElement(
          'div',
          {
            key: direction,
          },
          device.ports
            ?.filter((port) => port.direction === direction)
            .map((port) =>
              domElement(
                'div',
                {
                  key: port.id,
                  className: direction === 'output' ? 'port-row output' : 'port-row',
                },
                domElement('button', {
                  className: 'jack',
                  type: 'button',
                  'data-vjs-source': 'true',
                  'data-vjs-target': 'true',
                  'data-vjs-port': port.id,
                  'data-vjs-anchor': direction === 'input' ? 'Left' : 'Right',
                  'data-vjs-scope': port.connectorType || '',
                  'aria-label': port.label,
                }),
                domElement('span', {}, port.label, domElement('small', {}, port.connectorType)),
              ),
            ),
        ),
      ),
    ),
  )
}
