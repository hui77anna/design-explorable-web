/* A local, single-sided marking for a Three.js object. The scene owns the reveal. */
(function (root) {
  'use strict'

  function lettering(text, font, ink) {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    ctx.font = font
    const lines = text.split(/\r\n?|\n/).map(line => {
      const m = ctx.measureText(line)
      return {line, left: m.actualBoundingBoxLeft, width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
              top: m.actualBoundingBoxAscent, bottom: m.actualBoundingBoxDescent}
    })
    const width = Math.max(...lines.map(m => m.width))
    const ascent = Math.max(...lines.map(m => m.top))
    const descent = Math.max(...lines.map(m => m.bottom))
    if (!(width > 0 && ascent + descent > 0)) throw new Error('No visible lettering')
    const pad = (ascent + descent) * .09
    const step = (ascent + descent) * 1.24
    const w = width + 2 * pad, h = (lines.length - 1) * step + ascent + descent + 2 * pad
    const scale = Math.min(2, 2048 / Math.max(w, h))
    canvas.width = Math.ceil(w * scale)
    canvas.height = Math.ceil(h * scale)
    ctx.scale(scale, scale)
    ctx.font = font
    ctx.fillStyle = ink
    lines.forEach((m, i) => ctx.fillText(m.line, (w - m.width) / 2 + m.left, pad + ascent + i * step))
    return canvas
  }

  function createSceneMark(T, parent, spec) {
    if (spec == null) return null
    const {text, image, width, height, position = [0, 0, 0], rotation = [0, 0, 0],
           font = '600 128px sans-serif', ink = '#fff', unlit = false, when} = spec
    if (text == null && image == null) return null
    if (text != null && image != null) throw new TypeError('Choose text or an image')
    if (text != null && typeof text !== 'string' && !Number.isSafeInteger(text))
      throw new TypeError('Use a string for exact lettering or a safe integer')
    if (text != null && !String(text).trim()) return null
    if (![width, height].every(n => Number.isFinite(n) && n > 0))
      throw new RangeError('Set the available width and height in local units')
    if (when != null && typeof when !== 'function') throw new TypeError('Expected a reveal function')

    const source = image ?? lettering(String(text), font, ink)
    const w = source.naturalWidth ?? source.width, h = source.naturalHeight ?? source.height
    if (![w, h].every(n => Number.isFinite(n) && n > 0)) throw new Error('Decode the image before use')
    const scale = Math.min(width / w, height / h)
    const map = new T.Texture(source)
    map.colorSpace = T.SRGBColorSpace
    map.needsUpdate = true
    const Material = unlit ? T.MeshBasicMaterial : T.MeshStandardMaterial
    const material = new Material({map, transparent: true, depthTest: true, depthWrite: false,
                                   polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1})
    const mesh = new T.Mesh(new T.PlaneGeometry(w * scale, h * scale), material)
    // Keep input on the original object, including through clear areas of the decal.
    mesh.raycast = () => {}
    mesh.position.set(...position)
    mesh.rotation.set(...rotation)
    mesh.visible = !when
    parent.add(mesh)
    let disposed = false
    return {
      mesh,
      // Visibility is a drawing decision. It does not award a discovery.
      update(state) {
        if (disposed) return false
        mesh.visible = !when || when(state, mesh.visible) === true
        return mesh.visible
      },
      dispose() {
        if (disposed) return
        disposed = true
        mesh.visible = false
        mesh.removeFromParent()
        mesh.geometry.dispose()
        material.dispose()
        map.dispose()
      }
    }
  }
  root.createSceneMark = createSceneMark
})(globalThis)
