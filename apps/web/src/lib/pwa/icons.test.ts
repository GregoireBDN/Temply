import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { manifest } from './manifest'
import { startupImages } from './startup-images'

const WIDTH_AT = 16
const HEIGHT_AT = 20

/** `512x512`, read in the header of a PNG of `public/`. */
function sizeOf(file: string) {
  const png = readFileSync(path.join(process.cwd(), 'public', file))
  return `${png.readUInt32BE(WIDTH_AT)}x${png.readUInt32BE(HEIGHT_AT)}`
}

describe('images of the installed app', () => {
  it('has a logo a browser can show, in the two parts of the icons', () => {
    const svg = new DOMParser().parseFromString(
      readFileSync(path.join(process.cwd(), 'public/logo.svg'), 'utf8'),
      'image/svg+xml',
    )
    expect(svg.querySelector('parsererror')).toBeNull()
    expect(svg.querySelector('#background')).not.toBeNull()
    expect(svg.querySelector('#mark')).not.toBeNull()
  })

  it.each(manifest.icons)('$src has the size it says', ({ src, sizes }) => {
    expect(sizeOf(src)).toBe(sizes)
  })

  it.each(startupImages)('$file fits its iPhone', (image) => {
    expect(sizeOf(`splash/${image.file}`)).toBe(
      `${image.width}x${image.height}`,
    )
  })
})
